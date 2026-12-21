package com.erp.features.billing.infrastructure.adapter;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import com.erp.features.billing.application.port.out.PaymentGateway;
import com.erp.features.billing.application.usecase.BillingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

//SOLID: SRP — ESTE ADAPTADOR CREA Y CAPTURA ÓRDENES EN LA API REST DE PAYPAL (ORDERS v2) DESDE EL SERVIDOR.
//LAS CREDENCIALES LLEGAN SOLO POR VARIABLES DE ENTORNO: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET Y PAYPAL_ENVIRONMENT.
@Component
public class PayPalPaymentGateway implements PaymentGateway {
    private static final Logger log = LoggerFactory.getLogger(PayPalPaymentGateway.class);
    private static final Pattern ORDER_ID = Pattern.compile("^[A-Z0-9-]{5,64}$");
    private static final Duration TIMEOUT = Duration.ofSeconds(15);

    private final String clientId;
    private final String clientSecret;
    private final String environment;
    private final String baseUrl;
    private final String brandName;
    private final ObjectMapper json;
    private final HttpClient http;

    private String accessToken;
    private Instant accessTokenExpiry = Instant.EPOCH;

    public PayPalPaymentGateway(
            @Value("${billing.paypal.client-id:}") String clientId,
            @Value("${billing.paypal.client-secret:}") String clientSecret,
            @Value("${billing.paypal.environment:sandbox}") String environment,
            @Value("${billing.paypal.base-url:}") String baseUrlOverride,
            @Value("${spring.application.name:Nexo ERP}") String brandName,
            ObjectMapper json) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.clientSecret = clientSecret == null ? "" : clientSecret.trim();
        this.environment = "live".equalsIgnoreCase(environment == null ? "" : environment.trim()) ? "live" : "sandbox";
        this.baseUrl = baseUrlOverride != null && !baseUrlOverride.isBlank()
                ? baseUrlOverride.trim().replaceAll("/+$", "")
                : "live".equals(this.environment) ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
        this.brandName = brandName.length() > 127 ? brandName.substring(0, 127) : brandName;
        this.json = json;
        this.http = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();
    }

    @Override
    public boolean isConfigured() {
        return !clientId.isEmpty() && !clientSecret.isEmpty();
    }

    @Override
    public String provider() {
        return "PAYPAL";
    }

    @Override
    public String publicClientId() {
        return clientId;
    }

    @Override
    public String environment() {
        return environment;
    }

    @Override
    public GatewayOrder createOrder(UUID checkoutId, BigDecimal amount, String currency, String description) {
        requireConfigured();
        Map<String, Object> body = Map.of(
                "intent", "CAPTURE",
                "purchase_units", List.of(Map.of(
                        "reference_id", checkoutId.toString(),
                        "custom_id", checkoutId.toString(),
                        "description", description,
                        "amount", Map.of(
                                "currency_code", currency,
                                "value", amount.setScale(2, RoundingMode.UNNECESSARY).toPlainString()))),
                "payment_source", Map.of("paypal", Map.of("experience_context", Map.of(
                        "brand_name", brandName,
                        "shipping_preference", "NO_SHIPPING",
                        "user_action", "PAY_NOW"))));
        HttpResponse<String> response = send(HttpRequest.newBuilder(URI.create(baseUrl + "/v2/checkout/orders"))
                .header("PayPal-Request-Id", "order-" + checkoutId)
                .POST(HttpRequest.BodyPublishers.ofString(write(body))));
        if (response.statusCode() / 100 != 2) {
            log.error("PayPal create order failed with HTTP {}", response.statusCode());
            throw new BillingException("PAYMENT_PROVIDER_ERROR");
        }
        String orderId = read(response.body()).path("id").asText("");
        if (!ORDER_ID.matcher(orderId).matches()) {
            throw new BillingException("PAYMENT_PROVIDER_ERROR");
        }
        return new GatewayOrder(orderId);
    }

    @Override
    public GatewayCapture capture(String providerOrderId) {
        requireConfigured();
        if (providerOrderId == null || !ORDER_ID.matcher(providerOrderId).matches()) {
            throw new BillingException("CHECKOUT_NOT_READY");
        }
        String orderUrl = baseUrl + "/v2/checkout/orders/" + providerOrderId;
        HttpResponse<String> response = send(HttpRequest.newBuilder(URI.create(orderUrl + "/capture"))
                .header("PayPal-Request-Id", "capture-" + providerOrderId)
                .POST(HttpRequest.BodyPublishers.ofString("{}")));
        if (response.statusCode() == 422 || response.statusCode() == 409) {
            // Ya capturada (reintento) o no aprobada: se consulta el estado real de la orden.
            response = send(HttpRequest.newBuilder(URI.create(orderUrl)).GET());
        }
        if (response.statusCode() / 100 != 2) {
            log.error("PayPal capture failed with HTTP {}", response.statusCode());
            throw new BillingException("PAYMENT_NOT_COMPLETED");
        }
        return parseCapture(read(response.body()));
    }

    static GatewayCapture parseCapture(JsonNode order) {
        JsonNode unit = order.path("purchase_units").path(0);
        JsonNode capture = unit.path("payments").path("captures").path(0);
        boolean completed = "COMPLETED".equals(order.path("status").asText())
                && "COMPLETED".equals(capture.path("status").asText());
        String reference = unit.hasNonNull("reference_id")
                ? unit.path("reference_id").asText()
                : capture.path("custom_id").asText(null);
        BigDecimal value = capture.path("amount").hasNonNull("value")
                ? new BigDecimal(capture.path("amount").path("value").asText())
                : null;
        return new GatewayCapture(completed, capture.path("id").asText(null), value,
                capture.path("amount").path("currency_code").asText(null), reference);
    }

    private HttpResponse<String> send(HttpRequest.Builder request) {
        try {
            return http.send(request
                    .timeout(TIMEOUT)
                    .header("Authorization", "Bearer " + token())
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException exception) {
            throw new BillingException("PAYMENT_PROVIDER_ERROR", exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new BillingException("PAYMENT_PROVIDER_ERROR", exception);
        }
    }

    private synchronized String token() throws IOException, InterruptedException {
        if (accessToken != null && Instant.now().isBefore(accessTokenExpiry)) {
            return accessToken;
        }
        String basic = Base64.getEncoder().encodeToString(
                (clientId + ":" + clientSecret).getBytes(StandardCharsets.UTF_8));
        HttpResponse<String> response = http.send(HttpRequest.newBuilder(URI.create(baseUrl + "/v1/oauth2/token"))
                .timeout(TIMEOUT)
                .header("Authorization", "Basic " + basic)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("grant_type=client_credentials"))
                .build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() != 200) {
            log.error("PayPal authentication failed with HTTP {}", response.statusCode());
            throw new BillingException("PAYMENT_PROVIDER_ERROR");
        }
        JsonNode body = read(response.body());
        accessToken = body.path("access_token").asText("");
        long expiresIn = body.path("expires_in").asLong(300);
        accessTokenExpiry = Instant.now().plusSeconds(Math.max(30, expiresIn - 60));
        return accessToken;
    }

    private void requireConfigured() {
        if (!isConfigured()) {
            throw new BillingException("PAYMENT_PROVIDER_NOT_CONFIGURED");
        }
    }

    private String write(Object body) {
        try {
            return json.writeValueAsString(body);
        } catch (IOException exception) {
            throw new BillingException("PAYMENT_PROVIDER_ERROR", exception);
        }
    }

    private JsonNode read(String body) {
        try {
            return json.readTree(body == null || body.isBlank() ? "{}" : body);
        } catch (IOException exception) {
            throw new BillingException("PAYMENT_PROVIDER_ERROR", exception);
        }
    }
}
