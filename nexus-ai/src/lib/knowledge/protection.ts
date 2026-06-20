import { KNOWLEDGE_LAYER } from "./layers";

export class ProtectedKnowledgeError extends Error {
  constructor(message = "Este conteúdo faz parte da base protegida da Athenas e não pode ser alterado.") {
    super(message);
    this.name = "ProtectedKnowledgeError";
  }
}

export function parseDocumentMetadata(metadata: unknown): Record<string, unknown> {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return {};
  return metadata as Record<string, unknown>;
}

export function isProtectedDocument(metadata: unknown): boolean {
  const meta = parseDocumentMetadata(metadata);
  return meta.isInherited === true || meta.knowledgeLayer === KNOWLEDGE_LAYER.BASE;
}

export function assertDocumentWritable(metadata: unknown): void {
  if (isProtectedDocument(metadata)) {
    throw new ProtectedKnowledgeError();
  }
}

export function buildCompanyDocumentMetadata(extra?: Record<string, unknown>) {
  return {
    knowledgeLayer: KNOWLEDGE_LAYER.COMPANY,
    isInherited: false,
    ...extra,
  };
}

export function buildProtectedDocumentMetadata(extra?: Record<string, unknown>) {
  return {
    knowledgeLayer: KNOWLEDGE_LAYER.BASE,
    isInherited: true,
    ...extra,
  };
}
