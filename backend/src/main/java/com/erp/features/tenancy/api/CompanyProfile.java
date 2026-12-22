package com.erp.features.tenancy.api;

import java.util.Locale;
import java.util.regex.Pattern;

//SOLID: SRP — ESTE CONTRATO TRANSPORTA Y VALIDA LOS DATOS DE LA EMPRESA QUE SE REGISTRA.
public record CompanyProfile(
        String companyName,
        String taxId,
        String contactName,
        String contactEmail,
        String contactPhone,
        String address,
        String province,
        String city,
        String country,
        boolean acceptedTerms) {
    private static final Pattern TAX_ID = Pattern.compile("^[0-9]{13}$");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE = Pattern.compile("^[0-9]{7,10}$");
    private static final Pattern COUNTRY = Pattern.compile("^[A-Z]{2}$");

    public CompanyProfile {
        companyName = required(companyName, 160);
        taxId = required(taxId, 13);
        contactName = required(contactName, 120);
        contactEmail = required(contactEmail, 254).toLowerCase(Locale.ROOT);
        contactPhone = required(contactPhone, 10);
        address = required(address, 250);
        province = required(province, 80);
        city = required(city, 80);
        country = required(country, 2).toUpperCase(Locale.ROOT);
        if (!acceptedTerms || !TAX_ID.matcher(taxId).matches() || !EMAIL.matcher(contactEmail).matches()
                || !PHONE.matcher(contactPhone).matches() || !COUNTRY.matcher(country).matches()) {
            throw new IllegalArgumentException("invalid company profile");
        }
    }

    private static String required(String value, int maxLength) {
        if (value == null || value.isBlank() || value.strip().length() > maxLength) {
            throw new IllegalArgumentException("invalid company profile");
        }
        return value.strip();
    }
}
