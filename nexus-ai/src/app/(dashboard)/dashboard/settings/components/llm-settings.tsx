"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Sparkles, Shield, Wifi } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type LlmSettings = {
  llmBillingMode: "PLATFORM" | "BYOK";
  llmProvider: "OPENAI" | "ANTHROPIC" | "GOOGLE" | "OPENROUTER" | null;
  llmModel: string | null;
  llmApiKeyMasked: string | null;
  hasCustomKey: boolean;
  aiCreditsBalance: number;
};

type TestResult = {
  ok: boolean;
  message: string;
  latencyMs?: number;
  model?: string;
};

const PROVIDERS = [
  { id: "OPENAI", label: "OpenAI", defaultModel: "gpt-4o", placeholder: "sk-..." },
  { id: "OPENROUTER", label: "OpenRouter", defaultModel: "openai/gpt-4o", placeholder: "sk-or-..." },
  { id: "ANTHROPIC", label: "Anthropic (Claude)", defaultModel: "claude-sonnet-4-20250514", placeholder: "sk-ant-..." },
  { id: "GOOGLE", label: "Google Gemini", defaultModel: "gemini-2.0-flash", placeholder: "AIza..." },
] as const;

export function LlmSettingsPanel() {
  const [settings, setSettings] = useState<LlmSettings | null>(null);
  const [billingMode, setBillingMode] = useState<"PLATFORM" | "BYOK">("PLATFORM");
  const [provider, setProvider] = useState<string>("OPENAI");
  const [model, setModel] = useState("gpt-4o");
  const [apiKey, setApiKey] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [connectionVerified, setConnectionVerified] = useState(false);

  const selectedProvider = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  useEffect(() => {
    setTestResult(null);
    setConnectionVerified(false);
  }, [billingMode, provider, model, apiKey]);

  useEffect(() => {
    fetch("/api/settings/llm")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LlmSettings | null) => {
        if (data) {
          setSettings(data);
          setBillingMode(data.llmBillingMode);
          setProvider(data.llmProvider ?? "OPENAI");
          setModel(data.llmModel ?? PROVIDERS.find((p) => p.id === (data.llmProvider ?? "OPENAI"))?.defaultModel ?? "gpt-4o");
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleProviderChange = (nextProvider: string) => {
    setProvider(nextProvider);
    const preset = PROVIDERS.find((p) => p.id === nextProvider);
    if (preset) setModel(preset.defaultModel);
  };

  const runConnectionTest = async (): Promise<TestResult> => {
    if (billingMode !== "BYOK") {
      return { ok: true, message: "Modo SaaS — teste de chave não necessário." };
    }

    if (!apiKey && !settings?.hasCustomKey) {
      throw new Error("Informe a chave de API antes de testar.");
    }

    const res = await fetch("/api/settings/llm/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        llmProvider: provider,
        llmModel: model,
        llmApiKey: apiKey || undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok && !data.message) {
      throw new Error(data.error ?? "Falha ao testar conexão.");
    }

    return {
      ok: !!data.ok,
      message: data.message ?? data.error ?? "Falha ao testar conexão.",
      latencyMs: data.latencyMs,
      model: data.model,
    };
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const result = await runConnectionTest();
      setTestResult(result);
      setConnectionVerified(result.ok);
      if (result.ok) toast.success("Conexão verificada com sucesso.");
      else toast.error(result.message);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro ao testar conexão.";
      setTestResult({ ok: false, message });
      setConnectionVerified(false);
      toast.error(message);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (billingMode === "BYOK") {
        const needsFreshTest = !!apiKey || !connectionVerified;
        if (needsFreshTest) {
          const result = await runConnectionTest();
          setTestResult(result);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          setConnectionVerified(true);
        }
      }

      const res = await fetch("/api/settings/llm", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          llmBillingMode: billingMode,
          llmProvider: billingMode === "BYOK" ? provider : null,
          llmModel: model,
          llmApiKey: apiKey || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao salvar.");
        return;
      }

      setSettings((prev) =>
        prev
          ? {
              ...prev,
              llmBillingMode: data.llmBillingMode,
              llmProvider: data.llmProvider,
              llmModel: data.llmModel,
              llmApiKeyMasked: data.llmApiKeyMasked,
              hasCustomKey: data.hasCustomKey,
            }
          : prev
      );
      setApiKey("");
      toast.success("Configurações de IA salvas.");
    } catch {
      toast.error("Erro ao salvar configurações.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <p className="text-gray-500 text-sm">Carregando configurações de IA...</p>;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-xl font-semibold text-white mb-1 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-indigo-400" />
          Consumo de IA
        </h2>
        <p className="text-sm text-gray-400">
          Escolha entre créditos da Paiva Tech ou use sua própria chave (BYOK).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setBillingMode("PLATFORM")}
          className={`rounded-xl border p-4 text-left transition-colors ${
            billingMode === "PLATFORM"
              ? "border-indigo-500 bg-indigo-500/10"
              : "border-white/10 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2 text-white font-medium mb-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Plano SaaS (Paiva Tech)
          </div>
          <p className="text-sm text-gray-400">
            Usa a infraestrutura da plataforma. Saldo atual:{" "}
            <span className="text-white">{settings?.aiCreditsBalance ?? 0} créditos</span>.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setBillingMode("BYOK")}
          className={`rounded-xl border p-4 text-left transition-colors ${
            billingMode === "BYOK"
              ? "border-indigo-500 bg-indigo-500/10"
              : "border-white/10 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2 text-white font-medium mb-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            Bring Your Own Key (BYOK)
          </div>
          <p className="text-sm text-gray-400">
            OpenAI, Claude, Gemini ou OpenRouter com sua própria assinatura.
          </p>
        </button>
      </div>

      {billingMode === "BYOK" && (
        <div className="space-y-4 max-w-lg">
          <div className="space-y-2">
            <label className="text-sm text-gray-300">Provedor</label>
            <select
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value)}
              className="w-full rounded-lg bg-[#0f0f16] border border-white/10 px-3 py-2 text-white"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-gray-300">Modelo</label>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={selectedProvider.defaultModel}
              className="w-full rounded-lg bg-[#0f0f16] border border-white/10 px-3 py-2 text-white"
            />
            <p className="text-xs text-gray-500">
              Sugestão: {selectedProvider.defaultModel}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-gray-300">Chave de API</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                settings?.hasCustomKey
                  ? "•••••••• (deixe vazio para manter)"
                  : selectedProvider.placeholder
              }
              className="w-full rounded-lg bg-[#0f0f16] border border-white/10 px-3 py-2 text-white"
            />
            {settings?.llmApiKeyMasked && (
              <p className="text-xs text-gray-500">Chave atual: {settings.llmApiKeyMasked}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleTest}
              disabled={isTesting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-sm text-white hover:bg-white/5 disabled:opacity-50"
            >
              {isTesting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : connectionVerified ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <Wifi className="w-4 h-4" />
              )}
              {isTesting ? "Testando..." : "Testar conexão"}
            </button>
          </div>

          {testResult && (
            <div
              className={cn(
                "rounded-lg border px-3 py-2 text-sm",
                testResult.ok
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/20 bg-red-500/10 text-red-300"
              )}
            >
              {testResult.message}
              {testResult.latencyMs ? ` (${testResult.latencyMs}ms)` : ""}
            </div>
          )}

          {(provider === "ANTHROPIC" || provider === "GOOGLE") && (
            <p className="text-xs text-amber-400/90 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2">
              Chat usa sua chave. Busca semântica (RAG e memórias) continua com embeddings OpenAI da plataforma
              (<code className="text-amber-200">text-embedding-3-small</code>).
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || isTesting}
          className="px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium disabled:opacity-50"
        >
          {isSaving ? "Salvando..." : "Salvar configurações"}
        </button>
      </div>
    </div>
  );
}
