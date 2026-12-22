package com.erp.features.tenancy.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Set;

//SOLID: SRP — DEFINE LOS TRES PLANES COMPETITIVOS PARA SANTO DOMINGO DE LOS COLORADOS CON IVA 15%.
public enum OnboardingPlan {
    EMPRENDEDOR(
            "Plan Emprendedor",
            "Ideal para comercios y negocios locales en Santo Domingo de los Colorados (hasta 3 usuarios).",
            new BigDecimal("19.00"),
            List.of("Hasta 3 usuarios", "CRM de clientes", "Inventario y control de stock", "POS con IVA 15%"),
            Set.of(
                    "crm:customers:read", "crm:customers:create", "crm:customers:update",
                    "inventory:catalog:read", "inventory:catalog:manage",
                    "inventory:stock:read", "inventory:stock:receive", "inventory:stock:issue",
                    "pos:sale:read", "accounting:entry:read", "accounting:entry:create"
            )),
    PYME(
            "Plan PYME Crecimiento",
            "El preferido por empresas en crecimiento de Santo Domingo (hasta 10 usuarios, ERP completo).",
            new BigDecimal("39.00"),
            List.of("Hasta 10 usuarios", "CRM + Inventario + POS + Contabilidad", "Gestión de Proyectos y Tareas", "Aislamiento multitenant RLS"),
            Set.of(
                    "crm:customers:read", "crm:customers:create", "crm:customers:update", "crm:customers:archive",
                    "inventory:catalog:read", "inventory:catalog:manage",
                    "inventory:stock:read", "inventory:stock:receive", "inventory:stock:issue",
                    "inventory:stock:reserve", "inventory:stock:confirm", "inventory:stock:release",
                    "pos:sale:read", "accounting:entry:read", "accounting:entry:create", "accounting:entry:reverse",
                    "projects:projects:read", "projects:projects:create", "projects:projects:update", "projects:projects:delete",
                    "projects:tasks:read", "projects:tasks:create", "projects:tasks:update", "projects:tasks:delete"
            )),
    EMPRESARIAL(
            "Plan Empresarial Santo Domingo",
            "Operación multi-sucursal sin límites de usuarios con Marketing SMTP y soporte prioritario.",
            new BigDecimal("79.00"),
            List.of("Usuarios ilimitados", "ERP + CRM + Contabilidad + Proyectos", "Campañas de Marketing SMTP", "Soporte prioritario y auditoría"),
            Set.of(
                    "crm:customers:read", "crm:customers:create", "crm:customers:update", "crm:customers:archive",
                    "inventory:catalog:read", "inventory:catalog:manage",
                    "inventory:stock:read", "inventory:stock:receive", "inventory:stock:issue",
                    "inventory:stock:reserve", "inventory:stock:confirm", "inventory:stock:release",
                    "pos:sale:read", "accounting:entry:read", "accounting:entry:create", "accounting:entry:reverse",
                    "projects:projects:read", "projects:projects:create", "projects:projects:update", "projects:projects:delete", "projects:projects:purge",
                    "projects:tasks:read", "projects:tasks:create", "projects:tasks:update", "projects:tasks:delete", "projects:tasks:purge",
                    "marketing:campaigns:read", "marketing:campaigns:manage", "marketing:campaigns:send",
                    "marketing:templates:read", "marketing:templates:manage", "marketing:consents:manage"
            ));

    private static final BigDecimal VAT_RATE = new BigDecimal("0.15");

    private final String displayName;
    private final String description;
    private final BigDecimal monthlySubtotal;
    private final List<String> features;
    private final Set<String> permissions;

    OnboardingPlan(String displayName, String description, BigDecimal monthlySubtotal,
                   List<String> features, Set<String> permissions) {
        this.displayName = displayName;
        this.description = description;
        this.monthlySubtotal = monthlySubtotal;
        this.features = features;
        this.permissions = permissions;
    }

    public String displayName() { return displayName; }
    public String description() { return description; }
    public BigDecimal monthlySubtotal() { return monthlySubtotal; }
    public BigDecimal taxAmount() { return monthlySubtotal.multiply(VAT_RATE).setScale(2, RoundingMode.HALF_UP); }
    public BigDecimal totalAmount() { return monthlySubtotal.add(taxAmount()).setScale(2, RoundingMode.HALF_UP); }
    public List<String> features() { return features; }
    public Set<String> permissions() { return permissions; }
}
