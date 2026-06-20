# Infraestrutura Cloud Agnostic (EKS / AKS / GKE wrapper)
# Este Terraform provê os recursos base em qualquer Cloud.

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    # Suporte para provisionar clusters e bancos de dados nas principais nuvens
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.23"
    }
    helm = {
      source  = "hashicorp/helm"
      version = "~> 2.11"
    }
  }
}

variable "cloud_provider" {
  description = "Provedor de nuvem: aws, azure, ou gcp"
  type        = string
  default     = "aws"
}

# Aqui, na prática, usaríamos módulos abstratos que instanciam
# os recursos da Cloud escolhida de forma dinâmica.
module "kubernetes_cluster" {
  source = "./modules/kubernetes"
  provider_type = var.cloud_provider
  
  cluster_name = "nexus-ia-cluster"
  node_count   = 3
  instance_type = "t3.xlarge" # Ou equivalente GKE/AKS para suportar LLM se necessário
}

module "database" {
  source = "./modules/database"
  provider_type = var.cloud_provider
  db_name = "nexus_db"
}

# Aplica o Helm Chart
resource "helm_release" "nexus_core" {
  name       = "nexus-core"
  chart      = "../helm/nexus-core"
  namespace  = "nexus"
  create_namespace = true

  set {
    name  = "global.cloudProvider"
    value = var.cloud_provider
  }
}
