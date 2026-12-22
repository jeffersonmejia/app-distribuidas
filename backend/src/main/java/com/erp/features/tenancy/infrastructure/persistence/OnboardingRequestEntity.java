package com.erp.features.tenancy.infrastructure.persistence;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.erp.features.tenancy.domain.OnboardingPlan;
import com.erp.features.tenancy.domain.OnboardingStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

//SOLID: SRP — ESTA ENTIDAD PERSISTE LA SOLICITUD DE REGISTRO, PAGO PAYPAL SANDBOX Y REVISIÓN ADMIN.
@Entity
@Table(name = "onboarding_request")
public class OnboardingRequestEntity {
    @Id
    private UUID id;

    @Column(name = "actor_id", nullable = false)
    private UUID actorId;

    @Column(name = "applicant_email", nullable = false, length = 255)
    private String applicantEmail;

    @Column(name = "organization_name", nullable = false, length = 160)
    private String organizationName;

    @Column(name = "legal_name", nullable = false, length = 160)
    private String legalName;

    @Column(name = "ruc", nullable = false, length = 13)
    private String ruc;

    @Column(name = "phone", nullable = false, length = 32)
    private String phone;

    @Column(name = "city", nullable = false, length = 120)
    private String city;

    @Column(name = "address", nullable = false, length = 240)
    private String address;

    @Enumerated(EnumType.STRING)
    @Column(name = "plan_code", nullable = false, length = 32)
    private OnboardingPlan planCode;

    @Column(name = "subtotal_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotalAmount;

    @Column(name = "tax_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal taxAmount;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "sandbox_balance_before", nullable = false, precision = 12, scale = 2)
    private BigDecimal sandboxBalanceBefore;

    @Column(name = "sandbox_balance_after", nullable = false, precision = 12, scale = 2)
    private BigDecimal sandboxBalanceAfter;

    @Column(name = "paypal_order_id", nullable = false, length = 120)
    private String paypalOrderId;

    @Column(name = "paypal_payer_email", nullable = false, length = 255)
    private String paypalPayerEmail;

    @Column(name = "invoice_number", nullable = false, length = 40)
    private String invoiceNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private OnboardingStatus status;

    @Column(name = "provisioned_tenant_id")
    private UUID provisionedTenantId;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "review_notes", length = 300)
    private String reviewNotes;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected OnboardingRequestEntity() { }

    public static OnboardingRequestEntity newPending(
            UUID id, UUID actorId, String applicantEmail, String organizationName, String legalName,
            String ruc, String phone, String city, String address, OnboardingPlan plan,
            BigDecimal balanceBefore, BigDecimal balanceAfter, String paypalOrderId,
            String paypalPayerEmail, String invoiceNumber) {
        Instant now = Instant.now();
        OnboardingRequestEntity e = new OnboardingRequestEntity();
        e.id = id;
        e.actorId = actorId;
        e.applicantEmail = applicantEmail;
        e.organizationName = organizationName;
        e.legalName = legalName;
        e.ruc = ruc;
        e.phone = phone;
        e.city = city;
        e.address = address;
        e.planCode = plan;
        e.subtotalAmount = plan.monthlySubtotal();
        e.taxAmount = plan.taxAmount();
        e.totalAmount = plan.totalAmount();
        e.sandboxBalanceBefore = balanceBefore;
        e.sandboxBalanceAfter = balanceAfter;
        e.paypalOrderId = paypalOrderId;
        e.paypalPayerEmail = paypalPayerEmail;
        e.invoiceNumber = invoiceNumber;
        e.status = OnboardingStatus.PENDING_APPROVAL;
        e.createdAt = now;
        e.updatedAt = now;
        return e;
    }

    public void approve(UUID tenantId, UUID adminActorId, String notes) {
        Instant now = Instant.now();
        this.status = OnboardingStatus.APPROVED;
        this.provisionedTenantId = tenantId;
        this.reviewedBy = adminActorId;
        this.reviewedAt = now;
        this.reviewNotes = notes;
        this.updatedAt = now;
    }

    public void reject(UUID adminActorId, String notes) {
        Instant now = Instant.now();
        this.status = OnboardingStatus.REJECTED;
        this.reviewedBy = adminActorId;
        this.reviewedAt = now;
        this.reviewNotes = notes;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getActorId() { return actorId; }
    public String getApplicantEmail() { return applicantEmail; }
    public String getOrganizationName() { return organizationName; }
    public String getLegalName() { return legalName; }
    public String getRuc() { return ruc; }
    public String getPhone() { return phone; }
    public String getCity() { return city; }
    public String getAddress() { return address; }
    public OnboardingPlan getPlanCode() { return planCode; }
    public BigDecimal getSubtotalAmount() { return subtotalAmount; }
    public BigDecimal getTaxAmount() { return taxAmount; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public BigDecimal getSandboxBalanceBefore() { return sandboxBalanceBefore; }
    public BigDecimal getSandboxBalanceAfter() { return sandboxBalanceAfter; }
    public String getPaypalOrderId() { return paypalOrderId; }
    public String getPaypalPayerEmail() { return paypalPayerEmail; }
    public String getInvoiceNumber() { return invoiceNumber; }
    public OnboardingStatus getStatus() { return status; }
    public UUID getProvisionedTenantId() { return provisionedTenantId; }
    public UUID getReviewedBy() { return reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }
    public String getReviewNotes() { return reviewNotes; }
    public Instant getCreatedAt() { return createdAt; }
}
