"use client";

import { useEffect, useState } from "react";
import { Brain, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { cn } from "@/lib/utils";

const AVATAR_TYPES = [
  { value: "SPHERE", label: "Esfera" },
  { value: "AVATAR_2D", label: "Avatar 2D" },
  { value: "AVATAR_3D", label: "Avatar 3D" },
];

const TONE_PRESETS = [
  "Profissional e amigável",
  "Formal e técnico",
  "Casual e descontraído",
  "Empático e acolhedor",
  "Direto e objetivo",
];

export function AIIdentitySettings() {
  const { activeChildAI, can, refreshAIs } = useChildrenAi();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    personality: "",
    tone: "",
    primaryColor: "#6366f1",
    greeting: "",
    avatarType: "SPHERE",
  });

  const canEdit = can("ai:configure");

  useEffect(() => {
    if (!activeChildAI) return;

    const config = activeChildAI.config as Record<string, unknown> | null;
    setForm({
      name: activeChildAI.name ?? "",
      personality: activeChildAI.personality ?? "",
      tone: activeChildAI.tone ?? "",
      primaryColor: activeChildAI.primaryColor ?? "#6366f1",
      greeting: (config?.greeting as string) ?? "",
      avatarType: activeChildAI.avatarType ?? "SPHERE",
    });
  }, [activeChildAI]);

  const handleSave = async () => {
    if (!activeChildAI || !canEdit) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/child-ai/${activeChildAI.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro ao salvar");
      }

      toast.success("Identidade da IA atualizada!");
      await refreshAIs();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  if (!activeChildAI) {
    return (
      <div className="text-center py-12">
        <Brain className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Nenhuma IA Filha selecionada.</p>
        <p className="text-gray-500 text-sm mt-2">Crie uma IA Filha para configurar sua identidade.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-white font-semibold text-lg mb-1">Identidade da IA</h3>
        <p className="text-gray-400 text-sm">
          Configure como sua IA Filha se apresenta e se comunica com seus clientes.
        </p>
      </div>

      {/* Preview */}
      <div
        className="rounded-xl p-5 border border-white/10"
        style={{ background: `linear-gradient(135deg, ${form.primaryColor}22, transparent)` }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl"
            style={{ background: form.primaryColor }}
          >
            {form.name[0] ?? "A"}
          </div>
          <div>
            <p className="text-white font-semibold text-lg">{form.name || "Nome da IA"}</p>
            <p className="text-gray-400 text-sm">{form.tone || "Tom de voz"}</p>
          </div>
        </div>
        {form.greeting && (
          <div className="mt-4 p-3 bg-black/20 rounded-lg">
            <p className="text-gray-300 text-sm whitespace-pre-line">{form.greeting}</p>
          </div>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-gray-400 text-sm mb-1.5">Nome da IA</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            disabled={!canEdit}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
            placeholder="Athena Gym AI"
          />
        </div>

        <div>
          <label className="block text-gray-400 text-sm mb-1.5">Cor principal</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.primaryColor}
              onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
              disabled={!canEdit}
              className="w-12 h-10 rounded-lg cursor-pointer disabled:opacity-50"
            />
            <input
              type="text"
              value={form.primaryColor}
              onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
              disabled={!canEdit}
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-gray-400 text-sm mb-1.5">Tipo de avatar</label>
          <select
            data-testid="avatar-type-select"
            value={form.avatarType}
            onChange={(e) => setForm((f) => ({ ...f, avatarType: e.target.value }))}
            disabled={!canEdit}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
          >
            {AVATAR_TYPES.map((t) => (
              <option key={t.value} value={t.value} className="bg-[#1a1a2e]">
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-gray-400 text-sm mb-1.5">Personalidade</label>
          <textarea
            value={form.personality}
            onChange={(e) => setForm((f) => ({ ...f, personality: e.target.value }))}
            disabled={!canEdit}
            rows={3}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50 resize-none"
            placeholder="Descreva a personalidade da sua IA..."
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-gray-400 text-sm mb-1.5">Tom de voz</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {TONE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => canEdit && setForm((f) => ({ ...f, tone: preset }))}
                disabled={!canEdit}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs transition border",
                  form.tone === preset
                    ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                    : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
                )}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={form.tone}
            onChange={(e) => setForm((f) => ({ ...f, tone: e.target.value }))}
            disabled={!canEdit}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
            placeholder="Profissional e amigável"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-gray-400 text-sm mb-1.5">Saudação inicial</label>
          <textarea
            value={form.greeting}
            onChange={(e) => setForm((f) => ({ ...f, greeting: e.target.value }))}
            disabled={!canEdit}
            rows={3}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50 disabled:opacity-50 resize-none"
            placeholder={"Olá, sou a Athena Gym AI.\nComo posso ajudar você hoje?"}
          />
        </div>
      </div>

      {canEdit ? (
        <button
          data-testid="save-ai-identity"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar identidade
        </button>
      ) : (
        <p className="text-gray-500 text-sm">Você tem permissão somente leitura para esta seção.</p>
      )}
    </div>
  );
}
