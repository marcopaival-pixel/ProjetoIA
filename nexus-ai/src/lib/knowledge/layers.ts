export const KNOWLEDGE_LAYER = {
  BASE: "base-protegida",
  COMPANY: "empresa",
  OPERATIONAL: "operacional",
} as const;

export type KnowledgeLayer = (typeof KNOWLEDGE_LAYER)[keyof typeof KNOWLEDGE_LAYER];

export const LAYER_LABELS: Record<KnowledgeLayer, string> = {
  "base-protegida": "Conhecimento Base Protegido (Athenas)",
  empresa: "Conhecimento da Empresa",
  operacional: "Memória Operacional",
};
