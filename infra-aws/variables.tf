variable "aws_region" {
  description = "Región AWS (us-east-1 recomendada para AWS Educate / Academy Learner Lab)."
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  type    = string
  default = "develop"
}

variable "resource_suffix" {
  description = "Sufijo único para nombres de recursos AWS."
  type        = string
  default     = "erp01"
  validation {
    condition     = can(regex("^[a-z0-9]{5,8}$", var.resource_suffix))
    error_message = "El sufijo debe tener entre 5 y 8 caracteres alfanuméricos en minúscula."
  }
}

variable "aws_lab_role_arn" {
  description = "ARN del rol LabRole pre-creado por AWS Educate / Academy (evita iam:CreateRole)."
  type        = string
  default     = ""
}

variable "postgres_instance_class" {
  type    = string
  default = "db.t3.micro"
}

variable "postgres_allocated_storage_gb" {
  type    = number
  default = 20
}

variable "postgres_backup_days" {
  type    = number
  default = 7
}

variable "postgres_database_name" {
  type    = string
  default = "erp_crm"
}

variable "postgres_admin_username" {
  type    = string
  default = "pgadmin"
}

variable "postgres_admin_password" {
  type      = string
  sensitive = true
  default   = ""
}

variable "db_runtime_password" {
  type      = string
  sensitive = true
  default   = ""
}

variable "db_migration_password" {
  type      = string
  sensitive = true
  default   = ""
}

variable "frontend_image_tag" {
  type    = string
  default = "latest"
}

variable "backend_image_tag" {
  type    = string
  default = "latest"
}

variable "keycloak_image_tag" {
  type    = string
  default = "latest"
}

variable "enable_backend" {
  description = "Despliega el servicio ECS del backend Spring Boot."
  type        = bool
  default     = true
}

variable "enable_keycloak" {
  description = "Despliega el servicio ECS de Keycloak OIDC."
  type        = bool
  default     = true
}

variable "auth_issuer_uri" {
  type    = string
  default = ""
}

variable "auth_audience" {
  type    = string
  default = "erp-api"
}

variable "cors_allowed_origins" {
  description = "Lista separada por comas de orígenes permitidos para CORS."
  type        = string
  default     = ""
}

variable "marketing_smtp_user" {
  type    = string
  default = ""
}

variable "marketing_smtp_app_password" {
  type      = string
  sensitive = true
  default   = ""
}

variable "keycloak_admin_user" {
  type    = string
  default = "admin"
}

variable "keycloak_admin_password" {
  type      = string
  sensitive = true
  default   = ""
}
