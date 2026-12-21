package com.erp.features.billing.application.port.out;

import java.util.List;
import java.util.Optional;

import com.erp.features.billing.domain.model.Plan;

//SOLID: ISP — ESTE PUERTO CONSULTA EL CATÁLOGO GLOBAL DE PLANES.
public interface PlanStore {
    List<Plan> listActive();

    Optional<Plan> findActive(String code);

    Optional<Plan> find(String code);
}
