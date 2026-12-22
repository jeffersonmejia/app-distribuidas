# Infraestructura AWS Educate — Failover de emergencia

Carpeta de respaldo basada en la arquitectura de `infra/` (Azure) para desplegar la plataforma ERP + CRM en **AWS Educate / AWS Academy Learner Lab** únicamente si Azure no se encuentra disponible. El proveedor principal sigue siendo **Azure (`infra/`)**.

## Equivalencia con Azure (`infra/`)

| Capa | Azure (`infra/`) | AWS Educate (`infra-aws/`) |
|---|---|---|
| Registro de contenedores | Azure Container Registry | Amazon ECR (`modules/container_registry`) |
| Base de datos | PostgreSQL Flexible Server 16 | Amazon RDS PostgreSQL 16 `db.t3.micro` (`modules/postgres`) |
| Aplicación | Azure Container Apps (Frontend, Backend, Keycloak) | Amazon ECS Fargate + Application Load Balancer (`modules/application_ecs`) |
| Identidad de ejecución | Managed Identity / OIDC | `LabRole` pre-creado de AWS Educate (`TF_VAR_aws_lab_role_arn`) |
| Imágenes Docker | `infra/docker/*.Dockerfile` | Reutiliza exactamente los mismos `infra/docker/*.Dockerfile` |

## Consideraciones de AWS Educate / Academy Learner Lab

- **Credenciales temporales (`AWS_SESSION_TOKEN`)**: en AWS Educate las claves caducan cada sesión de laboratorio. Copia `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN` desde **AWS Details** en `infra-aws/.env`.
- **Sin creación de roles IAM**: Learner Lab bloquea `iam:CreateRole`; por eso Terraform reutiliza `arn:aws:iam::<ACCOUNT_ID>:role/LabRole` sin intentar crear roles nuevos.
- **Región por defecto**: `us-east-1` y VPC por defecto para evitar costos de NAT Gateway o restricciones regionales del laboratorio.
- **Estado de Terraform**: local en `infra-aws/terraform.tfstate` (ignorado si se mantiene fuera de Git) para no requerir bootstrap de bucket S3 en una emergencia.

## Uso rápido en caso de emergencia

1. Completa `infra-aws/.env` a partir de `infra-aws/.env.example` (el archivo `.env` está ignorado por `.gitignore` y nunca debe subirse a Git).
2. Valida sin crear recursos:

```powershell
.\infra-aws\scripts\deploy-emergency.ps1 -PlanOnly
```

3. Despliega el stack de emergencia completo (ECR + imágenes + RDS PostgreSQL 16 + ECS Fargate + ALB):

```powershell
.\infra-aws\scripts\deploy-emergency.ps1
```

4. Al terminar la contingencia y volver a Azure, destruye los recursos para conservar el crédito del laboratorio:

```powershell
.\infra-aws\scripts\deploy-emergency.ps1 -Destroy
```
