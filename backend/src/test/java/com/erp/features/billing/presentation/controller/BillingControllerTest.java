package com.erp.features.billing.presentation.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.erp.features.billing.application.dto.CheckoutView;
import com.erp.features.billing.application.dto.OnboardingStatusView;
import com.erp.features.billing.application.dto.PaymentConfigView;
import com.erp.features.billing.application.dto.PlanView;
import com.erp.features.billing.application.dto.RegistrationResult;
import com.erp.features.billing.application.usecase.BillingException;
import com.erp.features.billing.application.usecase.OnboardingService;
import com.erp.features.billing.presentation.request.CompanyRegistrationRequest;
import com.erp.features.billing.presentation.request.StartCheckoutRequest;
import com.erp.features.tenancy.api.CompanyProfile;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;

//SOLID: SRP — ESTA SUITE VERIFICA LOS ENDPOINTS DE FACTURACIÓN Y EL MAPEO SEGURO DE ERRORES HTTP.
class BillingControllerTest {
    private static final UUID CHECKOUT_ID = UUID.fromString("10000000-0000-4000-8000-000000000001");
    private static final UUID TENANT_ID = UUID.fromString("20000000-0000-4000-8000-000000000002");

    @Test
    void delegatesPlansStatusStartCheckoutCaptureAndRegister() {
        OnboardingService onboarding = mock(OnboardingService.class);
        BillingController controller = new BillingController(onboarding);

        PlanView plan = new PlanView(
                "BASICO", "Básico", "desc", new BigDecimal("19.00"), "USD", 1, 1, List.of("crm:read"));
        OnboardingStatusView status = new OnboardingStatusView(
                OnboardingStatusView.SELECT_PLAN, List.of(plan), null,
                new PaymentConfigView("PAYPAL", true, "cid", "sandbox", "USD"));
        CheckoutView checkout = new CheckoutView(
                CHECKOUT_ID, "BASICO", new BigDecimal("19.00"), "USD", "CREATED", "ORDER-1");
        RegistrationResult registration = new RegistrationResult(TENANT_ID, "Mi Empresa");

        when(onboarding.listPlans()).thenReturn(List.of(plan));
        when(onboarding.status()).thenReturn(status);
        when(onboarding.startCheckout("BASICO")).thenReturn(checkout);
        when(onboarding.startCheckout(null)).thenReturn(checkout);
        when(onboarding.capture(CHECKOUT_ID)).thenReturn(checkout);
        when(onboarding.register(eq(CHECKOUT_ID), any(CompanyProfile.class))).thenReturn(registration);

        assertEquals(List.of(plan), controller.plans());
        assertSame(status, controller.status());
        assertSame(checkout, controller.startCheckout(new StartCheckoutRequest("BASICO")));
        assertSame(checkout, controller.startCheckout(null));
        assertSame(checkout, controller.capture(CHECKOUT_ID));

        CompanyRegistrationRequest request = new CompanyRegistrationRequest(
                "Mi Empresa S.A.", "1790012345001", "Ana Pérez", "ana@empresa.ec",
                "0991234567", "Av. Amazonas 123", "Pichincha", "Quito", "EC", true);
        assertSame(registration, controller.register(CHECKOUT_ID, request));

        verify(onboarding).startCheckout("BASICO");
        verify(onboarding).startCheckout(null);
        verify(onboarding).capture(CHECKOUT_ID);
        verify(onboarding).register(eq(CHECKOUT_ID), any(CompanyProfile.class));
    }

    @Test
    void registerRejectsNullAndInvalidCompanyData() {
        OnboardingService onboarding = mock(OnboardingService.class);
        BillingController controller = new BillingController(onboarding);

        BillingException nullError = assertThrows(
                BillingException.class, () -> controller.register(CHECKOUT_ID, null));
        assertEquals("INVALID_COMPANY_DATA", nullError.code());

        CompanyRegistrationRequest noTerms = new CompanyRegistrationRequest(
                "Mi Empresa S.A.", "1790012345001", "Ana", "ana@empresa.ec",
                "0991234567", "Dir", "Pichincha", "Quito", "EC", false);
        BillingException termsError = assertThrows(
                BillingException.class, () -> controller.register(CHECKOUT_ID, noTerms));
        assertEquals("TERMS_NOT_ACCEPTED", termsError.code());

        CompanyRegistrationRequest invalid = new CompanyRegistrationRequest(
                " ", "1790012345001", "Ana", "bad-email", "099", "Dir", "Pichincha", "Quito", "EC", true);
        BillingException invalidError = assertThrows(
                BillingException.class, () -> controller.register(CHECKOUT_ID, invalid));
        assertEquals("INVALID_COMPANY_DATA", invalidError.code());
        assertInstanceOf(IllegalArgumentException.class, invalidError.getCause());
    }

