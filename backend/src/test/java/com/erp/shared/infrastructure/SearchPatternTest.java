package com.erp.shared.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;

//SOLID: SRP - ESTA PRUEBA VERIFICA LA NORMALIZACIÓN DE PATRONES DE BÚSQUEDA.
class SearchPatternTest {
    @Test
    void returnsWildcardWhenSearchIsMissingOrBlank() {
        assertEquals("%", SearchPattern.like(null));
        assertEquals("%", SearchPattern.like(""));
        assertEquals("%", SearchPattern.like("   "));
    }

    @Test
    void trimsLowercasesAndEscapesLikeMetacharacters() {
        assertEquals("%ab\\%c\\_d\\\\e%", SearchPattern.like("  Ab%C_D\\E  "));
    }
}