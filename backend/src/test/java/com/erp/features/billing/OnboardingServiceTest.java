package com.erp.features.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.erp.features.billing.application.dto.CheckoutView;
import com.erp.features.billing.application.dto.OnboardingStatusView;
import com.erp.features.billing.application.dto.RegistrationResult;
import com.erp.features.billing.application.port.out.CheckoutStore;
import com.erp.features.billing.application.port.out.PaymentGateway;
import com.erp.features.billing.application.port.out.PlanStore;
import com.erp.features.billing.application.port.out.SubscriptionStore;
import com.erp.features.billing.application.usecase.BillingException;
import com.erp.features.billing.application.usecase.OnboardingService;
import com.erp.features.billing.domain.model.Checkout;
import com.erp.features.billing.domain.model.CheckoutStatus;
import com.erp.features.billing.domain.model.Plan;
import com.erp.features.identity.api.ActorId;
import com.erp.features.tenancy.api.ActorOperation;
import com.erp.features.tenancy.api.ActorTenantView;
import com.erp.features.tenancy.api.ActorTenants;
import com.erp.features.tenancy.api.ActorTransactions;
import com.erp.features.tenancy.api.CompanyProfile;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.api.TenantProvisioning;
import com.erp.features.tenancy.domain.TenantStatus;
import org.junit.jupiter.api.Test;

//SOLID: SRP — ESTA SUITE VERIFICA EL ORDEN OBLIGATORIO PLAN → PAGO VERIFICADO → EMPRESA → TENANT.
class OnboardingServiceTest {
    private static final ActorId ACTOR = new ActorId(UUID.fromString("70000000-0000-4000-8000-000000000007"));
    private static final Plan BASIC = new Plan("BASICO", "Básico", "d", new BigDecimal("19.00"), 1, 1, 1,
            Set.of("crm:customers:read", "pos:sale:read"));
    private static final CompanyProfile COMPANY = new CompanyProfile("Mi Empresa S.A.", "1790012345001", "Ana Pérez",
            "Ana@Empresa.ec", "0991234567", "Av. Amazonas 123", "Pichincha", "Quito", "ec", true);

    private final List<ActorTenantView> tenants = new ArrayList<>();
    private final FakeCheckouts checkouts = new FakeCheckouts();
    private final FakeGateway gateway = new FakeGateway();
    private final List<String> provisioned = new ArrayList<>();
    private final List<String> subscriptionsCreated = new ArrayList<>();

    private final ActorTransactions actorTransactions = new ActorTransactions() {
        @Override
        public <T> T execute(ActorOperation<T> operation) {
            return operation.apply(ACTOR);
        }
    };
    private final ActorTenants actorTenants = () -> List.copyOf(tenants);
    private final TenantProvisioning provisioning = (TenantId tenantId, ActorId owner, CompanyProfile profile,
            Set<String> permissions) -> provisioned.add(tenantId.value() + "|" + owner.value() + "|"
            + profile.companyName() + "|" + permissions.size());
    private final PlanStore plans = new PlanStore() {
        @Override public List<Plan> listActive() { return List.of(BASIC); }
        @Override public Optional<Plan> findActive(String code) { return find(code); }
        @Override public Optional<Plan> find(String code) {
            return BASIC.code().equals(code) ? Optional.of(BASIC) : Optional.empty();
        }
    };
    private final SubscriptionStore subscriptions =
            (UUID tenantId, String planCode, UUID checkoutId, UUID createdBy, Instant start, Instant end) ->
                    subscriptionsCreated.add(tenantId + "|" + planCode + "|" + checkoutId);

    private final OnboardingService service = new OnboardingService(
            actorTransactions, actorTenants, provisioning, plans, checkouts, subscriptions, gateway);

    @Test
    void firstLoginStartsAtPlanSelectionAndExposesOnlyPublicPaymentConfig() {
        OnboardingStatusView status = service.status();

        assertEquals(OnboardingStatusView.SELECT_PLAN, status.step());
        assertEquals(1, status.plans().size());
        assertEquals(List.of("CRM", "POS"), status.plans().get(0).modules());
        assertEquals("public-client-id", status.payment().clientId());
        assertNull(status.checkout());
    }

