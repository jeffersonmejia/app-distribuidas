package com.erp.features.identity.presentation.controller;

import java.util.Map;

import com.erp.features.identity.application.usecase.ActorPreferenceService;
import com.erp.features.identity.application.usecase.ActorPreferenceService.ActorPreferences;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

//SOLID: SRP — EXPONE LECTURA Y ACTUALIZACIÓN DE PREFERENCIAS GLOBALES DEL ACTOR (TEMA Y ACENTO).
@RestController
@RequestMapping("/api/v1/identity/preferences")
public class IdentityPreferencesController {
    private final ActorPreferenceService preferences;

    public IdentityPreferencesController(ActorPreferenceService preferences) {
        this.preferences = preferences;
    }

    @GetMapping
    public ThemeView get() {
        ActorPreferences current = preferences.getPreferences();
        return new ThemeView(current.theme(), current.accent());
    }

    @PutMapping
    public ResponseEntity<?> update(@RequestBody(required = false) ThemeView request) {
        try {
            ActorPreferences saved = preferences.updatePreferences(
                    request == null ? null : request.theme(),
                    request == null ? null : request.accent());
            return ResponseEntity.ok(new ThemeView(saved.theme(), saved.accent()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "code", "INVALID_PREFERENCE",
                    "message", "El tema debe ser 'light' o 'dark' y el color de acento válido."));
        }
    }

    public record ThemeView(String theme, String accent) { }
}
