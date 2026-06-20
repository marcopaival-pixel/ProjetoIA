"use client";

import { cn } from "@/lib/utils";
import type { ChildAILibraryTemplate } from "@/lib/child-ai-library/types";
import { Star, Download, Sparkles } from "lucide-react";

type PreviewCardProps = {
  template: ChildAILibraryTemplate;
  onSelect: (template: ChildAILibraryTemplate) => void;
  onViewDetails: (template: ChildAILibraryTemplate) => void;
  isInstalled?: boolean;
  className?: string;
};

export function TemplatePreviewCard({
  template,
  onSelect,
  onViewDetails,
  isInstalled,
  className,
}: PreviewCardProps) {
  return (
    <div
      data-testid={`marketplace-template-${template.id}`}
      className={cn(
        "group bg-[#0d0d14] border border-white/5 rounded-2xl overflow-hidden",
        "hover:border-purple-500/40 hover:shadow-lg hover:shadow-purple-500/5 transition-all duration-300",
        className
      )}
    >
      {/* Preview header */}
      <div
        className="relative h-32 flex items-center justify-center overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${template.color}30, ${template.accentColor}15)` }}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(circle at 30% 50%, ${template.color}60, transparent 60%)`,
          }}
        />
        <span className="text-5xl relative z-10 group-hover:scale-110 transition-transform duration-300">
          {template.icon}
        </span>

        {/* Avatar preview sphere */}
        <div
          className="absolute bottom-3 right-3 w-10 h-10 rounded-full border-2 border-white/20 flex items-center justify-center text-sm font-bold text-white shadow-lg"
          style={{ background: template.color }}
        >
          {template.name[0]}
        </div>

        {template.isPopular && (
          <span className="absolute top-2 right-2 text-[10px] bg-yellow-500 text-black font-bold px-2 py-0.5 rounded-full">
            Popular
          </span>
        )}
        {template.isNew && (
          <span className="absolute top-2 left-2 text-[10px] bg-purple-500 text-white font-bold px-2 py-0.5 rounded-full">
            Novo
          </span>
        )}
        {isInstalled && (
          <span className="absolute bottom-2 left-2 text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 font-medium px-2 py-0.5 rounded-full">
            Instalada
          </span>
        )}
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-white font-semibold truncate">{template.name}</h3>
            <p className="text-xs text-gray-500 truncate">{template.segment}</p>
          </div>
          <div className="flex items-center gap-1 text-yellow-400 text-xs shrink-0">
            <Star className="w-3 h-3 fill-current" />
            {template.rating.toFixed(1)}
          </div>
        </div>

        <p className="text-gray-400 text-sm leading-relaxed line-clamp-2">
          {template.description}
        </p>

        <div className="flex flex-wrap gap-1">
          {template.features.slice(0, 3).map((feature) => (
            <span
              key={feature}
              className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded-full"
            >
              {feature}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-600 pt-1">
          <span className="flex items-center gap-1">
            <Download className="w-3 h-3" />
            {template.installs.toLocaleString("pt-BR")} instalações
          </span>
          <span>v{template.version}</span>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            onClick={() => onViewDetails(template)}
            className="flex-1 py-2 rounded-xl text-xs font-medium border border-white/10 text-gray-300 hover:text-white hover:border-white/20 transition"
          >
            Detalhes
          </button>
          <button
            onClick={() => onSelect(template)}
            disabled={isInstalled}
            className={cn(
              "flex-1 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition",
              isInstalled
                ? "bg-green-500/10 text-green-400 cursor-not-allowed"
                : "nexus-gradient text-white hover:opacity-90"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isInstalled ? "Instalada" : "Usar modelo"}
          </button>
        </div>
      </div>
    </div>
  );
}
