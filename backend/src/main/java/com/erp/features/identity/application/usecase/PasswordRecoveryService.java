package com.erp.features.identity.application.usecase;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

//SOLID: SRP — ENVÍA CORREOS REALES DE RECUPERACIÓN DE CONTRASEÑA VÍA GMAIL SMTP.
@Service
public class PasswordRecoveryService {
    private static final Logger LOGGER = LoggerFactory.getLogger(PasswordRecoveryService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final DateTimeFormatter TIMESTAMP_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm 'ECT'")
            .withZone(ZoneId.of("America/Guayaquil"));

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String fromAddress;
    private final String authIssuerUri;

    public PasswordRecoveryService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.username:}") String fromAddress,
            @Value("${AUTH_ISSUER_URI:}") String authIssuerUri) {
        this.mailSenderProvider = mailSenderProvider;
        this.fromAddress = fromAddress == null ? "" : fromAddress.trim();
        this.authIssuerUri = authIssuerUri == null ? "" : authIssuerUri.trim();
    }

    public void sendRecoveryEmail(String rawEmail) {
        String recipient = rawEmail.trim().toLowerCase(Locale.ROOT);
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || fromAddress.isBlank()) {
            LOGGER.warn("Servicio SMTP no configurado para recuperación de contraseña.");
            throw new IllegalStateException("El servicio de correo de recuperación no está disponible en este momento.");
        }

        String verificationCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        String resetPortalUrl = buildResetPortalUrl();
        String requestedAt = TIMESTAMP_FORMAT.format(Instant.now());

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(recipient);
        message.setSubject("ERP — Recuperación de contraseña");
        message.setText("""
                Hola,

                Recibimos una solicitud para restablecer la contraseña de tu cuenta en ERP (%s).

                Código de verificación temporal: %s
                %s
                Si utilizas acceso federado con Google o Microsoft, también puedes restablecer tu clave directamente en tu proveedor de identidad o continuar con este proceso en el portal de acceso.

                Si no solicitaste este cambio, puedes ignorar este mensaje de forma segura.

                Atentamente,
                Equipo de Seguridad ERP
                """.formatted(
                requestedAt,
                verificationCode,
                resetPortalUrl.isBlank() ? "" : "\nEnlace de restablecimiento: " + resetPortalUrl + "\n"));

        try {
            mailSender.send(message);
        } catch (MailException ex) {
            LOGGER.error("No se pudo enviar el correo de recuperación vía SMTP: {}", ex.getMessage());
            throw new IllegalStateException("No se pudo enviar el correo de recuperación en este momento.", ex);
        }
    }

    private String buildResetPortalUrl() {
        if (authIssuerUri.isBlank()) {
            return "";
        }
        String normalized = authIssuerUri.endsWith("/")
                ? authIssuerUri.substring(0, authIssuerUri.length() - 1)
                : authIssuerUri;
        return normalized + "/login-actions/reset-credentials";
    }
}
