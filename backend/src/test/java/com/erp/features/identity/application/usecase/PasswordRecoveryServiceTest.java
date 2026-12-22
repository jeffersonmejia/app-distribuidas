package com.erp.features.identity.application.usecase;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

class PasswordRecoveryServiceTest {

    @Test
    void sendsRecoveryEmailToAnyProviderAddress() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        @SuppressWarnings("unchecked")
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);

        PasswordRecoveryService service = new PasswordRecoveryService(
                provider,
                "noreply@gmail.com",
                "https://auth.erp.local/realms/erp-local");

        service.sendRecoveryEmail("Usuario@Outlook.com");

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());

        SimpleMailMessage sent = captor.getValue();
        assertThat(sent.getFrom()).isEqualTo("noreply@gmail.com");
        assertThat(sent.getTo()).containsExactly("usuario@outlook.com");
        assertThat(sent.getSubject()).contains("Recuperación de contraseña");
        assertThat(sent.getText()).contains("https://auth.erp.local/realms/erp-local/login-actions/reset-credentials");
    }

    @Test
    void throwsControlledErrorWhenSmtpIsNotConfigured() {
        @SuppressWarnings("unchecked")
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(null);

        PasswordRecoveryService service = new PasswordRecoveryService(provider, "", "");

        assertThatThrownBy(() -> service.sendRecoveryEmail("persona@gmail.com"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("no está disponible");
    }
}
