package com.erp.features.tenancy.api;

//SOLID: ISP — ESTE CONTRATO ABRE UNA TRANSACCIÓN CON LA IDENTIDAD DEL ACTOR FIJADA PARA RLS, SIN TENANT.
public interface ActorTransactions {
    <T> T execute(ActorOperation<T> operation);
}
