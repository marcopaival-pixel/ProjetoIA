import { KNOWLEDGE_LAYER, LAYER_LABELS, type KnowledgeLayer } from "./layers";

export type DocumentLayerInfo = {
  layer: KnowledgeLayer;
  label: string;
  isProtected: boolean;
  shortLabel: string;
};

const SHORT_LABELS: Record<KnowledgeLayer, string> = {
  "base-protegida": "Base Athenas",
  empresa: "Empresa",
  operacional: "Operacional",
};

export function resolveDocumentLayer(input: {
  isProtected?: boolean;
  metadata?: unknown;
  category?: string | null;
}): DocumentLayerInfo {
  const meta =
    input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
      ? (input.metadata as Record<string, unknown>)
      : {};

  const layerFromMeta = meta.knowledgeLayer as KnowledgeLayer | undefined;
  const isProtected =
    input.isProtected === true ||
    meta.isInherited === true ||
    layerFromMeta === KNOWLEDGE_LAYER.BASE ||
    input.category === KNOWLEDGE_LAYER.BASE;

  if (isProtected) {
    return {
      layer: KNOWLEDGE_LAYER.BASE,
      label: LAYER_LABELS[KNOWLEDGE_LAYER.BASE],
      shortLabel: SHORT_LABELS[KNOWLEDGE_LAYER.BASE],
      isProtected: true,
    };
  }

  return {
    layer: KNOWLEDGE_LAYER.COMPANY,
    label: LAYER_LABELS[KNOWLEDGE_LAYER.COMPANY],
    shortLabel: SHORT_LABELS[KNOWLEDGE_LAYER.COMPANY],
    isProtected: false,
  };
}

export const LAYER_BADGE_STYLES: Record<KnowledgeLayer, string> = {
  "base-protegida": "text-amber-300 bg-amber-500/10 border-amber-500/20",
  empresa: "text-sky-300 bg-sky-500/10 border-sky-500/20",
  operacional: "text-violet-300 bg-violet-500/10 border-violet-500/20",
};

export type MemoryLayerInfo = DocumentLayerInfo & {
  isTemporary: boolean;
  expiresAt?: string | null;
};

export function resolveMemoryLayer(input: {
  expiresAt?: string | Date | null;
  metadata?: unknown;
}): MemoryLayerInfo {
  const expiresAt =
    input.expiresAt instanceof Date
      ? input.expiresAt.toISOString()
      : input.expiresAt ?? null;
  const isTemporary = !!expiresAt && new Date(expiresAt) > new Date();

  return {
    layer: KNOWLEDGE_LAYER.OPERATIONAL,
    label: LAYER_LABELS[KNOWLEDGE_LAYER.OPERATIONAL],
    shortLabel: isTemporary ? "Operacional · temporária" : "Operacional",
    isProtected: false,
    isTemporary,
    expiresAt,
  };
}
