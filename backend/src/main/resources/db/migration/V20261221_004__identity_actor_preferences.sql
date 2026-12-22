-- Preferencias globales por actor (tema claro/oscuro) con RLS fail-closed por app.actor_id.
CREATE TABLE identity_actor_preference (
    actor_id UUID PRIMARY KEY,
    theme VARCHAR(16) NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE identity_actor_preference ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_actor_preference FORCE ROW LEVEL SECURITY;

CREATE POLICY identity_actor_preference_owner ON identity_actor_preference
    USING (actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid)
    WITH CHECK (actor_id = NULLIF(current_setting('app.actor_id', true), '')::uuid);

GRANT SELECT, INSERT, UPDATE ON identity_actor_preference TO erp_runtime;
