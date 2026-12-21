data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

module "registry" {
  source = "./modules/container_registry"

  name_prefix = "appdist-${var.environment}-${var.resource_suffix}"
}

module "postgres" {
  source = "./modules/postgres"

  identifier            = "pg-appdist-${var.environment}-${var.resource_suffix}"
  vpc_id                = data.aws_vpc.default.id
  subnet_ids            = data.aws_subnets.default.ids
  instance_class        = var.postgres_instance_class
  allocated_storage_gb  = var.postgres_allocated_storage_gb
  backup_retention_days = var.postgres_backup_days
  database_name         = var.postgres_database_name
  master_username       = var.postgres_admin_username
  master_password       = var.postgres_admin_password
  allowed_sg_id         = module.application.ecs_security_group_id
}

module "application" {
  source = "./modules/application_ecs"

  name_prefix        = "appdist-${var.environment}-${var.resource_suffix}"
  aws_region         = var.aws_region
  vpc_id             = data.aws_vpc.default.id
  subnet_ids         = data.aws_subnets.default.ids
  lab_role_arn       = var.aws_lab_role_arn
  frontend_image     = "${module.registry.frontend_repository_url}:${var.frontend_image_tag}"
  backend_image      = "${module.registry.backend_repository_url}:${var.backend_image_tag}"
  keycloak_image     = "${module.registry.keycloak_repository_url}:${var.keycloak_image_tag}"
  enable_backend     = var.enable_backend
  enable_keycloak    = var.enable_keycloak
  keycloak_admin_usr = var.keycloak_admin_user
  keycloak_admin_pwd = var.keycloak_admin_password

  backend_environment = {
    SPRING_PROFILES_ACTIVE      = var.environment == "prod" ? "prod" : "dev"
    AUTH_ISSUER_URI             = var.auth_issuer_uri
    AUTH_AUDIENCE               = var.auth_audience
    CORS_ALLOWED_ORIGINS        = var.cors_allowed_origins
    DB_RUNTIME_URL              = "jdbc:postgresql://${module.postgres.address}:5432/${var.postgres_database_name}?sslmode=require"
    DB_RUNTIME_USER             = "erp_runtime_login"
    DB_RUNTIME_PASSWORD         = var.db_runtime_password
    DB_MIGRATION_URL            = "jdbc:postgresql://${module.postgres.address}:5432/${var.postgres_database_name}?sslmode=require"
    DB_MIGRATION_USER           = "erp_migrator"
    DB_MIGRATION_PASSWORD       = var.db_migration_password
    MARKETING_SMTP_USER         = var.marketing_smtp_user
    MARKETING_SMTP_APP_PASSWORD = var.marketing_smtp_app_password
    JAVA_TOOL_OPTIONS           = "-XX:MaxRAMPercentage=70"
  }
}

locals {
  common_tags = {
    project     = "app-distribuidas"
    environment = var.environment
    managed_by  = "terraform"
    role        = "aws-educate-failover"
  }
}
