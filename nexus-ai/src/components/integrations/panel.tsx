"use client";

import { useState, useEffect, useCallback } from "react";
import { CheckCircle, Plus, Zap, Loader2, X, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";

const INTEGRATION_CATALOG = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    description: "Conecte sua IA ao WhatsApp Business API.",
    icon: "💬",
    color: "#25d366",
    category: "Mensageria",
    popular: true,
    configFields: [
      { key: "phoneNumberId", label: "Phone Number ID", placeholder: "ID do número WhatsApp" },
      { key: "accessToken", label: "Access Token", placeholder: "Token da Meta API" },
      { key: "notifyPhone", label: "Número para alertas", placeholder: "5511999999999 (DDI + DDD)" },
    ],
  },
  {
    id: "instagram",
    name: "Instagram",
    description: "Responda DMs e comentários automaticamente.",
    icon: "📸",
    color: "#e4405f",
    category: "Redes Sociais",
    popular: false,
    configFields: [{ key: "pageId", label: "Page ID", placeholder: "ID da página" }],
  },
  {
    id: "facebook",
    name: "Facebook Messenger",
    description: "Chatbot para Messenger com rich messages.",
    icon: "📘",
    color: "#1877f2",
    category: "Redes Sociais",
    popular: false,
    configFields: [{ key: "pageId", label: "Page ID", placeholder: "ID da página" }],
  },
  {
    id: "widget",
    name: "Site Widget",
    description: "Chat flutuante para qualquer site.",
    icon: "🖥️",
    color: "#6366f1",
    category: "Web",
    popular: true,
    configFields: [{ key: "domain", label: "Domínio", placeholder: "seusite.com.br" }],
  },
  {
    id: "crm",
    name: "CRM",
    description: "Conecte com seu CRM via API (HubSpot, Pipedrive, etc).",
    icon: "📊",
    color: "#f97316",
    category: "CRM",
    popular: true,
    configFields: [
      { key: "provider", label: "Provedor", placeholder: "HubSpot, Pipedrive..." },
      { key: "apiUrl", label: "URL da API", placeholder: "https://api.crm.com" },
    ],
  },
  {
    id: "rest_api",
    name: "API REST",
    description: "Integre qualquer sistema via API com autenticação por chave.",
    icon: "⚡",
    color: "#f59e0b",
    category: "Desenvolvedor",
    popular: true,
    configFields: [],
  },
  {
    id: "webhook",
    name: "Webhooks",
    description: "Receba eventos em tempo real em seu endpoint.",
    icon: "🔗",
    color: "#8b5cf6",
    category: "Desenvolvedor",
    popular: false,
    configFields: [
      { key: "url", label: "URL do Webhook", placeholder: "https://seu-servidor.com/webhook" },
      { key: "secret", label: "Secret (opcional)", placeholder: "chave-secreta" },
    ],
  },
  {
    id: "telegram",
    name: "Telegram",
    description: "Bot no Telegram para atendimento automático.",
    icon: "✈️",
    color: "#0088cc",
    category: "Mensageria",
    popular: false,
    configFields: [{ key: "botToken", label: "Bot Token", placeholder: "Token do BotFather" }],
  },
];

const categories = ["Todos", "Mensageria", "Redes Sociais", "Web", "CRM", "Desenvolvedor"];

type ConnectedIntegration = {
  id: string;
  panelId: string;
  name: string;
  config: Record<string, unknown>;
  isActive: boolean;
};