    @Test
    void chargesThePlanPriceFromTheServerAndThenAsksForCompanyDetails() {
        CheckoutView started = service.startCheckout("BASICO");
        assertEquals(new BigDecimal("19.00"), gateway.lastAmount);
        assertEquals("ORDER123", started.providerOrderId());

        gateway.captureResult = new PaymentGateway.GatewayCapture(
                true, "CAPTURE1", new BigDecimal("19.00"), "USD", started.id().toString());
        CheckoutView paid = service.capture(started.id());

        assertEquals("PAID", paid.status());
        assertEquals(OnboardingStatusView.COMPANY_DETAILS, service.status().step());
    }

    @Test
    void rejectsCapturesThatDoNotMatchTheCheckout() {
        CheckoutView started = service.startCheckout("BASICO");
        gateway.captureResult = new PaymentGateway.GatewayCapture(
                true, "CAPTURE1", new BigDecimal("1.00"), "USD", started.id().toString());

        BillingException error = assertThrows(BillingException.class, () -> service.capture(started.id()));

        assertEquals("PAYMENT_MISMATCH", error.code());
        assertEquals(CheckoutStatus.CREATED, checkouts.rows.get(started.id()).status());
    }

    @Test
    void rejectsUncompletedPayments() {
        CheckoutView started = service.startCheckout("BASICO");
        gateway.captureResult = new PaymentGateway.GatewayCapture(false, null, null, null, null);

        assertEquals("PAYMENT_NOT_COMPLETED",
                assertThrows(BillingException.class, () -> service.capture(started.id())).code());
    }

    @Test
    void companyRegistrationRequiresAPaidCheckout() {
        CheckoutView started = service.startCheckout("BASICO");

        assertEquals("PAYMENT_REQUIRED",
                assertThrows(BillingException.class, () -> service.register(started.id(), COMPANY)).code());
        assertTrue(provisioned.isEmpty());
    }

    @Test
    void registrationProvisionsACleanTenantWithThePlanPermissionsAndClosesTheCheckout() {
        CheckoutView started = service.startCheckout("BASICO");
        gateway.captureResult = new PaymentGateway.GatewayCapture(
                true, "CAPTURE1", new BigDecimal("19.00"), "USD", started.id().toString());
        service.capture(started.id());

        RegistrationResult result = service.register(started.id(), COMPANY);

        assertNotNull(result.tenantId());
        assertEquals(List.of(result.tenantId() + "|" + ACTOR.value() + "|Mi Empresa S.A.|2"), provisioned);
        assertEquals(List.of(result.tenantId() + "|BASICO|" + started.id()), subscriptionsCreated);
        assertEquals(CheckoutStatus.COMPLETED, checkouts.rows.get(started.id()).status());
        assertEquals("CHECKOUT_ALREADY_COMPLETED",
                assertThrows(BillingException.class, () -> service.register(started.id(), COMPANY)).code());
    }

    @Test
    void actorsWithACompanyCannotBuyAgainFromOnboarding() {
        tenants.add(new ActorTenantView(UUID.randomUUID(), TenantStatus.ACTIVE, List.of("crm:customers:read")));

        assertEquals(OnboardingStatusView.COMPLETED, service.status().step());
        assertEquals("ALREADY_REGISTERED",
                assertThrows(BillingException.class, () -> service.startCheckout("BASICO")).code());
    }

    @Test
    void unknownPlansAndMissingGatewayCredentialsAreRejected() {
        assertEquals("PLAN_NOT_FOUND",
                assertThrows(BillingException.class, () -> service.startCheckout("GRATIS")).code());
        gateway.configured = false;
        assertEquals("PAYMENT_PROVIDER_NOT_CONFIGURED",
                assertThrows(BillingException.class, () -> service.startCheckout("BASICO")).code());
        assertFalse(service.status().payment().configured());
    }

