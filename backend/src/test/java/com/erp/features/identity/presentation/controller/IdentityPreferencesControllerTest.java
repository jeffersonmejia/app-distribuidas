package com.erp.features.identity.presentation.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.application.usecase.ActorPreferenceService;
import com.erp.features.tenancy.api.ActorOperation;
import com.erp.features.tenancy.api.ActorTransactions;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

//SOLID: SRP — VERIFICA LECTURA, PERSISTENCIA Y VALIDACIÓN DEL TEMA GLOBAL POR ACTOR.
class IdentityPreferencesControllerTest {
    private static final ActorId ACTOR = new ActorId(UUID.fromString("80000000-0000-4000-8000-000000000008"));

    @Test
    @SuppressWarnings("unchecked")
    void serviceReadsDefaultOrStoredThemeAndPersistsValidUpdates() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        ActorTransactions tx = new ActorTransactions() {
            @Override
            public <T> T execute(ActorOperation<T> operation) {
                return operation.apply(ACTOR);
            }
        };
        ActorPreferenceService service = new ActorPreferenceService(tx, jdbc);

        when(jdbc.query(anyString(), any(RowMapper.class), eq(ACTOR.value())))
                .thenReturn(List.of())
                .thenReturn(List.of("dark"));

        assertEquals("light", service.getTheme());
        assertEquals("dark", service.getTheme());

        assertEquals("dark", service.updateTheme(" DARK "));
        verify(jdbc).update(contains("INSERT INTO identity_actor_preference"), eq(ACTOR.value()), eq("dark"));

        assertThrows(IllegalArgumentException.class, () -> service.updateTheme("blue"));
        assertThrows(IllegalArgumentException.class, () -> service.updateTheme(null));
    }

    @Test
    void controllerReturnsSavedThemeAndRejectsInvalidValues() {
        ActorPreferenceService service = mock(ActorPreferenceService.class);
        IdentityPreferencesController controller = new IdentityPreferencesController(service);

        when(service.getTheme()).thenReturn("light");
        assertEquals("light", controller.get().theme());

        when(service.updateTheme("dark")).thenReturn("dark");
        ResponseEntity<?> ok = controller.update(new IdentityPreferencesController.ThemeView("dark"));
        assertEquals(HttpStatus.OK, ok.getStatusCode());

        when(service.updateTheme(null)).thenThrow(new IllegalArgumentException("invalid"));
        ResponseEntity<?> bad = controller.update(null);
        assertEquals(HttpStatus.BAD_REQUEST, bad.getStatusCode());
    }
}
