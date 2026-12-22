package com.erp.features.tenancy.infrastructure;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.TenantAccess;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.domain.OnboardingPlan;
import com.erp.features.tenancy.domain.OnboardingStatus;
import com.erp.features.tenancy.infrastructure.persistence.MembershipEntity;
import com.erp.features.tenancy.infrastructure.persistence.MembershipRepository;
import com.erp.features.tenancy.infrastructure.persistence.OnboardingRequestEntity;
import com.erp.features.tenancy.infrastructure.persistence.OnboardingRequestRepository;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import com.erp.features.tenancy.infrastructure.persistence.TenantEntity;
import com.erp.features.tenancy.infrastructure.persistence.TenantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

//SOLID: SRP — GESTIONA REGISTRO DE CUENTAS CON PAYPAL SANDBOX Y APROBACIÓN ADMINISTRATIVA ACID.
@Service("tenancyOnboardingService")
public class OnboardingService {
    private final AuthenticatedActor authenticatedActor;
    private final TenantAccess tenantAccess;
    private final OnboardingRequestRepository requests;
    private final TenantRepository tenants;
    private final MembershipRepository memberships;
    private final PostgresTransactionContext postgresContext;
    private final PayPalSandboxClient payPalClient;
    private final TransactionTemplate selfTransaction;
    private final TransactionTemplate selfReadOnlyTransaction;

    public OnboardingService(
            AuthenticatedActor authenticatedActor,
            TenantAccess tenantAccess,
            OnboardingRequestRepository requests,
            TenantRepository tenants,
            MembershipRepository memberships,
            PostgresTransactionContext postgresContext,
            PayPalSandboxClient payPalClient,
            PlatformTransactionManager transactionManager) {
        this.authenticatedActor = authenticatedActor;
        this.tenantAccess = tenantAccess;
        this.requests = requests;
        this.tenants = tenants;
        this.memberships = memberships;
        this.postgresContext = postgresContext;
        this.payPalClient = payPalClient;
        this.selfTransaction = new TransactionTemplate(transactionManager);
        this.selfTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.selfReadOnlyTransaction = new TransactionTemplate(transactionManager);
        this.selfReadOnlyTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.selfReadOnlyTransaction.setReadOnly(true);
    }

    public List<PlanView> listPlans() {
        return Arrays.stream(OnboardingPlan.values())
                .map(plan -> new PlanView(
                        plan.name(),
                        plan.displayName(),
                        plan.description(),
                        plan.monthlySubtotal().toPlainString(),
                        plan.taxAmount().toPlainString(),
                        plan.totalAmount().toPlainString(),
                        plan == OnboardingPlan.PYME,
                        plan.features()))
                .toList();
    }

    public MyOnboardingView getMyStatus() {
        UUID actorId = authenticatedActor.actorId().value();
        Optional<OnboardingRequestView> latest = selfReadOnlyTransaction.execute(status -> {
            postgresContext.setActor(actorId.toString());
            postgresContext.setActorDiscovery(true);
            return requests.findTopByActorIdOrderByCreatedAtDesc(actorId).map(OnboardingService::toView);
        });
        OnboardingRequestView view = latest == null ? null : latest.orElse(null);
        BigDecimal availableBalance = resolveCurrentSandboxBalance(actorId);
        return new MyOnboardingView(
                payPalClient.initialBalance().toPlainString(),
                availableBalance.toPlainString(),
                payPalClient.defaultPayerEmail(),
                view);
    }

    public OnboardingRequestView submitRegistration(SubmitInput input) {
        validateInput(input);
        UUID actorId = authenticatedActor.actorId().value();
        OnboardingPlan plan = input.planCode();
        BigDecimal total = plan.totalAmount();
        BigDecimal balanceBefore = resolveCurrentSandboxBalance(actorId);
        BigDecimal balanceAfter = balanceBefore.subtract(total).setScale(2, RoundingMode.HALF_UP);
        if (balanceAfter.signum() < 0) {
            throw new IllegalArgumentException("Saldo insuficiente en la cuenta PayPal Sandbox.");
        }

        String paypalOrderId = payPalClient.createSandboxOrder(plan.displayName(), total);
        UUID requestId = UUID.randomUUID();
        String invoiceNumber = "FAC-SD-2026-" + requestId.toString().substring(0, 6).toUpperCase();
        String city = input.city() == null || input.city().isBlank()
                ? "Santo Domingo de los Colorados"
                : input.city().trim();

        return selfTransaction.execute(status -> {
            postgresContext.setActor(actorId.toString());
            postgresContext.setActorDiscovery(true);
            OnboardingRequestEntity entity = OnboardingRequestEntity.newPending(
                    requestId,
                    actorId,
                    input.applicantEmail().trim(),
                    input.organizationName().trim(),
                    input.legalName().trim(),
                    input.ruc().trim(),
                    input.phone().trim(),
                    city,
                    input.address().trim(),
                    plan,
                    balanceBefore,
                    balanceAfter,
                    paypalOrderId,
                    payPalClient.defaultPayerEmail(),
                    invoiceNumber);
            return toView(requests.save(entity));
        });
    }

