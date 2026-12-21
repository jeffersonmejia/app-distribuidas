package com.erp.features.billing.application.usecase;

//SOLID: SRP — ESTA EXCEPCIÓN TRANSPORTA UN CÓDIGO DE ERROR SEGURO DEL MÓDULO DE FACTURACIÓN.
public class BillingException extends RuntimeException {
    private final String code;

    public BillingException(String code) {
        super(code);
        this.code = code;
    }

    public BillingException(String code, Throwable cause) {
        super(code, cause);
        this.code = code;
    }

    public String code() {
        return code;
    }
}
