export type KnowledgeCategory = 
  | 'SALES_TECHNIQUE'
  | 'RETENTION_STRATEGY'
  | 'ADMINISTRATIVE_PROCESS'
  | 'MARKETING_CAMPAIGN'
  | 'FINANCIAL_MANAGEMENT'
  | 'OPERATIONAL_PROCEDURE'
  | 'SUPPORT_SCRIPT'
  | 'BUSINESS_METHODOLOGY';

export type KnowledgeStatus = 
  | 'PENDING'
  | 'SANITIZED'
  | 'IN_ANALYSIS'
  | 'APPROVED'
  | 'REJECTED';

export type TargetPackage = 
  | 'ACADEMY_MASTER'
  | 'CLINIC_MASTER'
  | 'REAL_ESTATE_MASTER'
  | 'RESTAURANT_MASTER'
  | 'OFFICE_MASTER'
  | 'ECOMMERCE_MASTER';

export interface KnowledgeSubmission {
  id: string;
  sourceDaughterId: string; // ID da IA Filha de origem
  originalContent: string; // Conteúdo original (pode conter PII, será processado)
  sanitizedContent?: string; // Conteúdo após passar pelo filtro de sanitização
  category: KnowledgeCategory;
  targetPackage: TargetPackage;
  status: KnowledgeStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface TechnicalReport {
  id: string;
  submissionId: string;
  consistencyScore: number; // 0 a 100
  securityScore: number; // 0 a 100
  impactLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  identifiedRisks: string[];
  recommendations: string[];
  finalRecommendation: 'APPROVE' | 'REJECT' | 'NEEDS_REVISION';
  generatedAt: Date;
}

export interface KnowledgePackageVersion {
  id: string;
  targetPackage: TargetPackage;
  version: string; // SemVer (ex: 1.2.0)
  contentId: string; // Ref to the global knowledge store
  authorId: string; // Original author or system
  approvedBy: string; // Admin User ID
  createdAt: Date;
  changeLog: string;
}
