output "alb_dns_name" {
  description = "DNS público del Application Load Balancer (entrada principal del failover AWS)."
  value       = module.application.alb_dns_name
}

output "frontend_url" {
  description = "URL de acceso al Frontend React en AWS."
  value       = "http://${module.application.alb_dns_name}"
}

output "backend_api_url" {
  description = "URL base de la API Spring Boot en AWS."
  value       = "http://${module.application.alb_dns_name}/api"
}

output "keycloak_url" {
  description = "URL de Keycloak OIDC en AWS."
  value       = "http://${module.application.alb_dns_name}/auth"
}

output "ecr_frontend_url" {
  value = module.registry.frontend_repository_url
}

output "ecr_backend_url" {
  value = module.registry.backend_repository_url
}

output "ecr_keycloak_url" {
  value = module.registry.keycloak_repository_url
}

output "postgres_endpoint" {
  value = module.postgres.address
}
