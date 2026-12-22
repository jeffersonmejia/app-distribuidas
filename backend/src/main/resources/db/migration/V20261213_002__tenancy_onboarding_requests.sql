-- Solicitudes de registro/onboarding con pago PayPal Sandbox y aprobacion administrativa.
-- Respeta RLS fail-closed y permite al admin con tenancy:onboarding:manage aprovisionar nuevos tenants.

CREATE TABLE onboarding_request (
    id UUID PRIMARY KEY,
    actor_id UUID NOT NULL,
    applicant_email VARCHAR(255) NOT NULL,
    organization_name VARCHAR(160) NOT NULL,
    legal_name VARCHAR(160) NOT NULL,
    ruc VARCHAR(13) NOT NULL CHECK (ruc ~ '^[0-9]{13}$'),
    phone VARCHAR(32) NOT NULL,
    city VARCHAR(120) NOT NULL DEFAULT 'Santo Domingo de los Colorados',
    address VARCHAR(240) NOT NULL,
    plan_code VARCHAR(32) NOT NULL CHECK (plan_code IN ('EMPRENDEDOR', 'PYME', 'EMPRESARIAL')),
    subtotal_amount NUMERIC(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
    tax_amount NUMERIC(12, 2) NOT NULL CHECK (tax_amount >= 0),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    sandbox_balance_before NUMERIC(12, 2) NOT NULL DEFAULT 500.00,
    sandbox_balance_after NUMERIC(12, 2) NOT NULL CHECK (sandbox_balance_after >= 0),
    paypal_order_id VARCHAR(120) NOT NULL,
    paypal_payer_email VARCHAR(255) NOT NULL,
    invoice_number VARCHAR(40) NOT NULL,
    status VARCHAR(24) NOT NULL CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED')),
    provisioned_tenant_id UUID REFERENCES tenant (id),
    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    review_notes VARCHAR(300),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_onboarding_request_actor_created ON onboarding_request (actor_id, created_at DESC);
CREATE INDEX idx_onboarding_request_status_created ON onboarding_request (status, created_at DESC);

ALTER TABLE onboarding_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_request FORCE ROW LEVEL SECURITY;

CREATE POLICY onboarding_actor_self_select ON onboarding_request
    FOR SELECT
    USING (current_setting('app.actor_discovery', true) = 'true'
       AND NULLIF(current_setting('app.requested_tenant_id', true), '') IS NULL
       AND actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid);

CREATE POLICY onboarding_actor_self_insert ON onboarding_request
    FOR INSERT
    WITH CHECK (current_setting('app.actor_discovery', true) = 'true'
       AND NULLIF(current_setting('app.requested_tenant_id', true), '') IS NULL
       AND actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid);

CREATE POLICY onboarding_admin_manage ON onboarding_request
    USING (current_setting('app.permission', true) = 'tenancy:onboarding:manage')
    WITH CHECK (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

CREATE POLICY tenant_onboarding_provision ON tenant
    FOR INSERT
    WITH CHECK (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

CREATE POLICY membership_onboarding_provision ON tenant_membership
    FOR INSERT
    WITH CHECK (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

CREATE POLICY membership_permission_onboarding_provision ON tenant_membership_permission
    FOR INSERT
    WITH CHECK (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

GRANT SELECT, INSERT, UPDATE ON onboarding_request TO erp_runtime;
GRANT INSERT ON tenant TO erp_runtime;
