package com.erp.features.identity.presentation.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import java.util.Map;

import com.erp.features.identity.application.usecase.PasswordRecoveryService;
import com.erp.features.identity.presentation.request.PasswordRecoveryRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

//SOLID: SRP — ESTA SUITE VERIFICA LAS RESPUESTAS DEL CONTROLADOR DE RECUPERACIÓN DE CONTRASEÑA.
class PasswordRecoveryControllerTest {
    @Test
    void returnsOkOnSuccessAndServiceUnavailableWhenSmtpFails() {
        PasswordRecoveryService service = mock(PasswordRecoveryService.class);
        PasswordRecoveryController controller = new PasswordRecoveryController(service);

        ResponseEntity<Map<String, String>> ok = controller.requestRecovery(new PasswordRecoveryRequest("ana@empresa.ec"));
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        verify(service).sendRecoveryEmail("ana@empresa.ec");

        doThrow(new IllegalStateException("SMTP no configurado")).when(service).sendRecoveryEmail("fail@empresa.ec");
        ResponseEntity<Map<String, String>> unavailable = controller.requestRecovery(
                new PasswordRecoveryRequest("fail@empresa.ec"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, unavailable.getStatusCode());
        assertEquals("SMTP no configurado", unavailable.getBody().get("message"));
    }
}
