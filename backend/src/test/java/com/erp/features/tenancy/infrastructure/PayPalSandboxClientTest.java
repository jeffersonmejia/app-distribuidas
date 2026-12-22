package com.erp.features.tenancy.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

//SOLID: SRP — ESTA SUITE VERIFICA EL CLIENTE HTTP DE PAYPAL SANDBOX SIN DEPENDENCIAS EXTERNAS.
class PayPalSandboxClientTest {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Test
    void handlesBlankCredentialsWithLocalFallback() {
        PayPalSandboxClient client = new PayPalSandboxClient("", "", null, null, null, MAPPER);

        assertEquals("sb-ge3h252241612@business.example.com", client.defaultPayerEmail());
        assertEquals(new BigDecimal("5000.00"), client.initialBalance());
        assertEquals(Optional.empty(), client.fetchRealUsdBalance());
        assertTrue(client.createSandboxOrder("Plan PYME", new BigDecimal("44.85")).startsWith("SB-LOCAL-"));
    }

    @Test
    void fetchesBalancesAndCreatesOrdersAgainstSandboxApi() throws Exception {
        AtomicInteger tokenStatus = new AtomicInteger(200);
        AtomicReference<String> tokenBody = new AtomicReference<>("{\"access_token\":\"tok-1\"}");
        AtomicInteger balanceStatus = new AtomicInteger(200);
        AtomicReference<String> balanceBody = new AtomicReference<>(
                "{\"balances\":[{\"available_balance\":{\"value\":\"4123.45\"}}]}");
        AtomicInteger orderStatus = new AtomicInteger(201);
        AtomicReference<String> orderBody = new AtomicReference<>("{\"id\":\"ORDER-999\"}");

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/oauth2/token", ex -> reply(ex, tokenStatus.get(), tokenBody.get()));
        server.createContext("/v1/reporting/balances", ex -> reply(ex, balanceStatus.get(), balanceBody.get()));
        server.createContext("/v2/checkout/orders", ex -> reply(ex, orderStatus.get(), orderBody.get()));
        server.start();
        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/";
            PayPalSandboxClient client = new PayPalSandboxClient(
                    "cid", "csec", baseUrl, "payer@example.com", new BigDecimal("2500"), MAPPER);

            assertEquals(Optional.of(new BigDecimal("4123.45")), client.fetchRealUsdBalance());

            balanceBody.set("{\"balances\":[{\"total_balance\":{\"value\":\"3000.00\"}}]}");
            assertEquals(Optional.of(new BigDecimal("3000.00")), client.fetchRealUsdBalance());

            balanceBody.set("{\"balances\":[]}");
            assertEquals(Optional.empty(), client.fetchRealUsdBalance());

            balanceStatus.set(500);
            assertEquals(Optional.empty(), client.fetchRealUsdBalance());

            assertEquals("ORDER-999", client.createSandboxOrder("PYME", new BigDecimal("44.85")));

            orderBody.set("{}");
            assertThrows(IllegalStateException.class,
                    () -> client.createSandboxOrder("PYME", new BigDecimal("44.85")));

            orderStatus.set(422);
            assertThrows(IllegalStateException.class,
                    () -> client.createSandboxOrder("PYME", new BigDecimal("44.85")));

            tokenBody.set("{}");
            assertThrows(IllegalStateException.class,
                    () -> client.createSandboxOrder("PYME", new BigDecimal("44.85")));

            tokenStatus.set(401);
            assertThrows(IllegalStateException.class,
                    () -> client.createSandboxOrder("PYME", new BigDecimal("44.85")));
        } finally {
            server.stop(0);
        }
    }

    private static void reply(com.sun.net.httpserver.HttpExchange exchange, int status, String body)
            throws java.io.IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
