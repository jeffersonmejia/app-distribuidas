variable "name_prefix" {
  type = string
}

variable "aws_region" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "lab_role_arn" {
  type = string
}

variable "frontend_image" {
  type = string
}

variable "backend_image" {
  type = string
}

variable "keycloak_image" {
  type = string
}

variable "enable_backend" {
  type    = bool
  default = true
}

variable "enable_keycloak" {
  type    = bool
  default = true
}

variable "keycloak_admin_usr" {
  type    = string
  default = "admin"
}

variable "keycloak_admin_pwd" {
  type      = string
  sensitive = true
  default   = ""
}

variable "backend_environment" {
  type      = map(string)
  sensitive = true
  default   = {}
}
