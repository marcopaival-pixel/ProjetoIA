"use client";

import { X, Star, Download, Sparkles, CheckCircle, GitBranch, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChildAILibraryTemplate } from "@/lib/child-ai-library/types";

type TemplateDetailProps = {
  template: ChildAILibraryTemplate | null;
  onClose: () => void;
  onUseTemplate: (template: ChildAILibraryTemplate) => void;
  isInstalled?: boolean;
};

export function TemplateDetailSheet({
  template,
  onClose,
  onUseTemplate,
  isInstalled,
}: TemplateDetailProps) {
  if (!template) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#0d0d14] border-l border-white/10 h-full overflow-y-auto animate-in slide-in-from-right duration-300">
        <div
          className="relative h-48 flex items-center justify-center"
          style={{ background: `linear-gradient(135deg, ${template.color}40, ${template.accentColor}20)` }}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg bg-black/30 text-white hover:bg-black/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="text-7xl">{template.icon}</span>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">{template.name}</h2>
                <p className="text-gray-400 text-sm mt-1">{template.segment}</p>
              </div>
              <div className="flex items-center gap-1 text-yellow-400">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-semibold">{template.rating.toFixed(1)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-3">
              {template.isPopular && (
                <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">
                  Popular
                </span>
              )}
              {template.isNew && (
                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                  Novo
                </span>
              )}
              {template.isFree && (
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                  Gratuito
                </span>
              )}
              <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                <GitBranch className="w-3 h-3" />
                v{template.version}
              </span>
            </div>
          </div>

          <p className="text-gray-300 text-sm leading-relaxed">{template.longDescription}</p>

          <div>
            <h3 className="text-sm font-semibold text-white mb-2">Funcionalidades</h3>
            <div className="grid grid-cols-2 gap-2">
              {template.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-2 text-sm text-gray-400 bg-white/3 rounded-lg px-3 py-2"
                >
                  <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0" />
                  {feature}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-2">Herança da IA Mãe</h3>
            <div className="space-y-2">
              {[
                { key: "inheritKnowledge", label: "Conhecimento global" },
                { key: "inheritPersonality", label: "Personalidade base" },
                { key: "inheritVoice", label: "Voz da Athenas" },
              ].map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between text-sm bg-white/3 rounded-lg px-3 py-2"
                >
                  <span className="text-gray-400">{label}</span>
                  <span
                    className={cn(
                      "text-xs px-2 py-0.5 rounded-full",
                      template.motherInheritance[key as keyof typeof template.motherInheritance]
                        ? "bg-purple-500/20 text-purple-300"
                        : "bg-white/5 text-gray-500"
                    )}
                  >
                    {template.motherInheritance[key as keyof typeof template.motherInheritance]
                      ? "Recomendado"
                      : "Opcional"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-2">Integrações sugeridas</h3>
            <div className="flex flex-wrap gap-2">
              {template.suggestedIntegrations.map((id) => (
                <span
                  key={id}
                  className="text-xs bg-white/5 text-gray-400 px-2.5 py-1 rounded-full capitalize"
                >
                  {id.replace("_", " ")}
                </span>
              ))}
            </div>
          </div>

          {template.faq && template.faq.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-white mb-2">FAQ</h3>
              <div className="space-y-2">
                {template.faq.map((item) => (
                  <div key={item.question} className="bg-white/3 rounded-lg p-3">
                    <p className="text-sm text-white font-medium">{item.question}</p>
                    <p className="text-xs text-gray-400 mt-1">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Download className="w-3.5 h-3.5" />
              {template.installs.toLocaleString("pt-BR")} instalações
            </span>
            <span className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              Auditado pela Athenas
            </span>
          </div>

          <button
            onClick={() => onUseTemplate(template)}
            disabled={isInstalled}
            className={cn(
              "w-full py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition",
              isInstalled
                ? "bg-green-500/20 text-green-400 cursor-not-allowed"
                : "nexus-gradient text-white hover:opacity-90"
            )}
          >
            <Sparkles className="w-4 h-4" />
            {isInstalled ? "Já instalada" : "Selecionar como IA Base"}
          </button>
        </div>
      </div>
    </div>
  );
}
