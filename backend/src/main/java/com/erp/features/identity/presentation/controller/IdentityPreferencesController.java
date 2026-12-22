package com.erp.features.identity.presentation.controller;

import java.util.Map;

import com.erp.features.identity.application.usecase.ActorPreferenceService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

//SOLID: SRP — EXPONE LECTURA Y ACTUALIZACIÓN DE PREFERENCIAS GLOBALES DEL ACTOR (TEMA).
@RestController
@RequestMapping("/api/v1/identity/preferences")
public class IdentityPreferencesController {
    private final ActorPreferenceService preferences;

    public IdentityPreferencesController(ActorPreferenceService preferences) {
        this.preferences = preferences;
    }

    @GetMapping
    public ThemeView get() {
        return new ThemeView(preferences.getTheme());
    }

    @PutMapping
    public ResponseEntity<?> update(@RequestBody(required = false) ThemeView request) {
        try {
            String saved = preferences.updateTheme(request == null ? null : request.theme());
            return ResponseEntity.ok(new ThemeView(saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of(
                    "code", "INVALID_THEME",
                    "message", "El tema debe ser 'light' o 'dark'."));
        }
    }

    public record ThemeView(String theme) { }
}
