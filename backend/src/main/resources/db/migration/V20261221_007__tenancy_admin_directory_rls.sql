-- SOLID: SRP — POLÍTICAS RLS FAIL-CLOSED PARA QUE EL ADMIN GLOBAL GESTIONE USUARIOS Y PERMISOS.
CREATE POLICY tenant_global_admin_select ON tenant
    FOR SELECT
    USING (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

CREATE POLICY tenant_profile_global_admin_select ON tenant_profile
    FOR SELECT
    USING (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

CREATE POLICY membership_global_admin_manage ON tenant_membership
    FOR ALL
    USING (current_setting('app.permission', true) = 'tenancy:onboarding:manage')
    WITH CHECK (current_setting('app.permission', true) = 'tenancy:onboarding:manage');

CREATE POLICY membership_permission_global_admin_manage ON tenant_membership_permission
    FOR ALL
    USING (current_setting('app.permission', true) = 'tenancy:onboarding:manage')
    WITH CHECK (current_setting('app.permission', true) = 'tenancy:onboarding:manage');
