package com.erp.shared.infrastructure;

import java.util.Locale;

//SOLID: SRP - ESTA UTILIDAD NORMALIZA TEXTO DE BÚSQUEDA PARA CONSULTAS LIKE SEGURAS.
public final class SearchPattern {
    private SearchPattern() {}

    //SOLID: SRP - CONVIERTE UNA BÚSQUEDA OPCIONAL EN UN PATRÓN LIKE SIEMPRE NO NULO.
    public static String like(String value) {
        if (value == null || value.isBlank()) {
            return "%";
        }
        String trimmed = value.trim().toLowerCase(Locale.ROOT);
        StringBuilder escaped = new StringBuilder(trimmed.length() + 2);
        escaped.append('%');
        for (int i = 0; i < trimmed.length(); i++) {
            char c = trimmed.charAt(i);
            if (c == '\\' || c == '%' || c == '_') {
                escaped.append('\\');
            }
            escaped.append(c);
        }
        escaped.append('%');
        return escaped.toString();
    }
}