    @Test
    void errorHandlerMapsBillingCodesAndInvalidRequestsToSafeResponses() {
        BillingErrorHandler handler = new BillingErrorHandler();

        assertError(handler, "PLAN_NOT_FOUND", HttpStatus.NOT_FOUND, "El plan seleccionado no existe.");
        assertError(handler, "CHECKOUT_NOT_FOUND", HttpStatus.NOT_FOUND,
                "No se pudo procesar la solicitud de facturación.");
        assertError(handler, "ALREADY_REGISTERED", HttpStatus.CONFLICT,
                "Tu cuenta ya tiene una empresa registrada.");
        assertError(handler, "CHECKOUT_ALREADY_PAID", HttpStatus.CONFLICT,
                "Ya tienes un pago confirmado; completa los datos de tu empresa.");
        assertError(handler, "CHECKOUT_ALREADY_COMPLETED", HttpStatus.CONFLICT,
                "Este pago ya se usó para registrar una empresa.");
        assertError(handler, "CHECKOUT_CANCELLED", HttpStatus.CONFLICT,
                "No se pudo procesar la solicitud de facturación.");
        assertError(handler, "CHECKOUT_NOT_READY", HttpStatus.CONFLICT,
                "No se pudo procesar la solicitud de facturación.");
        assertError(handler, "PAYMENT_REQUIRED", HttpStatus.PAYMENT_REQUIRED,
                "Primero debes completar el pago del plan.");
        assertError(handler, "PAYMENT_NOT_COMPLETED", HttpStatus.PAYMENT_REQUIRED,
                "PayPal no confirmó el pago. Intenta nuevamente.");
        assertError(handler, "PAYMENT_MISMATCH", HttpStatus.PAYMENT_REQUIRED,
                "El pago recibido no coincide con el plan seleccionado.");
        assertError(handler, "PAYMENT_PROVIDER_NOT_CONFIGURED", HttpStatus.SERVICE_UNAVAILABLE,
                "La pasarela de pagos todavía no está configurada.");
        assertError(handler, "PAYMENT_PROVIDER_ERROR", HttpStatus.BAD_GATEWAY,
                "No se pudo comunicar con PayPal. Intenta en unos minutos.");
        assertError(handler, "INVALID_COMPANY_DATA", HttpStatus.BAD_REQUEST,
                "Revisa los datos de la empresa.");
        assertError(handler, "DUPLICATE_TAX_ID", HttpStatus.CONFLICT,
                "Ya existe una empresa registrada con ese RUC.");
        assertError(handler, "DUPLICATE_COMPANY_NAME", HttpStatus.CONFLICT,
                "Ya existe una empresa registrada con ese nombre.");
        assertError(handler, "TERMS_NOT_ACCEPTED", HttpStatus.BAD_REQUEST,
                "Debes leer y aceptar los Términos y Condiciones para crear tu empresa.");
        assertError(handler, "UNKNOWN_CODE", HttpStatus.BAD_REQUEST,
                "No se pudo procesar la solicitud de facturación.");

        ResponseEntity<Map<String, String>> invalid = handler.invalid(
                new HttpMessageNotReadableException("bad body", (org.springframework.http.HttpInputMessage) null));
        assertEquals(HttpStatus.BAD_REQUEST, invalid.getStatusCode());
        assertEquals(Map.of("code", "INVALID_REQUEST", "message", "Revisa los datos enviados."), invalid.getBody());
    }

    private static void assertError(
            BillingErrorHandler handler, String code, HttpStatus expectedStatus, String expectedMessage) {
        ResponseEntity<Map<String, String>> response = handler.billing(new BillingException(code));
        assertEquals(expectedStatus, response.getStatusCode());
        assertEquals(Map.of("code", code, "message", expectedMessage), response.getBody());
    }
}
