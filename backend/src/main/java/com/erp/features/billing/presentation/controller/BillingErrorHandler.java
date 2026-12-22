package com.erp.features.billing.presentation.controller;

import java.util.Map;

import com.erp.features.billing.application.usecase.BillingException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

//SOLID: SRP — ESTE ADAPTADOR CONVIERTE ERRORES DE FACTURACIÓN EN RESPUESTAS SEGURAS, SIN DETALLES DE LA PASARELA.
@RestControllerAdvice(assignableTypes = BillingController.class)
public class BillingErrorHandler {
    @ExceptionHandler(BillingException.class)
    ResponseEntity<Map<String, String>> billing(BillingException error) {
        HttpStatus status = switch (error.code()) {
            case "PLAN_NOT_FOUND", "CHECKOUT_NOT_FOUND" -> HttpStatus.NOT_FOUND;
            case "ALREADY_REGISTERED", "CHECKOUT_ALREADY_PAID", "CHECKOUT_ALREADY_COMPLETED", "CHECKOUT_CANCELLED",
                    "CHECKOUT_NOT_READY", "DUPLICATE_TAX_ID", "DUPLICATE_COMPANY_NAME" -> HttpStatus.CONFLICT;
            case "PAYMENT_REQUIRED", "PAYMENT_NOT_COMPLETED", "PAYMENT_MISMATCH" -> HttpStatus.PAYMENT_REQUIRED;
            case "PAYMENT_PROVIDER_NOT_CONFIGURED" -> HttpStatus.SERVICE_UNAVAILABLE;
            case "PAYMENT_PROVIDER_ERROR" -> HttpStatus.BAD_GATEWAY;
            default -> HttpStatus.BAD_REQUEST;
        };
        return ResponseEntity.status(status).body(Map.of("code", error.code(), "message", message(error.code())));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<Map<String, String>> invalid(Exception error) {
        return ResponseEntity.badRequest().body(Map.of("code", "INVALID_REQUEST", "message", "Revisa los datos enviados."));
    }

    private static String message(String code) {
        return switch (code) {
            case "PLAN_NOT_FOUND" -> "El plan seleccionado no existe.";
            case "ALREADY_REGISTERED" -> "Tu cuenta ya tiene una empresa registrada.";
            case "CHECKOUT_ALREADY_PAID" -> "Ya tienes un pago confirmado; completa los datos de tu empresa.";
            case "CHECKOUT_ALREADY_COMPLETED" -> "Este pago ya se usó para registrar una empresa.";
            case "PAYMENT_REQUIRED" -> "Primero debes completar el pago del plan.";
            case "PAYMENT_NOT_COMPLETED" -> "PayPal no confirmó el pago. Intenta nuevamente.";
            case "PAYMENT_MISMATCH" -> "El pago recibido no coincide con el plan seleccionado.";
            case "PAYMENT_PROVIDER_NOT_CONFIGURED" -> "La pasarela de pagos todavía no está configurada.";
            case "PAYMENT_PROVIDER_ERROR" -> "No se pudo comunicar con PayPal. Intenta en unos minutos.";
            case "INVALID_COMPANY_DATA" -> "Revisa los datos de la empresa.";
            case "DUPLICATE_TAX_ID" -> "Ya existe una empresa registrada con ese RUC.";
            case "DUPLICATE_COMPANY_NAME" -> "Ya existe una empresa registrada con ese nombre.";
            case "TERMS_NOT_ACCEPTED" -> "Debes leer y aceptar los Términos y Condiciones para crear tu empresa.";
            default -> "No se pudo procesar la solicitud de facturación.";
        };
    }
}
