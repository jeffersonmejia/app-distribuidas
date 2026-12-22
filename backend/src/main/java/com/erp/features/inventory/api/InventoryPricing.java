package com.erp.features.inventory.api;

import java.math.BigDecimal;
import java.util.UUID;

import com.erp.features.tenancy.api.TenantId;

//SOLID: ISP — ESTE CONTRATO EXPONE SOLO LA CONSULTA AUTORIZADA DEL PRECIO DE VENTA EN CATÁLOGO.
public interface InventoryPricing {
    BigDecimal sellingPriceJoined(TenantId tenant, UUID productId);
}
