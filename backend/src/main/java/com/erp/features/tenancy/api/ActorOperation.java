package com.erp.features.tenancy.api;

import com.erp.features.identity.api.ActorId;

//SOLID: ISP — ESTE CONTRATO REPRESENTA TRABAJO DEL ACTOR AUTENTICADO QUE TODAVÍA NO TIENE TENANT SELECCIONADO.
@FunctionalInterface
public interface ActorOperation<T> {
    T apply(ActorId actorId);
}
