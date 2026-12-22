-- Permite al actor autenticado descubrir sus propias membresias activas (GET /api/v1/identity/me)
-- solo dentro de una transaccion marcada con app.actor_discovery = 'true' y sin app.requested_tenant_id.
-- Falla cerrada si falta app.actor_id o si app.requested_tenant_id esta presente.

CREATE POLICY membership_actor_discovery ON tenant_membership
    FOR SELECT
    USING (current_setting('app.actor_discovery', true) = 'true'
       AND NULLIF(current_setting('app.requested_tenant_id', true), '') IS NULL
       AND actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid
       AND status = 'ACTIVE');

CREATE POLICY membership_permission_actor_discovery ON tenant_membership_permission
    FOR SELECT
    USING (current_setting('app.actor_discovery', true) = 'true'
       AND NULLIF(current_setting('app.requested_tenant_id', true), '') IS NULL
       AND EXISTS (
           SELECT 1
           FROM tenant_membership membership
           WHERE membership.id = tenant_membership_permission.membership_id
             AND membership.tenant_id = tenant_membership_permission.tenant_id
             AND membership.actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid
             AND membership.status = 'ACTIVE'
       ));

CREATE POLICY tenant_actor_discovery ON tenant
    FOR SELECT
    USING (current_setting('app.actor_discovery', true) = 'true'
       AND NULLIF(current_setting('app.requested_tenant_id', true), '') IS NULL
       AND EXISTS (
           SELECT 1
           FROM tenant_membership membership
           WHERE membership.tenant_id = tenant.id
             AND membership.actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid
             AND membership.status = 'ACTIVE'
       ));
