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
import com.erp.features.identity.application.usecase.ActorPreferenceService.ActorPreferences;
import com.erp.features.tenancy.api.ActorOperation;
import com.erp.features.tenancy.api.ActorTransactions;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

//SOLID: SRP — VERIFICA LECTURA, PERSISTENCIA Y VALIDACIÓN DEL TEMA Y ACENTO POR ACTOR.
class IdentityPreferencesControllerTest {
    private static final ActorId ACTOR = new ActorId(UUID.fromString("80000000-0000-4000-8000-000000000008"));

    @Test
    @SuppressWarnings("unchecked")
    void serviceReadsDefaultOrStoredPreferencesAndPersistsValidUpdates() {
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
                .thenReturn(List.of(new ActorPreferences("dark", "violet")));

        ActorPreferences defaults = service.getPreferences();
        assertEquals("light", defaults.theme());
        assertEquals("blue", defaults.accent());

        ActorPreferences stored = service.getPreferences();
        assertEquals("dark", stored.theme());
        assertEquals("violet", stored.accent());

        ActorPreferences updated = service.updatePreferences(" DARK ", " EMERALD ");
        assertEquals("dark", updated.theme());
        assertEquals("emerald", updated.accent());
        verify(jdbc).update(contains("INSERT INTO identity_actor_preference"), eq(ACTOR.value()), eq("dark"), eq("emerald"));

        ActorPreferences defaultAccent = service.updatePreferences("light", null);
        assertEquals("blue", defaultAccent.accent());

        assertThrows(IllegalArgumentException.class, () -> service.updatePreferences("invalid", "blue"));
        assertThrows(IllegalArgumentException.class, () -> service.updatePreferences("dark", "neon"));
    }

    @Test
    void controllerReturnsSavedPreferencesAndRejectsInvalidValues() {
        ActorPreferenceService service = mock(ActorPreferenceService.class);
        IdentityPreferencesController controller = new IdentityPreferencesController(service);

        when(service.getPreferences()).thenReturn(new ActorPreferences("light", "blue"));
        assertEquals("light", controller.get().theme());
        assertEquals("blue", controller.get().accent());

        when(service.updatePreferences("dark", "rose")).thenReturn(new ActorPreferences("dark", "rose"));
        ResponseEntity<?> ok = controller.update(new IdentityPreferencesController.ThemeView("dark", "rose"));
        assertEquals(HttpStatus.OK, ok.getStatusCode());

        when(service.updatePreferences(null, null)).thenThrow(new IllegalArgumentException("invalid"));
        ResponseEntity<?> bad = controller.update(null);
        assertEquals(HttpStatus.BAD_REQUEST, bad.getStatusCode());
    }
}
