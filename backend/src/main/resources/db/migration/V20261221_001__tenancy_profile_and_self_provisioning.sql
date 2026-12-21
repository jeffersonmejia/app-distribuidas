-- Alta de empresas por autoservicio (onboarding con plan pagado).
-- El actor autenticado solo puede crear un tenant NUEVO dentro de la transaccion marcada con
-- app.provisioning_tenant_id, quedar como su unico miembro inicial y registrar el perfil de la empresa.
-- Las politicas exigen que el tenant se haya insertado en ESTA misma transaccion (created_at = now()),
-- por lo que no sirven para entrar a tenants existentes. Fallan cerradas sin app.actor_id.

CREATE TABLE tenant_profile (
    tenant_id UUID PRIMARY KEY REFERENCES tenant (id),
    company_name VARCHAR(160) NOT NULL CHECK (length(trim(company_name)) > 0),
    tax_id VARCHAR(20) NOT NULL CHECK (tax_id ~ '^[0-9A-Za-z-]{5,20}$'),
    contact_name VARCHAR(120) NOT NULL CHECK (length(trim(contact_name)) > 0),
    contact_email VARCHAR(254) NOT NULL CHECK (contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
    contact_phone VARCHAR(30) NOT NULL CHECK (contact_phone ~ '^[0-9+() -]{7,30}$'),
    address VARCHAR(250) NOT NULL CHECK (length(trim(address)) > 0),
    city VARCHAR(80) NOT NULL CHECK (length(trim(city)) > 0),
    country CHAR(2) NOT NULL CHECK (country ~ '^[A-Z]{2}$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID NOT NULL
);

-- Tenant: permite leer e insertar solo el tenant nuevo que se esta aprovisionando en esta transaccion.
CREATE POLICY tenant_self_provisioning_insert ON tenant
    FOR INSERT
    WITH CHECK (id = NULLIF(current_setting('app.provisioning_tenant_id', true), '')::uuid
       AND created_by = NULLIF(current_setting('app.actor_id', true), '')::uuid
       AND updated_by = created_by
       AND status = 'ACTIVE');

CREATE POLICY tenant_self_provisioning_select ON tenant
    FOR SELECT
    USING (id = NULLIF(current_setting('app.provisioning_tenant_id', true), '')::uuid
       AND created_by = NULLIF(current_setting('app.actor_id', true), '')::uuid
       AND created_at = now());

-- Membresia: el actor solo se agrega a si mismo y solo al tenant recien creado por el.
CREATE POLICY membership_self_provisioning_insert ON tenant_membership
    FOR INSERT
    WITH CHECK (tenant_id = NULLIF(current_setting('app.provisioning_tenant_id', true), '')::uuid
       AND actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid
       AND created_by = actor_id
       AND updated_by = actor_id
       AND status = 'ACTIVE'
       AND EXISTS (
           SELECT 1 FROM tenant provisioned
           WHERE provisioned.id = tenant_membership.tenant_id
             AND provisioned.created_by = tenant_membership.actor_id
             AND provisioned.created_at = now()
       ));

CREATE POLICY membership_permission_self_provisioning_insert ON tenant_membership_permission
    FOR INSERT
    WITH CHECK (tenant_id = NULLIF(current_setting('app.provisioning_tenant_id', true), '')::uuid
       AND EXISTS (
           SELECT 1 FROM tenant provisioned
           WHERE provisioned.id = tenant_membership_permission.tenant_id
             AND provisioned.created_by = NULLIF(current_setting('app.actor_id', true), '')::uuid
             AND provisioned.created_at = now()
       ));

ALTER TABLE tenant_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_profile FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_profile_selected_tenant ON tenant_profile
    FOR SELECT
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_profile_actor_discovery ON tenant_profile
    FOR SELECT
    USING (current_setting('app.actor_discovery', true) = 'true'
       AND NULLIF(current_setting('app.requested_tenant_id', true), '') IS NULL
       AND EXISTS (
           SELECT 1 FROM tenant_membership membership
           WHERE membership.tenant_id = tenant_profile.tenant_id
             AND membership.actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid
             AND membership.status = 'ACTIVE'
       ));

CREATE POLICY tenant_profile_self_provisioning_insert ON tenant_profile
    FOR INSERT
    WITH CHECK (tenant_id = NULLIF(current_setting('app.provisioning_tenant_id', true), '')::uuid
       AND created_by = NULLIF(current_setting('app.actor_id', true), '')::uuid
       AND EXISTS (
           SELECT 1 FROM tenant provisioned
           WHERE provisioned.id = tenant_profile.tenant_id
             AND provisioned.created_by = tenant_profile.created_by
             AND provisioned.created_at = now()
       ));

GRANT INSERT ON tenant TO erp_runtime;
GRANT SELECT, INSERT ON tenant_profile TO erp_runtime;
