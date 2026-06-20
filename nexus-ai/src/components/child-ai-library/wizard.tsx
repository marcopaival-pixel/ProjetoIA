"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  Loader2,
  Brain,
  Palette,
  Plug,
  GitBranch,
  Shield,
  User,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ChildAILibraryTemplate, UpdatePolicy } from "@/lib/child-ai-library/types";
import { PERSONALITY_PRESETS } from "@/lib/child-ai-library/personalities";
import { AvatarPicker } from "./avatar-picker";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { ChildAIAvatar } from "@/components/children-ai/avatar";
import { getAvatarPreset } from "@/lib/child-ai-library/avatars";
import { childAISlug, suggestUniqueChildAIName } from "@/lib/child-ai-library/slug";

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const steps = [
  { id: 1, label: "Nome", icon: User },
  { id: 2, label: "Avatar", icon: Brain },
  { id: 3, label: "Personalidade", icon: Sparkles },
  { id: 4, label: "Visual", icon: Palette },
  { id: 5, label: "Integrações", icon: Plug },
  { id: 6, label: "Herança", icon: Shield },
  { id: 7, label: "Gerar", icon: CheckCircle },
];

const INTEGRATION_OPTIONS = [
  { id: "whatsapp", name: "WhatsApp", icon: "💬", color: "#25d366" },
  { id: "instagram", name: "Instagram", icon: "📸", color: "#e4405f" },
  { id: "widget", name: "Site Widget", icon: "🖥️", color: "#6366f1" },
  { id: "crm", name: "CRM", icon: "📊", color: "#f97316" },
  { id: "rest_api", name: "API REST", icon: "⚡", color: "#f59e0b" },
  { id: "webhook", name: "Webhooks", icon: "🔗", color: "#8b5cf6" },
];

const COLORS = [
  "#6366f1", "#8b5cf6", "#a855f7", "#0ea5e9",
  "#10b981", "#f59e0b", "#ef4444", "#f97316",
  "#64748b", "#ec4899",
];

type Props = {
  template: ChildAILibraryTemplate;
};

const DEFAULT_NAME_SUFFIX = " Assistant";

