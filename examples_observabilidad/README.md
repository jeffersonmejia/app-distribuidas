# Local observability tasks for ERP-CRM

This folder preserves the instructor's two reference projects and records the approved, project-specific observability work. The reference applications and ESPE dataset are educational material only; the ERP-CRM tasks use the real backend's development metrics and logs.

## Scope and ownership

| Task | Owner | Purpose | Due |
|---|---|---|---|
| [OBS-001](../docs/tasks/OBS-001.md) | Bruce (`BruceRodri`) | Expose safe Spring Boot metrics for local Prometheus scraping | 2026-12-02 |
| [OBS-002](../docs/tasks/OBS-002.md) | Bruce (`BruceRodri`) | Configure Prometheus/Grafana and the ERP-CRM dashboard | 2026-12-02 |
| [OBS-003](../docs/tasks/OBS-003.md) | Esteban Larco (`EMLarco`) | Write safe ECS JSON backend logs in the development profile | 2026-12-02 |
| [OBS-004](../docs/tasks/OBS-004.md) | Esteban Larco (`EMLarco`) | Run local Elasticsearch/Kibana and ingest real development logs | 2026-12-02 |
| [OBS-005](../docs/tasks/OBS-005.md) | Sahid (`Sahid-B`) | Observe and verify Larco's local Kibana setup | 2026-12-02; Blocked by OBS-004 |
| [OBS-006](../docs/tasks/OBS-006.md) | Sahid (`Sahid-B`) | Reproduce Kibana queries and report verification evidence | 2026-12-02; Blocked by OBS-004 |

The Markdown task files are the complete execution briefs. Follow each one from top to bottom. Owners must not change the declared scope, technology, field set, routes, ports, versions, acceptance checks, or dependencies. If a requirement fails or source evidence differs, stop and ask Jefferson with the exact command and output.

## Reference packages from the instructor

- [`grafana_node_demo/`](grafana_node_demo/) is a standalone Node.js, OpenTelemetry/Loki, and Grafana teaching demo. Its API and in-memory reservation data are not part of the ERP-CRM application.
- [`kibana_investigacion_incidentes/`](kibana_investigacion_incidentes/) contains a standalone Elasticsearch/Kibana lab and a fictional ESPE dataset of 20,000 events. Never load that dataset into the ERP-CRM log index or treat its events as application evidence.

Keep both source packages unchanged. Do not connect either package to the ERP-CRM databases or production systems. Use them to learn the UI and local workflows while implementing the separate project tasks above.

## Approved local product design

- The backend remains the source of the application's operational signals. Prometheus scrapes only the Spring Boot management listener on `127.0.0.1:8081`; Grafana binds to `127.0.0.1:3000` and Prometheus to `127.0.0.1:9090`.
- Elasticsearch and Kibana use the instructor package's pinned version `9.5.7`, with local-only security settings and host ports `127.0.0.1:9200` and `127.0.0.1:5601`. Logstash has no published host port.
- Kibana receives only JSON logs written by the ERP-CRM backend's `observability` development profile. The data view is `erp-crm-dev-logs-*` with `@timestamp` as its time field.
- Logs and metrics must not carry tenant IDs, actor IDs, customer fields, emails, credentials, tokens, request/response bodies, or financial amounts. Do not add those values as labels, log fields, or dashboard dimensions.
- Start/stop commands are in `infra/scripts/observability.ps1`. Stop services without deleting Docker volumes or local state.

## Skill and implementation references

Use the installed `prometheus-configuration` and `grafana-dashboards` skills for the metrics stack, `docker-compose-patterns` for the local Elasticsearch/Kibana/Logstash services, and `professional-documentation` for changes to these instructions. The target project uses PowerShell and Python scripts; do not add Rust tooling.