    @Test
    void companyProfileIsNormalizedAndValidated() {
        assertEquals("ana@empresa.ec", COMPANY.contactEmail());
        assertEquals("EC", COMPANY.country());
        assertEquals("Pichincha", COMPANY.province());
        assertThrows(IllegalArgumentException.class, () -> new CompanyProfile(" ", "1790012345001", "Ana",
                "ana@empresa.ec", "0991234567", "Av 1", "Pichincha", "Quito", "EC", true));
        assertThrows(IllegalArgumentException.class, () -> new CompanyProfile("Empresa", "1790012345001", "Ana",
                "correo-invalido", "0991234567", "Av 1", "Pichincha", "Quito", "EC", true));
        assertThrows(IllegalArgumentException.class, () -> new CompanyProfile("Empresa", "17900123450019", "Ana",
                "ana@empresa.ec", "0991234567", "Av 1", "Pichincha", "Quito", "EC", true));
        assertThrows(IllegalArgumentException.class, () -> new CompanyProfile("Empresa", "1790012345001", "Ana",
                "ana@empresa.ec", "09912345678", "Av 1", "Pichincha", "Quito", "EC", true));
        assertThrows(IllegalArgumentException.class, () -> new CompanyProfile("Empresa", "1790012345001", "Ana",
                "ana@empresa.ec", "0991234567", "Av 1", "Pichincha", "Quito", "EC", false));
    }

    //SOLID: SRP — DOBLE EN MEMORIA DEL PUERTO DE CHECKOUTS.
    private static final class FakeCheckouts implements CheckoutStore {
        private final Map<UUID, Checkout> rows = new HashMap<>();

        @Override public void insert(Checkout checkout) { rows.put(checkout.id(), checkout); }
        @Override public Optional<Checkout> find(UUID id) { return Optional.ofNullable(rows.get(id)); }
        @Override public Optional<Checkout> findPaid(UUID actorId) {
            return rows.values().stream()
                    .filter(row -> row.actorId().equals(actorId) && row.status() == CheckoutStatus.PAID)
                    .findFirst();
        }
        @Override public void cancelOpen(UUID actorId) {
            rows.replaceAll((id, row) -> row.actorId().equals(actorId) && row.status() == CheckoutStatus.CREATED
                    ? with(row, row.providerOrderId(), row.providerCaptureId(), CheckoutStatus.CANCELLED, row.tenantId())
                    : row);
        }
        @Override public void attachProviderOrder(UUID id, String orderId) {
            Checkout row = rows.get(id);
            rows.put(id, with(row, orderId, null, row.status(), null));
        }
        @Override public boolean markPaid(UUID id, String captureId, UUID tenantId) {
            Checkout row = rows.get(id);
            if (row.status() != CheckoutStatus.CREATED) {
                return false;
            }
            rows.put(id, with(row, row.providerOrderId(), captureId, CheckoutStatus.PAID, tenantId));
            return true;
        }
        @Override public boolean markCompleted(UUID id) {
            Checkout row = rows.get(id);
            if (row.status() != CheckoutStatus.PAID) {
                return false;
            }
            rows.put(id, with(row, row.providerOrderId(), row.providerCaptureId(), CheckoutStatus.COMPLETED,
                    row.tenantId()));
            return true;
        }

        private static Checkout with(Checkout row, String orderId, String captureId, CheckoutStatus status, UUID tenantId) {
            return new Checkout(row.id(), row.actorId(), row.planCode(), row.amount(), row.currency(), orderId,
                    captureId, status, tenantId);
        }
    }

    //SOLID: SRP — DOBLE DE LA PASARELA DE PAGOS.
    private static final class FakeGateway implements PaymentGateway {
        private boolean configured = true;
        private BigDecimal lastAmount;
        private GatewayCapture captureResult;

        @Override public boolean isConfigured() { return configured; }
        @Override public String provider() { return "PAYPAL"; }
        @Override public String publicClientId() { return "public-client-id"; }
        @Override public String environment() { return "sandbox"; }
        @Override public GatewayOrder createOrder(UUID checkoutId, BigDecimal amount, String currency, String description) {
            lastAmount = amount;
            return new GatewayOrder("ORDER123");
        }
        @Override public GatewayCapture capture(String providerOrderId) { return captureResult; }
    }
}
