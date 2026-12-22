package com.erp.features.identity.presentation.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

//SOLID: SRP — REPRESENTA Y VALIDA LA SOLICITUD DE RECUPERACIÓN DE CONTRASEÑA.
public record PasswordRecoveryRequest(
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Email(message = "Ingresa un correo electrónico válido.")
        @Size(max = 254, message = "El correo electrónico excede la longitud máxima permitida.")
        String email) {
}
