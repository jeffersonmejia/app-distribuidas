-- SOLID: SRP — AMPLÍA LA PALETA DE ACENTOS APPLE (10 COLORES) EN PREFERENCIAS DEL ACTOR.
ALTER TABLE identity_actor_preference
    DROP CONSTRAINT IF EXISTS chk_identity_actor_preference_accent;

ALTER TABLE identity_actor_preference
    ADD CONSTRAINT chk_identity_actor_preference_accent
        CHECK (accent IN ('blue', 'indigo', 'violet', 'pink', 'rose', 'orange', 'amber', 'emerald', 'teal', 'graphite'));
