package com.erp.features.tenancy.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.TenantAccess;
import com.erp.features.tenancy.api.TenantContext;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.api.TenantOperation;
import com.erp.features.tenancy.domain.OnboardingPlan;
import com.erp.features.tenancy.domain.OnboardingStatus;
import com.erp.features.tenancy.domain.TenantStatus;
import com.erp.features.tenancy.infrastructure.persistence.MembershipEntity;
import com.erp.features.tenancy.infrastructure.persistence.MembershipRepository;
import com.erp.features.tenancy.infrastructure.persistence.OnboardingRequestEntity;
import com.erp.features.tenancy.infrastructure.persistence.OnboardingRequestRepository;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import com.erp.features.tenancy.infrastructure.persistence.TenantEntity;
import com.erp.features.tenancy.infrastructure.persistence.TenantRepository;
import com.erp.features.tenancy.presentation.controller.OnboardingController;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;

//SOLID: SRP — ESTA SUITE VERIFICA ONBOARDING, ENTIDADES DE TENANCY Y CONTROLADOR DE ONBOARDING.
class OnboardingServiceUnitTest {
    private static final ActorId ACTOR = new ActorId(UUID.fromString("60000000-0000-4000-8000-000000000006"));
    private static final ActorId ADMIN = new ActorId(UUID.fromString("60000000-0000-4000-8000-000000000099"));
    private static final TenantId ADMIN_TENANT = new TenantId(UUID.fromString("60000000-0000-4000-8000-000000000001"));

    private AuthenticatedActor authenticatedActor;
    private TenantAccess tenantAccess;
    private OnboardingRequestRepository requests;
    private TenantRepository tenants;
    private MembershipRepository memberships;
    private PostgresTransactionContext postgresContext;
    private PayPalSandboxClient payPalClient;
    private OnboardingService service;

    @BeforeEach
    void setUp() {
        authenticatedActor = mock(AuthenticatedActor.class);
        when(authenticatedActor.actorId()).thenReturn(ACTOR);
        requests = mock(OnboardingRequestRepository.class);
        tenants = mock(TenantRepository.class);
        memberships = mock(MembershipRepository.class);
        postgresContext = mock(PostgresTransactionContext.class);
        payPalClient = mock(PayPalSandboxClient.class);
        when(payPalClient.initialBalance()).thenReturn(new BigDecimal("5000.00"));
        when(payPalClient.defaultPayerEmail()).thenReturn("payer@example.com");

        tenantAccess = new TenantAccess() {
            @Override
            public <T> T execute(TenantId tenantId, String permission, TenantOperation<T> operation) {
                return operation.apply(new TenantContext(tenantId, ADMIN));
            }
        };

        service = new OnboardingService(
                authenticatedActor, tenantAccess, requests, tenants, memberships,
                postgresContext, payPalClient, new NoOpTransactionManager());
    }

    @Test
    void listsAllThreePlansWithPricingAndFeatures() {
        List<OnboardingService.PlanView> plans = service.listPlans();
        assertEquals(3, plans.size());
        assertEquals("EMPRENDEDOR", plans.get(0).code());
        assertEquals("PYME", plans.get(1).code());
        assertTrue(plans.get(1).recommended());
        assertEquals("EMPRESARIAL", plans.get(2).code());
        assertTrue(OnboardingPlan.EMPRESARIAL.permissions().contains("marketing:campaigns:send"));
    }

    @Test
    void getMyStatusUsesLiveBalanceOrFallbackDebitedSum() {
        when(requests.findTopByActorIdOrderByCreatedAtDesc(ACTOR.value())).thenReturn(Optional.empty());
        when(payPalClient.fetchRealUsdBalance()).thenReturn(Optional.of(new BigDecimal("4200.50")));

        OnboardingService.MyOnboardingView live = service.getMyStatus();
        assertEquals("4200.50", live.currentBalance());
        assertNull(live.latestRequest());

        when(payPalClient.fetchRealUsdBalance()).thenReturn(Optional.empty());
        when(requests.sumDebitedByPayerEmail("payer@example.com")).thenReturn(new BigDecimal("100.00"));
        OnboardingService.MyOnboardingView fallback = service.getMyStatus();
        assertEquals("4900.00", fallback.currentBalance());
    }

