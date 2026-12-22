package com.erp.features.identity.application.usecase;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import com.erp.features.tenancy.api.ActorTransactions;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

//SOLID: SRP — PERSISTE Y CONSULTA EL TEMA (CLARO/OSCURO) Y COLOR DE ACENTO DEL ACTOR EN POSTGRESQL BAJO RLS.
@Service
public class ActorPreferenceService {
    private static final String DEFAULT_THEME = "light";
    private static final String DEFAULT_ACCENT = "blue";
    private static final Set<String> VALID_ACCENTS = Set.of(
            "blue", "indigo", "violet", "pink", "rose", "orange", "amber", "emerald", "teal", "graphite");

    private final ActorTransactions actorTransactions;
    private final JdbcTemplate jdbc;

    public ActorPreferenceService(ActorTransactions actorTransactions, JdbcTemplate jdbc) {
        this.actorTransactions = actorTransactions;
        this.jdbc = jdbc;
    }

    public ActorPreferences getPreferences() {
        return actorTransactions.execute(actor -> {
            List<ActorPreferences> rows = jdbc.query(
                    "SELECT theme, accent FROM identity_actor_preference WHERE actor_id = ?",
                    (rs, rowNum) -> new ActorPreferences(rs.getString("theme"), rs.getString("accent")),
                    actor.value());
            return rows.isEmpty() ? new ActorPreferences(DEFAULT_THEME, DEFAULT_ACCENT) : rows.getFirst();
        });
    }

    public ActorPreferences updatePreferences(String rawTheme, String rawAccent) {
        String normalizedTheme = normalizeTheme(rawTheme);
        String normalizedAccent = normalizeAccent(rawAccent);
        return actorTransactions.execute(actor -> {
            jdbc.update("""
                    INSERT INTO identity_actor_preference (actor_id, theme, accent, updated_at)
                    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT (actor_id)
                    DO UPDATE SET theme = EXCLUDED.theme, accent = EXCLUDED.accent, updated_at = CURRENT_TIMESTAMP
                    """, actor.value(), normalizedTheme, normalizedAccent);
            return new ActorPreferences(normalizedTheme, normalizedAccent);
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

    private static String normalizeAccent(String rawAccent) {
        if (rawAccent == null || rawAccent.isBlank()) {
            return DEFAULT_ACCENT;
        }
        String normalized = rawAccent.trim().toLowerCase(Locale.ROOT);
        if (!VALID_ACCENTS.contains(normalized)) {
            throw new IllegalArgumentException("accent is invalid");
        }
        return normalized;
    }

    public record ActorPreferences(String theme, String accent) { }
}