export function IntegrationsPanel() {
  const { activeChildAI, can } = useChildrenAi();
  const [category, setCategory] = useState("Todos");
  const [connected, setConnected] = useState<ConnectedIntegration[]>([]);
  const [stats, setStats] = useState({ totalMessages: 0, byChannel: [] as { channel: string; count: number }[] });
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [configModal, setConfigModal] = useState<(typeof INTEGRATION_CATALOG)[0] | null>(null);
  const [configForm, setConfigForm] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/integrations");
      if (res.ok) {
        const data = await res.json();
        setConnected(data.integrations ?? []);
        setStats(data.stats ?? { totalMessages: 0, byChannel: [] });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isConnected = (panelId: string) =>
    connected.some((c) => c.panelId === panelId && c.isActive);

  const getConnected = (panelId: string) =>
    connected.find((c) => c.panelId === panelId);

  const handleConnect = async (item: (typeof INTEGRATION_CATALOG)[0]) => {
    if (!can("integrations:write")) {
      toast.error("Sem permissão para conectar integrações.");
      return;
    }
    if (item.configFields.length > 0) {
      setConfigModal(item);
      setConfigForm({});
      return;
    }
    await doConnect(item.id, {});
  };

  const doConnect = async (panelId: string, config: Record<string, string>) => {
    setConnecting(panelId);
    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          panelId,
          name: INTEGRATION_CATALOG.find((i) => i.id === panelId)?.name ?? panelId,
          config,
          childAIId: activeChildAI?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Integração conectada!");
      setConfigModal(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao conectar.");
    } finally {
      setConnecting(null);
    }
  };

  const disconnect = async (integrationId: string) => {
    if (!confirm("Desconectar esta integração?")) return;
    try {
      const res = await fetch(`/api/integrations?id=${integrationId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Integração desconectada.");
      load();
    } catch {
      toast.error("Erro ao desconectar.");
    }
  };

  const filtered = INTEGRATION_CATALOG.filter(
    (i) => category === "Todos" || i.category === category
  );

  const widgetIntegration = getConnected("widget");
  const apiIntegration = getConnected("rest_api") ?? getConnected("crm");

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Integrações</h2>
          <p className="text-gray-400 mt-1">Conecte {activeChildAI?.name ?? "sua IA"} a canais externos</p>
        </div>
        <span className="text-sm text-gray-400">
          {connected.filter((c) => c.isActive).length} ativa(s)
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Mensagens totais", value: stats.totalMessages, color: "text-green-400" },
          { label: "Canal Web", value: stats.byChannel.find((c) => c.channel === "WEB")?.count ?? 0, color: "text-blue-400" },
          { label: "WhatsApp", value: stats.byChannel.find((c) => c.channel === "WHATSAPP")?.count ?? 0, color: "text-green-400" },
          { label: "Integrações", value: connected.length, color: "text-purple-400" },
        ].map((s) => (
          <div key={s.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
            <div className={cn("text-2xl font-bold", s.color)}>{s.value}</div>
            <div className="text-gray-500 text-xs mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "text-sm px-4 py-2 rounded-lg transition",
              category === cat ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((integration) => {
          const connectedItem = getConnected(integration.id);
          const active = isConnected(integration.id);

          return (
            <div
              key={integration.id}
              className={cn(
                "bg-[#0d0d14] border rounded-xl p-5 transition",
                active ? "border-green-500/30" : "border-white/5 hover:border-purple-500/30"
              )}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                    style={{ background: `${integration.color}20` }}
                  >
                    {integration.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-white font-semibold">{integration.name}</h3>
                      {integration.popular && (
                        <span className="text-xs bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded">Popular</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500">{integration.category}</span>
                  </div>
                </div>
                {active && <CheckCircle className="w-5 h-5 text-green-400" />}
              </div>

              <p className="text-gray-400 text-sm mb-4">{integration.description}</p>

              <div className="flex gap-2">
                {active && connectedItem ? (
                  <>
                    <button
                      onClick={() => disconnect(connectedItem.id)}
                      className="flex-1 text-xs text-red-400 hover:bg-red-500/10 py-2 rounded-lg transition"
                    >
                      Desconectar
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleConnect(integration)}
                    disabled={connecting === integration.id}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium nexus-gradient text-white disabled:opacity-70"
                  >
                    {connecting === integration.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        Conectar
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {widgetIntegration && (
        <div className="bg-[#0d0d14] border border-green-500/20 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-green-400" />
            <h3 className="text-white font-semibold text-sm">Widget do Site — Código de instalação</h3>
          </div>
          <pre className="bg-black/40 rounded-lg p-4 text-green-400 text-xs overflow-x-auto font-mono">
{`<script>
  window.AssistenteIA = {
    key: "${(widgetIntegration.config as Record<string, string>).widgetKey ?? "sua-chave"}",
    aiId: "${activeChildAI?.slug ?? "sua-ia"}",
    position: "bottom-right",
    primaryColor: "${activeChildAI?.primaryColor ?? "#6366f1"}"
  };
</script>
<script src="https://cdn.seudominio.com/widget.js" async></script>`}
          </pre>
          <button
            onClick={() => {
              navigator.clipboard.writeText(`key: ${(widgetIntegration.config as Record<string, string>).widgetKey}`);
              toast.success("Chave copiada!");
            }}
            className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-white"
          >
            <Copy className="w-3 h-3" /> Copiar chave
          </button>
        </div>
      )}

      {apiIntegration && (
        <div className="bg-[#0d0d14] border border-amber-500/20 rounded-xl p-5">
          <h3 className="text-white font-semibold text-sm mb-2">Chave de API</h3>
          <code className="text-amber-400 text-sm font-mono">
            {(apiIntegration.config as Record<string, string>).apiKey ?? "—"}
          </code>
        </div>
      )}

      {configModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-semibold">Configurar {configModal.name}</h3>
              <button onClick={() => setConfigModal(null)} className="text-gray-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {configModal.configFields.map((field) => (
              <div key={field.key}>
                <label className="text-gray-400 text-xs mb-1 block">{field.label}</label>
                <input
                  value={configForm[field.key] ?? ""}
                  onChange={(e) => setConfigForm({ ...configForm, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                />
              </div>
            ))}
            <button
              onClick={() => doConnect(configModal.id, configForm)}
              disabled={!!connecting}
              className="w-full nexus-gradient text-white py-2.5 rounded-lg text-sm font-medium"
            >
              {connecting ? "Conectando..." : "Conectar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