export function ChildAILibraryWizard({ template }: Props) {
  const router = useRouter();
  const { refreshAIs, can, isLoading: isLoadingOrg, availableAIs } = useChildrenAi();
  const canCreate = can("ai:create");
  const defaultName = template.name.replace(" AI", DEFAULT_NAME_SUFFIX);
  const hasAdjustedDefaultName = useRef(false);
  const [step, setStep] = useState<WizardStep>(1);
  const [isGenerating, setIsGenerating] = useState(false);

  const [form, setForm] = useState({
    name: defaultName,
    avatarId: template.defaultAvatarId,
    personalityId: "friendly",
    customPersonality: "",
    primaryColor: template.color,
    accentColor: template.accentColor,
    integrations: [...template.suggestedIntegrations],
    inheritMotherAI: { ...template.motherInheritance },
    updatePolicy: template.updatePolicy as UpdatePolicy,
  });

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const existingSlugs = new Set(availableAIs.map((ai) => ai.slug));
  const trimmedName = form.name.trim();
  const nameSlug = childAISlug(trimmedName);
  const isNameTaken =
    trimmedName.length >= 2 && existingSlugs.has(nameSlug);

  useEffect(() => {
    if (isLoadingOrg || hasAdjustedDefaultName.current) return;

    if (form.name !== defaultName) {
      hasAdjustedDefaultName.current = true;
      return;
    }

    const slugs = new Set(availableAIs.map((ai) => ai.slug));
    if (slugs.has(childAISlug(form.name))) {
      setForm((f) => ({
        ...f,
        name: suggestUniqueChildAIName(f.name, slugs),
      }));
    }

    hasAdjustedDefaultName.current = true;
  }, [isLoadingOrg, availableAIs, form.name, defaultName]);

  const toggleIntegration = (id: string) => {
    setForm((f) => ({
      ...f,
      integrations: f.integrations.includes(id)
        ? f.integrations.filter((i) => i !== id)
        : [...f.integrations, id],
    }));
  };

  const canProceed = () => {
    if (step === 1) return trimmedName.length >= 2 && !isNameTaken;
    if (step === 2) return !!form.avatarId;
    if (step === 3) return !!form.personalityId;
    if (step === 4) return !!form.primaryColor;
    return true;
  };

  const handleCreate = async () => {
    if (!canCreate) {
      toast.error("Você não tem permissão para criar IAs Filhas.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch("/api/child-ai-library/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: template.id,
          name: form.name,
          avatarId: form.avatarId,
          personalityId: form.personalityId,
          customPersonality: form.customPersonality || undefined,
          primaryColor: form.primaryColor,
          accentColor: form.accentColor,
          integrations: form.integrations,
          inheritMotherAI: {
            knowledge: form.inheritMotherAI.inheritKnowledge,
            personality: form.inheritMotherAI.inheritPersonality,
            voice: form.inheritMotherAI.inheritVoice,
          },
          updatePolicy: form.updatePolicy,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao criar IA Filha");

      await refreshAIs();
      toast.success(`${form.name} criada com sucesso!`);
      router.push("/dashboard/children-ai");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha ao criar IA Filha";
      if (message.includes("Já existe uma IA com este nome")) {
        setStep(1);
        toast.error(message, {
          description: "Altere o nome na primeira etapa e tente novamente.",
        });
      } else {
        toast.error(message);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Template badge */}
      <div className="flex items-center gap-3 mb-6 p-4 bg-[#0d0d14] border border-white/5 rounded-xl">
        <span className="text-3xl">{template.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-purple-400 font-medium">IA Base selecionada</p>
          <p className="text-white font-semibold truncate">{template.name}</p>
          <p className="text-gray-500 text-xs">v{template.version} · {template.segment}</p>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <GitBranch className="w-3.5 h-3.5" />
          {template.version}
        </div>
      </div>

      {/* Steps */}
      <div className="hidden sm:flex items-center justify-between mb-8 overflow-x-auto">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center transition-all",
                  step > s.id ? "bg-green-500 text-white" :
                  step === s.id ? "nexus-gradient text-white" : "bg-white/5 text-gray-500"
                )}
              >
                {step > s.id ? <CheckCircle className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
              </div>
              <span className={cn("text-[10px] mt-1 font-medium", step === s.id ? "text-purple-400" : "text-gray-600")}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={cn("h-px w-6 mx-1 mt-[-12px]", step > s.id ? "bg-green-500" : "bg-white/10")} />
            )}
          </div>
        ))}
      </div>

      {/* Mobile step indicator */}
      <div className="sm:hidden flex items-center justify-between mb-4 text-sm">
        <span className="text-gray-400">Passo {step} de {steps.length}</span>
        <span className="text-purple-400 font-medium">{steps[step - 1].label}</span>
      </div>

      <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-6 sm:p-8">
        {/* Step 1 — Name */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Nome da IA Filha</h2>
              <p className="text-gray-400 text-sm">Escolha um nome único para sua nova IA especializada</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Nome *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className={cn(
                  "w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500",
                  isNameTaken ? "border-red-500/50 focus:ring-red-500" : "border-white/10"
                )}
                placeholder="Ex: FitPro Assistant, Minha Clínica AI..."
              />
              {isNameTaken && (
                <p className="text-red-400 text-sm mt-1.5">
                  Já existe uma IA com este nome. Escolha outro nome único.
                </p>
              )}
            </div>
            <PreviewPanel form={form} template={template} avatarId={form.avatarId} />
          </div>
        )}

        {/* Step 2 — Avatar */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Biblioteca de Avatares</h2>
              <p className="text-gray-400 text-sm">Selecione o visual da sua IA Filha</p>
            </div>
            <AvatarPicker
              value={form.avatarId}
              onChange={(id) => update("avatarId", id)}
              primaryColor={form.primaryColor}
            />
          </div>
        )}

        {/* Step 3 — Personality */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Personalidade</h2>
              <p className="text-gray-400 text-sm">Como sua IA deve se comunicar?</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PERSONALITY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => update("personalityId", p.id)}
                  className={cn(
                    "p-4 rounded-xl border text-left transition",
                    form.personalityId === p.id
                      ? "border-purple-500 bg-purple-500/10"
                      : "border-white/5 hover:border-white/20"
                  )}
                >
                  <div className="text-white font-medium text-sm mb-0.5">{p.label}</div>
                  <div className="text-gray-500 text-xs mb-2">{p.description}</div>
                  <div className="flex flex-wrap gap-1">
                    {p.traits.map((t) => (
                      <span key={t} className="text-[10px] bg-white/5 text-gray-400 px-1.5 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Personalidade customizada (opcional)
              </label>
              <textarea
                value={form.customPersonality}
                onChange={(e) => update("customPersonality", e.target.value)}
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
                placeholder="Instruções adicionais de comportamento..."
              />
            </div>
          </div>
        )}

        {/* Step 4 — Visual Identity */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Identidade Visual</h2>
              <p className="text-gray-400 text-sm">Defina as cores da sua IA Filha</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Cor Principal</label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => update("primaryColor", color)}
                    className={cn(
                      "w-8 h-8 rounded-lg transition-all",
                      form.primaryColor === color
                        ? "ring-2 ring-white ring-offset-2 ring-offset-[#0d0d14] scale-110"
                        : "hover:scale-105"
                    )}
                    style={{ background: color }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Cor de Destaque</label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map((color) => (
                  <button
                    key={`accent-${color}`}
                    onClick={() => update("accentColor", color)}
                    className={cn(
                      "w-8 h-8 rounded-lg transition-all",
                      form.accentColor === color
                        ? "ring-2 ring-white ring-offset-2 ring-offset-[#0d0d14] scale-110"
                        : "hover:scale-105"
                    )}
                    style={{ background: color }}
                  />
                ))}
              </div>
            </div>
            <PreviewPanel form={form} template={template} showAvatar avatarId={form.avatarId} />
          </div>
        )}

        {/* Step 5 — Integrations */}
        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Integrações</h2>
              <p className="text-gray-400 text-sm">Selecione os canais que sua IA irá atender</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INTEGRATION_OPTIONS.map((integration) => {
                const isSelected = form.integrations.includes(integration.id);
                const isSuggested = template.suggestedIntegrations.includes(integration.id);
                return (
                  <button
                    key={integration.id}
                    onClick={() => toggleIntegration(integration.id)}
                    className={cn(
                      "p-4 rounded-xl border text-left transition flex items-center gap-3",
                      isSelected
                        ? "border-purple-500 bg-purple-500/10"
                        : "border-white/5 hover:border-white/20"
                    )}
                  >
                    <span className="text-2xl">{integration.icon}</span>
                    <div className="flex-1">
                      <div className="text-white text-sm font-medium">{integration.name}</div>
                      {isSuggested && (
                        <span className="text-[10px] text-purple-400">Recomendado para {template.segment}</span>
                      )}
                    </div>
                    {isSelected && <CheckCircle className="w-4 h-4 text-purple-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 6 — Inheritance & Versioning */}
        {step === 6 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Herança & Versionamento</h2>
              <p className="text-gray-400 text-sm">Configure herança da IA Mãe e política de atualizações</p>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-400" />
                Herança da IA Mãe (Athenas)
              </h3>
              {[
                { key: "inheritKnowledge" as const, label: "Conhecimento global", desc: "Herda base de conhecimento da Athenas" },
                { key: "inheritPersonality" as const, label: "Personalidade base", desc: "Incorpora traços da IA Mãe" },
                { key: "inheritVoice" as const, label: "Voz da Athenas", desc: "Usa a mesma voz sintética" },
              ].map(({ key, label, desc }) => (
                <label
                  key={key}
                  className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/2 cursor-pointer hover:border-white/10 transition"
                >
                  <div>
                    <div className="text-sm text-white">{label}</div>
                    <div className="text-xs text-gray-500">{desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.inheritMotherAI[key]}
                    onChange={(e) =>
                      update("inheritMotherAI", { ...form.inheritMotherAI, [key]: e.target.checked })
                    }
                    className="w-4 h-4 rounded accent-purple-500"
                  />
                </label>
              ))}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-purple-400" />
                Política de Atualizações (v{template.version})
              </h3>
              {([
                { id: "auto" as UpdatePolicy, label: "Automática", desc: "Recebe atualizações do template automaticamente" },
                { id: "notify" as UpdatePolicy, label: "Notificar", desc: "Avisa quando houver nova versão disponível" },
                { id: "manual" as UpdatePolicy, label: "Manual", desc: "Você controla quando atualizar" },
              ]).map((policy) => (
                <button
                  key={policy.id}
                  onClick={() => update("updatePolicy", policy.id)}
                  className={cn(
                    "w-full p-3 rounded-xl border text-left transition",
                    form.updatePolicy === policy.id
                      ? "border-purple-500 bg-purple-500/10"
                      : "border-white/5 hover:border-white/20"
                  )}
                >
                  <div className="text-sm text-white font-medium">{policy.label}</div>
                  <div className="text-xs text-gray-500">{policy.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 7 — Review & Generate */}
        {step === 7 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Revisar e Gerar</h2>
              <p className="text-gray-400 text-sm">Confirme as configurações antes de gerar sua IA Filha</p>
            </div>

            <PreviewPanel form={form} template={template} showAvatar large avatarId={form.avatarId} />

            <div className="space-y-2">
              {[
                { label: "IA Base", value: `${template.name} v${template.version}` },
                { label: "Nome", value: form.name },
                { label: "Personalidade", value: PERSONALITY_PRESETS.find((p) => p.id === form.personalityId)?.label },
                { label: "Integrações", value: form.integrations.length ? form.integrations.join(", ") : "Nenhuma" },
                { label: "Atualizações", value: form.updatePolicy === "auto" ? "Automática" : form.updatePolicy === "notify" ? "Notificar" : "Manual" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <span className="text-gray-500 text-sm">{item.label}</span>
                  <span className="text-white text-sm font-medium capitalize">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span className="text-purple-300 font-medium text-sm">Será gerado automaticamente:</span>
              </div>
              <ul className="space-y-1">
                {[
                  "Prompt otimizado com herança da IA Mãe",
                  "Configuração de avatar e identidade visual",
                  "FAQ inicial do template",
                  "Sugestões de integrações selecionadas",
                  "Registro de auditoria completo",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-gray-400 text-sm">
                    <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {!isLoadingOrg && !canCreate && (
              <p className="text-amber-400/90 text-sm bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3">
                Você tem permissão somente leitura. Peça a um administrador ou gestor para criar a IA Filha.
              </p>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/5">
          <button
            onClick={() => step === 1 ? router.push("/dashboard/child-ai-library") : setStep((s) => Math.max(1, s - 1) as WizardStep)}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <ChevronLeft className="w-4 h-4" />
            {step === 1 ? "Voltar ao catálogo" : "Anterior"}
          </button>

          <div className="hidden sm:flex gap-1">
            {steps.map((s) => (
              <div
                key={s.id}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  step === s.id ? "w-6 bg-purple-500" : step > s.id ? "w-1.5 bg-green-500" : "w-1.5 bg-white/10"
                )}
              />
            ))}
          </div>

          {step < 7 ? (
            <button
              onClick={() => setStep((s) => Math.min(7, s + 1) as WizardStep)}
              disabled={!canProceed()}
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-40"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={isGenerating || !canCreate}
              data-testid="generate-child-ai"
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-70"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Gerando IA...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Gerar IA Filha
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PreviewPanel({
  form,
  template,
  showAvatar,
  large,
  avatarId,
}: {
  form: {
    name: string;
    primaryColor: string;
    accentColor: string;
    personalityId: string;
  };
  template: ChildAILibraryTemplate;
  showAvatar?: boolean;
  large?: boolean;
  avatarId?: string;
}) {
  const personality = PERSONALITY_PRESETS.find((p) => p.id === form.personalityId);
  const avatarPreset = avatarId ? getAvatarPreset(avatarId) : null;

  return (
    <div className={cn(
      "bg-white/3 rounded-xl border border-white/5 flex items-center gap-4",
      large ? "p-6" : "p-4"
    )}>
      {showAvatar ? (
        <ChildAIAvatar
          primaryColor={form.primaryColor}
          accentColor={form.accentColor}
          aiName={form.name}
          size={large ? "lg" : "md"}
          avatarType={avatarPreset?.avatarType}
          avatarConfig={avatarPreset?.config}
        />
      ) : (
        <div
          className={cn(
            "rounded-xl flex items-center justify-center text-white font-bold shrink-0",
            large ? "w-16 h-16 text-2xl" : "w-12 h-12 text-xl"
          )}
          style={{ background: form.primaryColor }}
        >
          {form.name?.[0] ?? template.icon}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-white font-semibold truncate">{form.name || "Nome da IA"}</span>
          <Eye className="w-3.5 h-3.5 text-gray-600 shrink-0" />
        </div>
        <p className="text-gray-500 text-xs truncate">{template.segment}</p>
        <div className="flex gap-2 mt-1.5">
          <span
            className="text-[10px] px-2 py-0.5 rounded-full"
            style={{ background: `${form.primaryColor}30`, color: form.primaryColor }}
          >
            {personality?.label ?? "Personalidade"}
          </span>
          <span
            className="text-[10px] px-2 py-0.5 rounded-full"
            style={{ background: `${form.accentColor}20`, color: form.accentColor }}
          >
            {template.name}
          </span>
        </div>
      </div>
    </div>
  );
}
