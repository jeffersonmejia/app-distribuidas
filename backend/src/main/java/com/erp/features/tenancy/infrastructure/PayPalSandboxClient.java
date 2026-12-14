package com.erp.features.tenancy.infrastructure;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

//SOLID: SRP — INTEGRACIÓN CON PAYPAL SANDBOX REST API v2 PARA CREAR ÓRDENES DE PAGO.
@Component
public class PayPalSandboxClient {
    private final String clientId;
    private final String clientSecret;
    private final String baseUrl;
    private final String payerEmail;
    private final BigDecimal initialBalance;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public PayPalSandboxClient(
            @Value("${paypal.client-id:${PAYPAL_CLIENT_ID:}}") String clientId,
            @Value("${paypal.client-secret:${PAYPAL_CLIENT_SECRET:}}") String clientSecret,
            @Value("${paypal.base-url:${PAYPAL_BASE_URL:https://api-m.sandbox.paypal.com}}") String baseUrl,
            @Value("${paypal.sandbox-payer-email:${PAYPAL_SANDBOX_PAYER_EMAIL:sb-ge3h252241612@business.example.com}}") String payerEmail,
            @Value("${paypal.sandbox-initial-balance:${PAYPAL_SANDBOX_INITIAL_BALANCE:5000.00}}") BigDecimal initialBalance,
            ObjectMapper objectMapper) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.clientSecret = clientSecret == null ? "" : clientSecret.trim();
        this.baseUrl = baseUrl == null || baseUrl.isBlank() ? "https://api-m.sandbox.paypal.com" : baseUrl.trim().replaceAll("/+$", "");
        this.payerEmail = payerEmail == null || payerEmail.isBlank() ? "sb-ge3h252241612@business.example.com" : payerEmail.trim();
        this.initialBalance = initialBalance == null ? new BigDecimal("5000.00") : initialBalance.setScale(2, RoundingMode.HALF_UP);
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public String defaultPayerEmail() {
        return payerEmail;
    }

    public BigDecimal initialBalance() {
        return initialBalance;
    }

    public Optional<BigDecimal> fetchRealUsdBalance() {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            return Optional.empty();
        }
        try {
            String accessToken = fetchAccessToken();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/v1/reporting/balances?currency_code=USD"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + accessToken)
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return Optional.empty();
            }
            JsonNode balances = objectMapper.readTree(response.body()).path("balances");
            if (balances.isArray() && !balances.isEmpty()) {
                JsonNode first = balances.get(0);
                String raw = first.path("available_balance").path("value").asText("");
                if (raw.isBlank()) {
                    raw = first.path("total_balance").path("value").asText("");
                }
                if (!raw.isBlank()) {
                    return Optional.of(new BigDecimal(raw).setScale(2, RoundingMode.HALF_UP));
                }
            }
            return Optional.empty();
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    public String createSandboxOrder(String planName, BigDecimal totalAmount) {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            return "SB-LOCAL-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase();
        }
        try {
            String accessToken = fetchAccessToken();
            Map<String, Object> orderPayload = Map.of(
                    "intent", "CAPTURE",
                    "purchase_units", java.util.List.of(Map.of(
                            "description", "Suscripcion Nexo ERP - " + planName,
                            "amount", Map.of(
                                    "currency_code", "USD",
                                    "value", totalAmount.toPlainString()
                            )
                    ))
            );
            String json = objectMapper.writeValueAsString(orderPayload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/v2/checkout/orders"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("PayPal Sandbox rechazó la creación de la orden.");
            }
            JsonNode tree = objectMapper.readTree(response.body());
            String orderId = tree.path("id").asText("");
            if (orderId.isBlank()) {
                throw new IllegalStateException("PayPal Sandbox no devolvió identificador de orden.");
            }
            return orderId;
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo conectar con PayPal Sandbox.", ex);
        }
    }

    private String fetchAccessToken() throws Exception {
        String credentials = Base64.getEncoder()
                .encodeToString((clientId + ":" + clientSecret).getBytes(StandardCharsets.UTF_8));
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/v1/oauth2/token"))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Basic " + credentials)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString("grant_type=client_credentials", StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("No se pudo autenticar con PayPal Sandbox.");
        }
        JsonNode tree = objectMapper.readTree(response.body());
        String token = tree.path("access_token").asText("");
        if (token.isBlank()) {
            throw new IllegalStateException("Token OAuth de PayPal Sandbox vacío.");
        }
        return token;
    }
}
