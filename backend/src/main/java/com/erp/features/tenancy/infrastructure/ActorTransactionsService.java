package com.erp.features.tenancy.infrastructure;

import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.ActorOperation;
import com.erp.features.tenancy.api.ActorTransactions;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

//SOLID: SRP — ESTE SERVICIO EJECUTA TRABAJO EN UNA TRANSACCIÓN NUEVA CON app.actor_id FIJADO Y SIN TENANT.
@Service
public class ActorTransactionsService implements ActorTransactions {
    private final AuthenticatedActor authenticatedActor;
    private final PostgresTransactionContext postgresContext;
    private final TransactionTemplate transaction;

    public ActorTransactionsService(
            AuthenticatedActor authenticatedActor,
            PostgresTransactionContext postgresContext,
            PlatformTransactionManager transactionManager) {
        this.authenticatedActor = authenticatedActor;
        this.postgresContext = postgresContext;
        this.transaction = new TransactionTemplate(transactionManager);
        this.transaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Override
    public <T> T execute(ActorOperation<T> operation) {
        ActorId actorId = authenticatedActor.actorId();
        return transaction.execute(status -> {
            postgresContext.setActor(actorId.value().toString());
            return operation.apply(actorId);
        });
    }
}