    @Test
    void submitRegistrationValidatesBalanceAndPersistsPendingRequest() {
        assertThrows(IllegalArgumentException.class, () -> service.submitRegistration(null));
        assertThrows(IllegalArgumentException.class, () -> service.submitRegistration(
                new OnboardingService.SubmitInput("a@b.ec", "Org", "Legal", "123", "099", "Quito", "Dir", OnboardingPlan.PYME)));

        OnboardingService.SubmitInput valid = new OnboardingService.SubmitInput(
                "user@empresa.ec", "Mi Empresa", "Mi Empresa S.A.", "1790012345001",
                "0999999999", "  ", "Av. Quito 123", OnboardingPlan.PYME);

        when(payPalClient.fetchRealUsdBalance()).thenReturn(Optional.of(new BigDecimal("10.00")));
        assertThrows(IllegalArgumentException.class, () -> service.submitRegistration(valid));

        when(payPalClient.fetchRealUsdBalance()).thenReturn(Optional.of(new BigDecimal("500.00")));
        when(payPalClient.createSandboxOrder(eq(OnboardingPlan.PYME.displayName()), eq(OnboardingPlan.PYME.totalAmount())))
                .thenReturn("ORDER-XYZ");
        when(requests.save(any(OnboardingRequestEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        OnboardingService.OnboardingRequestView created = service.submitRegistration(valid);
        assertEquals("PENDING_APPROVAL", created.status());
        assertEquals("Santo Domingo de los Colorados", created.city());
        assertEquals("ORDER-XYZ", created.paypalOrderId());
        assertNotNull(created.invoiceNumber());
    }

    @Test
    void adminListsApprovesAndRejectsRequestsAndUpdatesTenantEntity() {
        UUID reqId = UUID.randomUUID();
        OnboardingRequestEntity pending = OnboardingRequestEntity.newPending(
                reqId, ACTOR.value(), "user@empresa.ec", "Mi Empresa", "Mi Empresa S.A.",
                "1790012345001", "0999999999", "Quito", "Dir", OnboardingPlan.EMPRENDEDOR,
                new BigDecimal("5000.00"), new BigDecimal("4978.15"), "ORD-1", "payer@example.com", "FAC-1");
        when(requests.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(pending));
        when(requests.findById(reqId)).thenReturn(Optional.of(pending));
        when(requests.save(any(OnboardingRequestEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        assertEquals(1, service.listAllForAdmin(ADMIN_TENANT).size());

        String longNote = "x".repeat(350);
        OnboardingService.OnboardingRequestView approved = service.approve(ADMIN_TENANT, reqId, longNote);
        assertEquals("APPROVED", approved.status());
        assertEquals(300, approved.reviewNotes().length());
        assertNotNull(approved.provisionedTenantId());
        assertEquals(ADMIN.value(), pending.getReviewedBy());
        verify(tenants).save(any(TenantEntity.class));
        verify(memberships).save(any(MembershipEntity.class));

        assertThrows(IllegalStateException.class, () -> service.approve(ADMIN_TENANT, reqId, "dup"));
        assertThrows(IllegalStateException.class, () -> service.reject(ADMIN_TENANT, reqId, "dup"));

        UUID reqId2 = UUID.randomUUID();
        OnboardingRequestEntity pending2 = OnboardingRequestEntity.newPending(
                reqId2, ACTOR.value(), "u2@empresa.ec", "Org2", "Org2 S.A.",
                "1790012345001", "099", "Quito", "Dir", OnboardingPlan.EMPRESARIAL,
                new BigDecimal("5000.00"), new BigDecimal("4909.15"), "ORD-2", "payer@example.com", "FAC-2");
        when(requests.findById(reqId2)).thenReturn(Optional.of(pending2));
        OnboardingService.OnboardingRequestView rejected = service.reject(ADMIN_TENANT, reqId2, "  ");
        assertEquals(OnboardingStatus.REJECTED.name(), rejected.status());
        assertNull(rejected.reviewNotes());

        when(requests.findById(any(UUID.class))).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class, () -> service.approve(ADMIN_TENANT, UUID.randomUUID(), null));
        assertThrows(IllegalArgumentException.class, () -> service.reject(ADMIN_TENANT, UUID.randomUUID(), null));

        TenantEntity tenant = TenantEntity.newActive(UUID.randomUUID(), ADMIN.value());
        assertEquals(TenantStatus.ACTIVE, tenant.getStatus());
        tenant.setStatus(TenantStatus.SUSPENDED, ADMIN.value());
        assertEquals(TenantStatus.SUSPENDED, tenant.getStatus());
        assertNotNull(tenant.getId());
    }

    @Test
    void onboardingControllerDelegatesAndHandlesErrors() {
        OnboardingService mockSvc = mock(OnboardingService.class);
        OnboardingController controller = new OnboardingController(mockSvc);
        UUID tenantUuid = ADMIN_TENANT.value();
        UUID reqUuid = UUID.randomUUID();

        when(mockSvc.listPlans()).thenReturn(List.of());
        when(mockSvc.getMyStatus()).thenReturn(new OnboardingService.MyOnboardingView("5000.00", "5000.00", "p@e.com", null));
        when(mockSvc.listAllForAdmin(ADMIN_TENANT)).thenReturn(List.of());

        assertEquals(List.of(), controller.plans());
        assertEquals("5000.00", controller.myStatus().currentBalance());
        assertEquals(HttpStatus.CREATED, controller.register(null).getStatusCode());
        assertEquals(List.of(), controller.listAll(tenantUuid));
        controller.approve(tenantUuid, reqUuid, new OnboardingController.ReviewInput("ok"));
        controller.approve(tenantUuid, reqUuid, null);
        controller.reject(tenantUuid, reqUuid, new OnboardingController.ReviewInput("no"));
        controller.reject(tenantUuid, reqUuid, null);

        ResponseEntity<Map<String, String>> bad = controller.badRequest(new IllegalArgumentException("bad"));
        assertEquals(HttpStatus.BAD_REQUEST, bad.getStatusCode());
        assertEquals("INVALID_REQUEST", bad.getBody().get("code"));

        ResponseEntity<Map<String, String>> conflict = controller.conflict(new IllegalStateException("conflict"));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());
        assertEquals("STATE_CONFLICT", conflict.getBody().get("code"));
    }

    private static final class NoOpTransactionManager extends AbstractPlatformTransactionManager {
        @Override
        protected Object doGetTransaction() {
            return new Object();
        }

        @Override
        protected void doBegin(Object transaction, TransactionDefinition definition) {
        }

        @Override
        protected void doCommit(DefaultTransactionStatus status) {
        }

        @Override
        protected void doRollback(DefaultTransactionStatus status) {
        }
    }
}
