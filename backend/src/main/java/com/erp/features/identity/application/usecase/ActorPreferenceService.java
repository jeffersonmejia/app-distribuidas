package com.erp.features.identity.application.usecase;

import java.util.List;
import java.util.Locale;

import com.erp.features.tenancy.api.ActorTransactions;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

//SOLID: SRP — PERSISTE Y CONSULTA EL TEMA GLOBAL DEL ACTOR EN POSTGRESQL BAJO RLS.
@Service
public class ActorPreferenceService {
    private static final String DEFAULT_THEME = "light";

    private final ActorTransactions actorTransactions;
    private final JdbcTemplate jdbc;

    public ActorPreferenceService(ActorTransactions actorTransactions, JdbcTemplate jdbc) {
        this.actorTransactions = actorTransactions;
        this.jdbc = jdbc;
    }

    public String getTheme() {
        return actorTransactions.execute(actor -> {
            List<String> rows = jdbc.query(
                    "SELECT theme FROM identity_actor_preference WHERE actor_id = ?",
                    (rs, rowNum) -> rs.getString("theme"),
                    actor.value());
            return rows.isEmpty() ? DEFAULT_THEME : rows.getFirst();
        });
    }

    public String updateTheme(String rawTheme) {
        String normalized = normalizeTheme(rawTheme);
        return actorTransactions.execute(actor -> {
            jdbc.update("""
                    INSERT INTO identity_actor_preference (actor_id, theme, updated_at)
                    VALUES (?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT (actor_id)
                    DO UPDATE SET theme = EXCLUDED.theme, updated_at = CURRENT_TIMESTAMP
                    """, actor.value(), normalized);
            return normalized;
        });
    }

    private static String normalizeTheme(String rawTheme) {
        if (rawTheme == null) {
            throw new IllegalArgumentException("theme must be light or dark");
        }
        String normalized = rawTheme.trim().toLowerCase(Locale.ROOT);
        if (!"light".equals(normalized) && !"dark".equals(normalized)) {
            throw new IllegalArgumentException("theme must be light or dark");
        }
        return normalized;
    }
}
