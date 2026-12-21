package com.erp.features.billing.application.dto;

import java.math.BigDecimal;
import java.util.List;

//SOLID: SRP — ESTE DTO EXPONE UN PLAN AL FRONTEND (MÓDULOS INCLUIDOS, PRECIO Y LÍMITES).
public record PlanView(
        String code,
        String name,
        String description,
        BigDecimal priceUsd,
        String currency,
        int billingPeriodMonths,
        int maxUsers,
        List<String> modules) { }
