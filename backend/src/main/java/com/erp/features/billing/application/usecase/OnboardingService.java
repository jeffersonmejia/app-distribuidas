package com.erp.features.billing.application.usecase;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import com.erp.features.billing.application.dto.CheckoutView;
import com.erp.features.billing.application.dto.OnboardingStatusView;
import com.erp.features.billing.application.dto.PaymentConfigView;
import com.erp.features.billing.application.dto.PlanView;
import com.erp.features.billing.application.dto.RegistrationResult;
import com.erp.features.billing.application.port.out.CheckoutStore;
import com.erp.features.billing.application.port.out.PaymentGateway;
import com.erp.features.billing.application.port.out.PaymentGateway.GatewayCapture;
import com.erp.features.billing.application.port.out.PlanStore;
import com.erp.features.billing.application.port.out.SubscriptionStore;
import com.erp.features.billing.domain.model.Checkout;
import com.erp.features.billing.domain.model.CheckoutStatus;
import com.erp.features.billing.domain.model.Plan;
import com.erp.features.tenancy.api.ActorTenants;
import com.erp.features.tenancy.api.ActorTransactions;
import com.erp.features.tenancy.api.CompanyProfile;
import com.erp.features.tenancy.api.DuplicateCompanyException;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.api.TenantProvisioning;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

//SOLID: SRP — ESTE SERVICIO COORDINA EL REGISTRO OBLIGATORIO: ELEGIR PLAN → PAGAR → DATOS DE EMPRESA → TENANT LIMPIO.
@Service
public class OnboardingService {
    private static final Logger log = LoggerFactory.getLogger(OnboardingService.class);
    private static final Map<String, String> MODULES = new LinkedHashMap<>();

    static {
        MODULES.put("crm:", "CRM");
        MODULES.put("inventory:", "INVENTORY");
        MODULES.put("pos:", "POS");
        MODULES.put("accounting:", "ACCOUNTING");
        MODULES.put("projects:", "PROJECTS");
        MODULES.put("marketing:", "MARKETING");
        MODULES.put("tenancy:membership:", "USERS");
    }

    private final ActorTransactions actorTransactions;
    private final ActorTenants actorTenants;
    private final TenantProvisioning provisioning;
    private final PlanStore plans;
    private final CheckoutStore checkouts;
    private final SubscriptionStore subscriptions;
    private final PaymentGateway gateway;
    private final Clock clock;

    @Autowired
    public OnboardingService(
            ActorTransactions actorTransactions,
            ActorTenants actorTenants,
            TenantProvisioning provisioning,
            PlanStore plans,
            CheckoutStore checkouts,
            SubscriptionStore subscriptions,
            PaymentGateway gateway) {
        this(actorTransactions, actorTenants, provisioning, plans, checkouts, subscriptions, gateway, Clock.systemUTC());
    }

    OnboardingService(
            ActorTransactions actorTransactions,
            ActorTenants actorTenants,
            TenantProvisioning provisioning,
            PlanStore plans,
            CheckoutStore checkouts,
            SubscriptionStore subscriptions,
            PaymentGateway gateway,
            Clock clock) {
        this.actorTransactions = actorTransactions;
        this.actorTenants = actorTenants;
        this.provisioning = provisioning;
        this.plans = plans;
        this.checkouts = checkouts;
        this.subscriptions = subscriptions;
        this.gateway = gateway;
        this.clock = clock;
    }

    public List<PlanView> listPlans() {
        return plans.listActive().stream()
                .sorted(Comparator.comparingInt(Plan::sortOrder))
                .map(OnboardingService::view)
                .toList();
    }

    public OnboardingStatusView status() {
        List<PlanView> catalog = listPlans();
        PaymentConfigView payment = paymentConfig();
        if (!actorTenants.listActiveTenants().isEmpty()) {
            return new OnboardingStatusView(OnboardingStatusView.COMPLETED, catalog, null, payment);
        }
        Optional<Checkout> paid = actorTransactions.execute(actor -> checkouts.findPaid(actor.value()));
        return paid
                .map(checkout -> new OnboardingStatusView(
                        OnboardingStatusView.COMPANY_DETAILS, catalog, view(checkout), payment))
                .orElseGet(() -> new OnboardingStatusView(OnboardingStatusView.SELECT_PLAN, catalog, null, payment));
    }

    public CheckoutView startCheckout(String planCode) {
        if (!actorTenants.listActiveTenants().isEmpty()) {
            throw new BillingException("ALREADY_REGISTERED");
        }
        Plan plan = plans.findActive(planCode == null ? "" : planCode.trim())
                .orElseThrow(() -> new BillingException("PLAN_NOT_FOUND"));
        if (!gateway.isConfigured()) {
            throw new BillingException("PAYMENT_PROVIDER_NOT_CONFIGURED");
        }
        Checkout created = actorTransactions.execute(actor -> {
            if (checkouts.findPaid(actor.value()).isPresent()) {
                throw new BillingException("CHECKOUT_ALREADY_PAID");
            }
            checkouts.cancelOpen(actor.value());
            Checkout checkout = Checkout.create(UUID.randomUUID(), actor.value(), plan);
            checkouts.insert(checkout);
            return checkout;
        });
        PaymentGateway.GatewayOrder order = gateway.createOrder(
                created.id(), created.amount(), created.currency(), "Plan " + plan.name() + " — suscripción mensual");
        actorTransactions.execute(actor -> {
            checkouts.attachProviderOrder(created.id(), order.orderId());
            return null;
        });
        return new CheckoutView(created.id(), created.planCode(), created.amount(), created.currency(),
                CheckoutStatus.CREATED.name(), order.orderId());
    }

