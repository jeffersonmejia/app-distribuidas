-- Agrega provincia, auditoria de aceptacion de terminos y unicidad global de RUC y nombre de empresa.
ALTER TABLE tenant_profile
    ADD COLUMN province VARCHAR(80) NOT NULL DEFAULT 'Pichincha' CHECK (length(trim(province)) > 0),
    ADD COLUMN accepted_terms_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX uq_tenant_profile_tax_id ON tenant_profile (tax_id);
CREATE UNIQUE INDEX uq_tenant_profile_company_name ON tenant_profile (lower(trim(company_name)));