    private BigDecimal resolveCurrentSandboxBalance(UUID actorId) {
        Optional<BigDecimal> liveBalance = payPalClient.fetchRealUsdBalance();
        if (liveBalance.isPresent()) {
            return liveBalance.get();
        }
        BigDecimal debited = selfReadOnlyTransaction.execute(status -> {
            postgresContext.setActor(actorId.toString());
            postgresContext.setActorDiscovery(true);
            BigDecimal sum = requests.sumDebitedByPayerEmail(payPalClient.defaultPayerEmail());
            return sum == null ? BigDecimal.ZERO : sum;
        });
        BigDecimal safeDebited = debited == null ? BigDecimal.ZERO : debited;
        return payPalClient.initialBalance().subtract(safeDebited).setScale(2, RoundingMode.HALF_UP);
    }

    public List<OnboardingRequestView> listAllForAdmin(TenantId adminTenant) {
        return tenantAccess.execute(adminTenant, "tenancy:onboarding:manage",
                context -> requests.findAllByOrderByCreatedAtDesc().stream().map(OnboardingService::toView).toList());
    }

    public OnboardingRequestView approve(TenantId adminTenant, UUID requestId, String notes) {
        return tenantAccess.execute(adminTenant, "tenancy:onboarding:manage", context -> {
            OnboardingRequestEntity request = requests.findById(requestId)
                    .orElseThrow(() -> new IllegalArgumentException("Solicitud no encontrada."));
            if (request.getStatus() != OnboardingStatus.PENDING_APPROVAL) {
                throw new IllegalStateException("La solicitud ya fue procesada.");
            }
            UUID newTenantId = UUID.randomUUID();
            UUID adminActorId = context.actorId().value();
            tenants.save(TenantEntity.newActive(newTenantId, adminActorId));
            memberships.save(MembershipEntity.newActive(
                    UUID.randomUUID(),
                    newTenantId,
                    request.getActorId(),
                    adminActorId,
                    request.getPlanCode().permissions()));
            request.approve(newTenantId, adminActorId, cleanNotes(notes));
            return toView(requests.save(request));
        });
    }

    public OnboardingRequestView reject(TenantId adminTenant, UUID requestId, String notes) {
        return tenantAccess.execute(adminTenant, "tenancy:onboarding:manage", context -> {
            OnboardingRequestEntity request = requests.findById(requestId)
                    .orElseThrow(() -> new IllegalArgumentException("Solicitud no encontrada."));
            if (request.getStatus() != OnboardingStatus.PENDING_APPROVAL) {
                throw new IllegalStateException("La solicitud ya fue procesada.");
            }
            request.reject(context.actorId().value(), cleanNotes(notes));
            return toView(requests.save(request));
        });
    }

    private static void validateInput(SubmitInput input) {
        if (input == null || input.planCode() == null
                || blank(input.applicantEmail()) || blank(input.organizationName())
                || blank(input.legalName()) || blank(input.phone()) || blank(input.address())
                || input.ruc() == null || !input.ruc().trim().matches("^[0-9]{13}$")) {
            throw new IllegalArgumentException("Completa todos los campos obligatorios y un RUC válido de 13 dígitos.");
        }
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static String cleanNotes(String notes) {
        if (notes == null || notes.isBlank()) { return null; }
        String trimmed = notes.trim();
        return trimmed.length() > 300 ? trimmed.substring(0, 300) : trimmed;
    }

    private static OnboardingRequestView toView(OnboardingRequestEntity e) {
        return new OnboardingRequestView(
                e.getId(),
                e.getActorId(),
                e.getApplicantEmail(),
                e.getOrganizationName(),
                e.getLegalName(),
                e.getRuc(),
                e.getPhone(),
                e.getCity(),
                e.getAddress(),
                e.getPlanCode().name(),
                e.getPlanCode().displayName(),
                e.getSubtotalAmount().toPlainString(),
                e.getTaxAmount().toPlainString(),
                e.getTotalAmount().toPlainString(),
                e.getSandboxBalanceBefore().toPlainString(),
                e.getSandboxBalanceAfter().toPlainString(),
                e.getPaypalOrderId(),
                e.getPaypalPayerEmail(),
                e.getInvoiceNumber(),
                e.getStatus().name(),
                e.getProvisionedTenantId(),
                e.getReviewedAt(),
                e.getReviewNotes(),
                e.getCreatedAt());
    }

    public record PlanView(String code, String name, String description, String subtotal,
                           String taxAmount, String total, boolean recommended, List<String> features) { }

    public record MyOnboardingView(String simulatedLimit, String currentBalance, String paypalPayerEmail,
                                   OnboardingRequestView latestRequest) { }

    public record SubmitInput(String applicantEmail, String organizationName, String legalName,
                              String ruc, String phone, String city, String address, OnboardingPlan planCode) { }

    public record OnboardingRequestView(
            UUID id, UUID actorId, String applicantEmail, String organizationName, String legalName,
            String ruc, String phone, String city, String address, String planCode, String planName,
            String subtotalAmount, String taxAmount, String totalAmount,
            String sandboxBalanceBefore, String sandboxBalanceAfter,
            String paypalOrderId, String paypalPayerEmail, String invoiceNumber,
            String status, UUID provisionedTenantId, Instant reviewedAt, String reviewNotes, Instant createdAt) { }
}