    public CheckoutView capture(UUID checkoutId) {
        Checkout checkout = findOwn(checkoutId);
        switch (checkout.status()) {
            case PAID:
                return view(checkout);
            case COMPLETED:
                throw new BillingException("CHECKOUT_ALREADY_COMPLETED");
            case CANCELLED:
                throw new BillingException("CHECKOUT_CANCELLED");
            default:
                break;
        }
        if (checkout.providerOrderId() == null) {
            throw new BillingException("CHECKOUT_NOT_READY");
        }
        GatewayCapture capture = gateway.capture(checkout.providerOrderId());
        if (!capture.completed()) {
            throw new BillingException("PAYMENT_NOT_COMPLETED");
        }
        if (!checkout.matchesPayment(capture.amount(), capture.currency(), capture.reference())) {
            log.error("PayPal capture does not match checkout {}", checkout.id());
            throw new BillingException("PAYMENT_MISMATCH");
        }
        try {
            return actorTransactions.execute(actor -> {
                if (!checkouts.markPaid(checkout.id(), capture.captureId(), UUID.randomUUID())) {
                    Checkout current = checkouts.find(checkout.id())
                            .orElseThrow(() -> new BillingException("CHECKOUT_NOT_FOUND"));
                    if (current.status() != CheckoutStatus.PAID) {
                        throw new BillingException("CHECKOUT_NOT_READY");
                    }
                    return view(current);
                }
                return view(checkouts.find(checkout.id()).orElseThrow());
            });
        } catch (DataIntegrityViolationException exception) {
            log.error("Captured PayPal payment could not be recorded for checkout {}", checkout.id());
            throw new BillingException("CHECKOUT_ALREADY_PAID", exception);
        }
    }

    public RegistrationResult register(UUID checkoutId, CompanyProfile profile) {
        if (profile == null) {
            throw new BillingException("INVALID_COMPANY_DATA");
        }
        return actorTransactions.execute(actor -> {
            Checkout checkout = checkouts.find(checkoutId)
                    .orElseThrow(() -> new BillingException("CHECKOUT_NOT_FOUND"));
            if (checkout.status() == CheckoutStatus.COMPLETED) {
                throw new BillingException("CHECKOUT_ALREADY_COMPLETED");
            }
            if (checkout.status() != CheckoutStatus.PAID || checkout.tenantId() == null) {
                throw new BillingException("PAYMENT_REQUIRED");
            }
            Plan plan = plans.find(checkout.planCode()).orElseThrow(() -> new BillingException("PLAN_NOT_FOUND"));
            Instant start = clock.instant();
            Instant periodEnd = start.atZone(ZoneOffset.UTC).plusMonths(plan.billingPeriodMonths()).toInstant();
            try {
                provisioning.provisionOwnedTenant(new TenantId(checkout.tenantId()), actor, profile, plan.permissions());
            } catch (DuplicateCompanyException exception) {
                String code = "taxId".equals(exception.field()) ? "DUPLICATE_TAX_ID" : "DUPLICATE_COMPANY_NAME";
                throw new BillingException(code, exception);
            }
            subscriptions.insertActive(checkout.tenantId(), plan.code(), checkout.id(), actor.value(), start, periodEnd);
            if (!checkouts.markCompleted(checkout.id())) {
                throw new BillingException("CHECKOUT_ALREADY_COMPLETED");
            }
            return new RegistrationResult(checkout.tenantId(), plan.code());
        });
    }

    private Checkout findOwn(UUID checkoutId) {
        return actorTransactions.execute(actor -> checkouts.find(checkoutId))
                .orElseThrow(() -> new BillingException("CHECKOUT_NOT_FOUND"));
    }

    private PaymentConfigView paymentConfig() {
        boolean configured = gateway.isConfigured();
        return new PaymentConfigView(gateway.provider(), configured,
                configured ? gateway.publicClientId() : null, gateway.environment(), Checkout.CURRENCY);
    }

    static PlanView view(Plan plan) {
        List<String> modules = MODULES.entrySet().stream()
                .filter(module -> plan.permissions().stream().anyMatch(code -> code.startsWith(module.getKey())))
                .map(Map.Entry::getValue)
                .toList();
        return new PlanView(plan.code(), plan.name(), plan.description(), plan.priceUsd(), Checkout.CURRENCY,
                plan.billingPeriodMonths(), plan.maxUsers(), modules);
    }

    private static CheckoutView view(Checkout checkout) {
        return new CheckoutView(checkout.id(), checkout.planCode(), checkout.amount(), checkout.currency(),
                checkout.status().name(), checkout.providerOrderId());
    }
}
