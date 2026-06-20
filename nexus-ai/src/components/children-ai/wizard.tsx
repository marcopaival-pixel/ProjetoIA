"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  Loader2,
  Brain,
  Palette,
  Volume2,
  Globe,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Step = 1 | 2 | 3 | 4 | 5;

const steps = [
  { id: 1, label: "Identidade", icon: Brain },
  { id: 2, label: "Objetivo", icon: Target },
  { id: 3, label: "Personalidade", icon: Sparkles },
  { id: 4, label: "Aparência", icon: Palette },
  { id: 5, label: "Revisar", icon: CheckCircle },
];

const segments = [
  "Academia & Fitness", "Saúde & Clínicas", "Educação & Escolas",
  "Imóveis", "E-commerce & Varejo", "Restaurantes & Delivery",
  "Jurídico", "Financeiro", "Tecnologia", "RH & Recrutamento",
  "Turismo & Hospedagem", "Automotivo", "Outro",
];

const personalities = [
  { id: "professional", label: "Profissional", desc: "Formal, preciso e técnico" },
  { id: "friendly", label: "Amigável", desc: "Caloroso, acessível e empático" },
  { id: "motivating", label: "Motivador", desc: "Enérgico, positivo e inspirador" },
  { id: "expert", label: "Especialista", desc: "Autoritativo, detalhista e confiável" },
  { id: "casual", label: "Casual", desc: "Descontraído, moderno e próximo" },
  { id: "educator", label: "Educador", desc: "Didático, paciente e claro" },
];

const avatarTypes = [
  { id: "SPHERE", label: "Esfera AI", desc: "Esfera animada com partículas" },
  { id: "AVATAR_2D", label: "Avatar 2D", desc: "Personagem 2D animado" },
  { id: "AVATAR_3D", label: "Avatar 3D", desc: "Avatar 3D interativo (Em breve)" },
];

const colors = [
  "#6366f1", "#8b5cf6", "#a855f7", "#0ea5e9",
  "#10b981", "#f59e0b", "#ef4444", "#f97316",
  "#64748b", "#ec4899",
];

const languages = [
  { code: "pt-BR", label: "Português (BR)" },
  { code: "en-US", label: "English (US)" },
  { code: "es-ES", label: "Español" },
  { code: "fr-FR", label: "Français" },
];

