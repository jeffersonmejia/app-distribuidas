package com.erp.features.tenancy.infrastructure.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

//SOLID: SRP — ESTE REPOSITORIO CONSULTA Y PERSISTE SOLICITUDES DE ONBOARDING.
public interface OnboardingRequestRepository extends JpaRepository<OnboardingRequestEntity, UUID> {
    Optional<OnboardingRequestEntity> findTopByActorIdOrderByCreatedAtDesc(UUID actorId);

    List<OnboardingRequestEntity> findAllByOrderByCreatedAtDesc();
}
