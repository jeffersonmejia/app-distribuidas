package com.erp.features.identity.presentation.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.erp.features.identity.application.usecase.PasswordRecoveryService;
import com.erp.features.identity.presentation.request.PasswordRecoveryRequest;

import jakarta.validation.Valid;

//SOLID: SRP — EXPONE EL ENDPOINT PÚBLICO PARA SOLICITAR RECUPERACIÓN DE CONTRASEÑA POR CORREO.
@RestController
@RequestMapping("/api/v1/identity")
public class PasswordRecoveryController {
    private static final String GENERIC_SUCCESS_MESSAGE =
            "Si el correo pertenece a una cuenta activa, hemos enviado las instrucciones de recuperación a tu bandeja de entrada.";

    private final PasswordRecoveryService passwordRecoveryService;

    public PasswordRecoveryController(PasswordRecoveryService passwordRecoveryService) {
        this.passwordRecoveryService = passwordRecoveryService;
    }

    @PostMapping("/password-recovery")
    public ResponseEntity<Map<String, String>> requestRecovery(@Valid @RequestBody PasswordRecoveryRequest request) {
        try {
            passwordRecoveryService.sendRecoveryEmail(request.email());
            return ResponseEntity.ok(Map.of("message", GENERIC_SUCCESS_MESSAGE));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", ex.getMessage()));
        }
    }
}
