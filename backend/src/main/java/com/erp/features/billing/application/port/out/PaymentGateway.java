package com.erp.features.billing.application.port.out;

import java.math.BigDecimal;
import java.util.UUID;

//SOLID: DIP — ESTE PUERTO AÍSLA LA PASARELA DE PAGOS (PAYPAL) DE LOS CASOS DE USO.
public interface PaymentGateway {
    boolean isConfigured();

    String provider();

    String publicClientId();

    String environment();

    GatewayOrder createOrder(UUID checkoutId, BigDecimal amount, String currency, String description);

    GatewayCapture capture(String providerOrderId);

    //SOLID: SRP — ORDEN CREADA EN LA PASARELA.
    record GatewayOrder(String orderId) { }

    //SOLID: SRP — RESULTADO VERIFICADO DE LA CAPTURA DEL PAGO.
    record GatewayCapture(boolean completed, String captureId, BigDecimal amount, String currency, String reference) { }
}