export function NewChildAIWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    segment: "",
    language: "pt-BR",
    objective: "",
    personality: "friendly",
    customPersonality: "",
    avatarType: "SPHERE",
    primaryColor: "#6366f1",
    voiceId: "",
    model: "gpt-4o",
  });

  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const canProceed = () => {
    if (step === 1) return form.name.trim().length >= 2 && form.segment;
    if (step === 2) return form.objective.trim().length >= 20;
    if (step === 3) return form.personality;
    if (step === 4) return form.avatarType && form.primaryColor;
    return true;
  };

  const handleCreate = async () => {
    setIsGenerating(true);
    await new Promise((r) => setTimeout(r, 2500));
    setIsGenerating(false);
    toast.success(`${form.name} criada com sucesso!`);
    router.push("/dashboard/children-ai");
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Steps indicator */}
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                  step > s.id
                    ? "bg-green-500 text-white"
                    : step === s.id
                    ? "nexus-gradient text-white"
                    : "bg-white/5 text-gray-500"
                )}
              >
                {step > s.id ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <s.icon className="w-4 h-4" />
                )}
              </div>
              <span
                className={cn(
                  "text-xs mt-1.5 font-medium",
                  step === s.id ? "text-purple-400" : "text-gray-600"
                )}
              >
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  "h-px flex-1 mx-2 mt-[-10px] transition-all",
                  step > s.id ? "bg-green-500" : "bg-white/10"
                )}
                style={{ width: "40px" }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-8">
        {/* Step 1 — Identity */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Identidade da IA</h2>
              <p className="text-gray-400 text-sm">Defina o nome e o segmento desta IA Filha</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Nome da IA *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Ex: Academy AI, Clinic AI, Support AI..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Segmento *</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {segments.map((seg) => (
                  <button
                    key={seg}
                    onClick={() => update("segment", seg)}
                    className={cn(
                      "text-sm px-3 py-2 rounded-lg border text-left transition",
                      form.segment === seg
                        ? "border-purple-500 bg-purple-500/10 text-purple-300"
                        : "border-white/5 text-gray-400 hover:border-white/20 hover:text-white"
                    )}
                  >
                    {seg}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Idioma</label>
              <select
                value={form.language}
                onChange={(e) => update("language", e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#1a1a2e]">
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Step 2 — Objective */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Objetivo da IA</h2>
              <p className="text-gray-400 text-sm">Descreva o que esta IA deve fazer e para quem</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Objetivo Principal *</label>
              <textarea
                value={form.objective}
                onChange={(e) => update("objective", e.target.value)}
                rows={5}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                placeholder="Ex: Auxiliar alunos e professores da academia com dúvidas sobre treinos, nutrição, agendamentos e motivação. Também pode ajudar com informações sobre planos, horários e eventos."
              />
              <p className="text-gray-600 text-xs mt-1.5">
                {form.objective.length} / 500 caracteres (mínimo 20)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Modelo de IA</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "gpt-4o", name: "GPT-4o", desc: "Mais capaz", badge: "Recomendado" },
                  { id: "gpt-4o-mini", name: "GPT-4o Mini", desc: "Mais econômico", badge: "Econômico" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => update("model", m.id)}
                    className={cn(
                      "p-3 rounded-xl border text-left transition",
                      form.model === m.id
                        ? "border-purple-500 bg-purple-500/10"
                        : "border-white/5 hover:border-white/20"
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white text-sm font-medium">{m.name}</span>
                      <span className="text-xs bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded">
                        {m.badge}
                      </span>
                    </div>
                    <p className="text-gray-500 text-xs">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3 — Personality */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Personalidade</h2>
              <p className="text-gray-400 text-sm">Como esta IA deve se comunicar com os usuários?</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {personalities.map((p) => (
                <button
                  key={p.id}
                  onClick={() => update("personality", p.id)}
                  className={cn(
                    "p-4 rounded-xl border text-left transition",
                    form.personality === p.id
                      ? "border-purple-500 bg-purple-500/10"
                      : "border-white/5 hover:border-white/20"
                  )}
                >
                  <div className="text-white font-medium text-sm mb-0.5">{p.label}</div>
                  <div className="text-gray-500 text-xs">{p.desc}</div>
                </button>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Personalidade Customizada (opcional)
              </label>
              <textarea
                value={form.customPersonality}
                onChange={(e) => update("customPersonality", e.target.value)}
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                placeholder="Adicione instruções específicas sobre como a IA deve se comportar..."
              />
            </div>
          </div>
        )}

        {/* Step 4 — Appearance */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Aparência</h2>
              <p className="text-gray-400 text-sm">Personalize o visual da sua IA</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tipo de Avatar</label>
              <div className="grid grid-cols-3 gap-3">
                {avatarTypes.map((av) => (
                  <button
                    key={av.id}
                    onClick={() => av.id !== "AVATAR_3D" && update("avatarType", av.id)}
                    disabled={av.id === "AVATAR_3D"}
                    className={cn(
                      "p-4 rounded-xl border text-center transition",
                      form.avatarType === av.id
                        ? "border-purple-500 bg-purple-500/10"
                        : "border-white/5 hover:border-white/20",
                      av.id === "AVATAR_3D" && "opacity-40 cursor-not-allowed"
                    )}
                  >
                    <div className="text-white font-medium text-sm mb-0.5">{av.label}</div>
                    <div className="text-gray-500 text-xs">{av.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Cor Principal</label>
              <div className="flex gap-2 flex-wrap">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => update("primaryColor", color)}
                    className={cn(
                      "w-8 h-8 rounded-lg transition-all",
                      form.primaryColor === color ? "ring-2 ring-white ring-offset-2 ring-offset-[#0d0d14] scale-110" : "hover:scale-105"
                    )}
                    style={{ background: color }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="bg-white/3 rounded-xl p-5 flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-2xl sphere-animate"
                style={{ background: form.primaryColor }}
              >
                {form.name?.[0] ?? "A"}
              </div>
              <div>
                <div className="text-white font-semibold">{form.name || "Nome da IA"}</div>
                <div className="text-gray-500 text-sm">{form.segment || "Segmento"}</div>
                <div
                  className="text-xs px-2 py-0.5 rounded-full mt-1 w-fit"
                  style={{ background: `${form.primaryColor}30`, color: form.primaryColor }}
                >
                  {personalities.find((p) => p.id === form.personality)?.label}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 5 — Review */}
        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Revisar e Criar</h2>
              <p className="text-gray-400 text-sm">Confirme as informações antes de criar sua IA</p>
            </div>

            <div className="space-y-3">
              {[
                { label: "Nome", value: form.name },
                { label: "Segmento", value: form.segment },
                { label: "Idioma", value: languages.find((l) => l.code === form.language)?.label },
                { label: "Modelo", value: form.model },
                { label: "Personalidade", value: personalities.find((p) => p.id === form.personality)?.label },
                { label: "Avatar", value: avatarTypes.find((a) => a.id === form.avatarType)?.label },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <span className="text-gray-500 text-sm">{item.label}</span>
                  <span className="text-white text-sm font-medium">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span className="text-purple-300 font-medium text-sm">Sua IA irá gerar automaticamente:</span>
              </div>
              <ul className="space-y-1">
                {["Prompt base otimizado", "Configuração inicial", "FAQ com 10 perguntas frequentes", "Sugestões de integrações", "Dashboard específico"].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-gray-400 text-sm">
                    <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/5">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1) as Step)}
            disabled={step === 1}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          <div className="flex gap-1.5">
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

          {step < 5 ? (
            <button
              onClick={() => setStep((s) => Math.min(5, s + 1) as Step)}
              disabled={!canProceed()}
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-40"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={isGenerating}
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-70"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Criando com IA...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Criar IA Filha
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
