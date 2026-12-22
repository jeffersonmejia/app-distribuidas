package com.erp.features.tenancy.infrastructure.persistence;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

//SOLID: SRP — ESTE REPOSITORIO CONSULTA Y PERSISTE SOLICITUDES DE ONBOARDING.
public interface OnboardingRequestRepository extends JpaRepository<OnboardingRequestEntity, UUID> {
    Optional<OnboardingRequestEntity> findTopByActorIdOrderByCreatedAtDesc(UUID actorId);

    List<OnboardingRequestEntity> findAllByOrderByCreatedAtDesc();

    @Query(value = "SELECT paypal_sandbox_total_debited(:payerEmail)", nativeQuery = true)
    BigDecimal sumDebitedByPayerEmail(@Param("payerEmail") String payerEmail);
}
