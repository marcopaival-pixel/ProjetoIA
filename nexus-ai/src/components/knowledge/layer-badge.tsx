"use client";

import { Lock, Building2, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LAYER_BADGE_STYLES,
  resolveDocumentLayer,
  resolveMemoryLayer,
  type DocumentLayerInfo,
} from "@/lib/knowledge/layer-ui";

const LAYER_ICONS = {
  "base-protegida": Lock,
  empresa: Building2,
  operacional: Brain,
} as const;

export function KnowledgeLayerBadge({
  isProtected,
  metadata,
  category,
  size = "sm",
  showIcon = true,
}: {
  isProtected?: boolean;
  metadata?: unknown;
  category?: string | null;
  size?: "sm" | "md";
  showIcon?: boolean;
}) {
  const layer = resolveDocumentLayer({ isProtected, metadata, category });
  return <KnowledgeLayerBadgeResolved layer={layer} size={size} showIcon={showIcon} />;
}

export function KnowledgeLayerBadgeResolved({
  layer,
  size = "sm",
  showIcon = true,
}: {
  layer: DocumentLayerInfo;
  size?: "sm" | "md";
  showIcon?: boolean;
}) {
  const Icon = LAYER_ICONS[layer.layer];

  return (
    <span
      title={layer.label}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-medium",
        LAYER_BADGE_STYLES[layer.layer],
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
      )}
    >
      {showIcon && <Icon className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />}
      {layer.shortLabel}
      {layer.isProtected && size === "md" && (
        <span className="opacity-70">· somente leitura</span>
      )}
    </span>
  );
}

export function KnowledgeLayersLegend() {
  const layers = [
    resolveDocumentLayer({ isProtected: true }),
    resolveDocumentLayer({ isProtected: false }),
    resolveMemoryLayer({ expiresAt: null }),
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {layers.map((layer) => (
        <KnowledgeLayerBadgeResolved key={layer.layer + layer.shortLabel} layer={layer} size="md" />
      ))}
    </div>
  );
}

export function OperationalMemoryBadge({
  expiresAt,
  size = "sm",
}: {
  expiresAt?: string | Date | null;
  size?: "sm" | "md";
}) {
  const layer = resolveMemoryLayer({ expiresAt });
  return <KnowledgeLayerBadgeResolved layer={layer} size={size} />;
}
