package com.erp.features.tenancy.api;

//SOLID: SRP — ESTA EXCEPCIÓN IDENTIFICA UNA COLISIÓN DE UNICIDAD AL REGISTRAR UNA EMPRESA.
public class DuplicateCompanyException extends RuntimeException {
    private final String field;

    public DuplicateCompanyException(String field, Throwable cause) {
        super("duplicate company " + field, cause);
        this.field = field;
    }

    public String field() {
        return field;
    }
}
