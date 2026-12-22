-- SOLID: SRP — AGREGA COLOR DE ACENTO (TEMA) POR ACTOR EN PREFERENCIAS GLOBALES.
ALTER TABLE identity_actor_preference
    ADD COLUMN IF NOT EXISTS accent VARCHAR(24) NOT NULL DEFAULT 'blue';

ALTER TABLE identity_actor_preference
    DROP CONSTRAINT IF EXISTS chk_identity_actor_preference_accent;

ALTER TABLE identity_actor_preference
    ADD CONSTRAINT chk_identity_actor_preference_accent
        CHECK (accent IN ('blue', 'indigo', 'emerald', 'rose', 'amber', 'violet'));
