-- Idempotent seeder for global administrator membership (jefferson@admin.com in local Keycloak realm).
-- No passwords or secrets are stored in SQL or application code (SonarQube S2068 compliant).
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM tenant WHERE id = '00000000-0000-4000-8000-000000000010') THEN
        INSERT INTO tenant_membership (id, tenant_id, actor_id, status, created_by, updated_by)
        VALUES (
            '00000000-0000-4000-8000-000000000099',
            '00000000-0000-4000-8000-000000000010',
            '00000000-0000-4000-8000-000000000099',
            'ACTIVE',
            '00000000-0000-4000-8000-000000000099',
            '00000000-0000-4000-8000-000000000099'
        )
        ON CONFLICT (tenant_id, actor_id) DO UPDATE SET status = 'ACTIVE';

        INSERT INTO tenant_membership_permission (tenant_id, membership_id, permission_code)
        SELECT m.tenant_id, m.id, p.permission_code
        FROM tenant_membership m
        CROSS JOIN (
            SELECT DISTINCT permission_code FROM tenant_membership_permission
            UNION
            SELECT 'tenancy:onboarding:manage'
        ) p
        WHERE m.actor_id = '00000000-0000-4000-8000-000000000099'
          AND m.tenant_id = '00000000-0000-4000-8000-000000000010'
        ON CONFLICT DO NOTHING;
    END IF;
END $$;
