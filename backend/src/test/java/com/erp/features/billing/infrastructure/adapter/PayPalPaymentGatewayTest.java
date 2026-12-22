package com.erp.features.billing.infrastructure.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import com.erp.features.billing.application.port.out.PaymentGateway;
import com.erp.features.billing.application.usecase.BillingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

//SOLID: SRP — ESTA SUITE VERIFICA EL ADAPTADOR DE PAYPAL CONTRA UN SERVIDOR HTTP LOCAL, SIN RED EXTERNA.
class PayPalPaymentGatewayTest {
    private HttpServer server;
    private final AtomicReference<String> createdOrderBody = new AtomicReference<>();
    private String baseUrl;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/oauth2/token", exchange ->
                respond(exchange, 200, "{\"access_token\":\"token-1\",\"expires_in\":3600}"));
        server.createContext("/v2/checkout/orders", exchange -> {
            String path = exchange.getRequestURI().getPath();
            if (!"Bearer token-1".equals(exchange.getRequestHeaders().getFirst("Authorization"))) {
                respond(exchange, 401, "{}");
            } else if (path.equals("/v2/checkout/orders")) {
                createdOrderBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                respond(exchange, 201, "{\"id\":\"5O190127TN364715T\",\"status\":\"PAYER_ACTION_REQUIRED\"}");
            } else if (path.endsWith("/capture")) {
                respond(exchange, 201, """
                        {"id":"5O190127TN364715T","status":"COMPLETED","purchase_units":[{"reference_id":"REF",
                        "payments":{"captures":[{"id":"3C679366HH908993F","status":"COMPLETED",
                        "amount":{"currency_code":"USD","value":"39.00"}}]}}]}
                        """);
            } else {
                respond(exchange, 404, "{}");
            }
        });
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    @Test
    void createsOrdersWithServerSidePriceAndCapturesThem() {
        PayPalPaymentGateway gateway = gateway("client", "secret");
        UUID checkout = UUID.randomUUID();

        PaymentGateway.GatewayOrder order = gateway.createOrder(checkout, new BigDecimal("39.00"), "USD", "Plan");
        PaymentGateway.GatewayCapture capture = gateway.capture(order.orderId());

        assertEquals("5O190127TN364715T", order.orderId());
        assertTrue(createdOrderBody.get().contains("\"value\":\"39.00\""));
        assertTrue(createdOrderBody.get().contains(checkout.toString()));
        assertTrue(capture.completed());
        assertEquals("3C679366HH908993F", capture.captureId());
        assertEquals(new BigDecimal("39.00"), capture.amount());
        assertEquals("USD", capture.currency());
        assertEquals("REF", capture.reference());
    }

    @Test
    void withoutCredentialsTheGatewayIsNotConfigured() {
        PayPalPaymentGateway gateway = gateway("", "");

        assertFalse(gateway.isConfigured());
        assertEquals("PAYMENT_PROVIDER_NOT_CONFIGURED", assertThrows(BillingException.class,
                () -> gateway.createOrder(UUID.randomUUID(), BigDecimal.TEN, "USD", "Plan")).code());
    }

    @Test
    void rejectsMalformedOrderIds() {
        assertEquals("CHECKOUT_NOT_READY", assertThrows(BillingException.class,
                () -> gateway("client", "secret").capture("../../v1/other")).code());
    }

    private PayPalPaymentGateway gateway(String clientId, String secret) {
        return new PayPalPaymentGateway(clientId, secret, "sandbox", baseUrl, "Nexo ERP", new ObjectMapper());
    }

    private static void respond(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }
}
