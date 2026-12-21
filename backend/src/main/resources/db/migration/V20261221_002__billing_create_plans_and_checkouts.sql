-- Monetizacion: catalogo de 3 planes, pagos (checkouts) por actor y suscripcion de cada tenant.
-- billing_plan y billing_plan_permission son datos GLOBALES de solo lectura (sin tenant_id ni RLS):
-- el runtime solo puede consultarlos. Los precios se cobran siempre desde esta tabla, nunca desde el cliente.

CREATE TABLE billing_plan (
    code VARCHAR(32) PRIMARY KEY CHECK (code ~ '^[A-Z_]{3,32}$'),
    name VARCHAR(60) NOT NULL CHECK (length(trim(name)) > 0),
    description VARCHAR(250) NOT NULL,
    price_usd NUMERIC(10, 2) NOT NULL CHECK (price_usd > 0),
    billing_period_months SMALLINT NOT NULL CHECK (billing_period_months BETWEEN 1 AND 12),
    max_users SMALLINT NOT NULL CHECK (max_users > 0),
    sort_order SMALLINT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE billing_plan_permission (
    plan_code VARCHAR(32) NOT NULL REFERENCES billing_plan (code),
    permission_code VARCHAR(120) NOT NULL CHECK (length(trim(permission_code)) > 0),
    CONSTRAINT pk_billing_plan_permission PRIMARY KEY (plan_code, permission_code)
);

INSERT INTO billing_plan (code, name, description, price_usd, billing_period_months, max_users, sort_order) VALUES
    ('BASICO', 'Básico', 'Clientes, inventario, ventas y contabilidad para empezar a operar.', 19.00, 1, 1, 1),
    ('PROFESIONAL', 'Profesional', 'Todo lo del Básico más proyectos y tareas, y gestión de usuarios.', 39.00, 1, 5, 2),
    ('EMPRESARIAL', 'Empresarial', 'Todo lo del Profesional más campañas de marketing por correo.', 69.00, 1, 25, 3);

-- Permisos del plan Basico; los planes superiores los heredan mediante los INSERT ... SELECT de abajo.
INSERT INTO billing_plan_permission (plan_code, permission_code)
SELECT 'BASICO', permission_code FROM (VALUES
    ('tenancy:tenant:manage'),
    ('crm:customers:read'), ('crm:customers:create'), ('crm:customers:update'), ('crm:customers:archive'),
    ('inventory:catalog:read'), ('inventory:catalog:manage'),
    ('inventory:stock:read'), ('inventory:stock:receive'), ('inventory:stock:issue'),
    ('inventory:stock:reserve'), ('inventory:stock:confirm'), ('inventory:stock:release'),
    ('pos:sale:read'),
    ('accounting:entry:read'), ('accounting:entry:create'), ('accounting:entry:reverse')
) AS basic(permission_code);

INSERT INTO billing_plan_permission (plan_code, permission_code)
SELECT 'PROFESIONAL', permission_code FROM billing_plan_permission WHERE plan_code = 'BASICO'
UNION ALL
SELECT 'PROFESIONAL', permission_code FROM (VALUES
    ('tenancy:membership:manage'),
    ('projects:projects:read'), ('projects:projects:create'), ('projects:projects:update'),
    ('projects:projects:delete'), ('projects:projects:purge'),
    ('projects:tasks:read'), ('projects:tasks:create'), ('projects:tasks:update'),
    ('projects:tasks:delete'), ('projects:tasks:purge')
) AS professional(permission_code);

INSERT INTO billing_plan_permission (plan_code, permission_code)
SELECT 'EMPRESARIAL', permission_code FROM billing_plan_permission WHERE plan_code = 'PROFESIONAL'
UNION ALL
SELECT 'EMPRESARIAL', permission_code FROM (VALUES
    ('marketing:campaigns:read'), ('marketing:campaigns:manage'), ('marketing:campaigns:send'),
    ('marketing:templates:read'), ('marketing:templates:manage'), ('marketing:consents:manage')
) AS enterprise(permission_code);

-- Un checkout es un intento de pago de un actor que todavia no tiene empresa.
-- CREATED: orden creada en la pasarela. PAID: pago capturado y verificado en el servidor, tenant_id reservado.
-- COMPLETED: empresa registrada (ya no admite cambios). CANCELLED: reemplazado por otro intento.
CREATE TABLE billing_checkout (
    id UUID PRIMARY KEY,
    actor_id UUID NOT NULL,
    plan_code VARCHAR(32) NOT NULL REFERENCES billing_plan (code),
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL CHECK (currency = 'USD'),
    provider VARCHAR(16) NOT NULL CHECK (provider IN ('PAYPAL')),
    provider_order_id VARCHAR(64) UNIQUE,
    provider_capture_id VARCHAR(64) UNIQUE,
    status VARCHAR(16) NOT NULL CHECK (status IN ('CREATED', 'PAID', 'COMPLETED', 'CANCELLED')),
    tenant_id UUID UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    CONSTRAINT ck_billing_checkout_paid CHECK (
        status NOT IN ('PAID', 'COMPLETED')
        OR (provider_capture_id IS NOT NULL AND tenant_id IS NOT NULL AND paid_at IS NOT NULL)),
    CONSTRAINT ck_billing_checkout_completed CHECK (status <> 'COMPLETED' OR completed_at IS NOT NULL)
);

-- Un actor no puede tener dos pagos pendientes de registrar empresa al mismo tiempo.
CREATE UNIQUE INDEX uq_billing_checkout_one_paid_per_actor ON billing_checkout (actor_id) WHERE status = 'PAID';
CREATE INDEX ix_billing_checkout_actor_status ON billing_checkout (actor_id, status);

ALTER TABLE billing_checkout ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_checkout FORCE ROW LEVEL SECURITY;
CREATE POLICY billing_checkout_owner ON billing_checkout
    USING (actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid)
    WITH CHECK (actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid);

-- Suscripcion activa de cada tenant; nace solo de un checkout PAID del mismo actor y del mismo plan.
CREATE TABLE billing_subscription (
    tenant_id UUID PRIMARY KEY REFERENCES tenant (id),
    plan_code VARCHAR(32) NOT NULL REFERENCES billing_plan (code),
    checkout_id UUID NOT NULL UNIQUE REFERENCES billing_checkout (id),
    status VARCHAR(16) NOT NULL CHECK (status IN ('ACTIVE', 'PAST_DUE', 'CANCELLED')),
    started_at TIMESTAMPTZ NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    created_by UUID NOT NULL,
    CONSTRAINT ck_billing_subscription_period CHECK (current_period_end > started_at)
);

ALTER TABLE billing_subscription ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_subscription FORCE ROW LEVEL SECURITY;
CREATE POLICY billing_subscription_selected_tenant ON billing_subscription
    FOR SELECT
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY billing_subscription_buyer ON billing_subscription
    FOR SELECT
    USING (EXISTS (SELECT 1 FROM billing_checkout paid WHERE paid.id = billing_subscription.checkout_id));
CREATE POLICY billing_subscription_from_paid_checkout ON billing_subscription
    FOR INSERT
    WITH CHECK (created_by = NULLIF(current_setting('app.actor_id', true), '')::uuid
       AND status = 'ACTIVE'
       AND EXISTS (
           SELECT 1 FROM billing_checkout paid
           WHERE paid.id = billing_subscription.checkout_id
             AND paid.tenant_id = billing_subscription.tenant_id
             AND paid.plan_code = billing_subscription.plan_code
             AND paid.status = 'PAID'
       ));

GRANT SELECT ON billing_plan, billing_plan_permission TO erp_runtime;
GRANT SELECT, INSERT, UPDATE ON billing_checkout TO erp_runtime;
GRANT SELECT, INSERT ON billing_subscription TO erp_runtime;
