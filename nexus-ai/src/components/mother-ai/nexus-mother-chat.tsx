"use client";

import { useEffect, useRef, useState } from "react";
import { BrainCircuit, Loader2, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useWeather } from "@/contexts/weather-context";
import { WidgetContainer } from "@/components/widgets/WidgetContainer";
import {
  resolveMotherScreenFromText,
  parseWeatherWidgetData,
} from "@/lib/mother-screens/commands";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

type QuickAction = {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
};

type NexusMotherChatProps = {
  motherPersona: string;
  emptyTitle?: string;
  emptySubtitle?: string;
  quickActions?: QuickAction[];
  inputPlaceholder?: string;
  footerNote?: string;
  className?: string;
};

export function NexusMotherChat({
  motherPersona,
  emptyTitle = "Bom dia, Superadministrador.",
  emptySubtitle = "A plataforma está operando nominalmente. Como posso auxiliar na estratégia e gestão hoje?",
  quickActions = [],
  inputPlaceholder = "Digite um comando, solicite um relatório ou converse com a Nexus...",
  footerNote = "A IA Mãe pode executar ações na plataforma. Revise comandos críticos antes de confirmar.",
  className,
}: NexusMotherChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [activeWidget, setActiveWidget] = useState<string | null>(null);
  const [widgetData, setWidgetData] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { weather, city } = useWeather();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: text.trim(),
      timestamp: new Date(),
    };

    const history = [...messages, userMessage];
    setMessages(history);
    setInputValue("");
    setIsLoading(true);

    const resolved = resolveMotherScreenFromText(text);
    if (resolved) {
      const data =
        resolved.screenId === "weather"
          ? parseWeatherWidgetData(text, city || "São Paulo, SP")
          : resolved.data;
      setActiveWidget(resolved.screenId);
      setWidgetData(data);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: `Aqui está o painel de ${resolved.screen.name} na sua tela.`,
          timestamp: new Date(),
        },
      ]);
      setIsLoading(false);
      return;
    }

    if (/fechar painel|fechar clima|fechar widget|fechar janela|tirar clima|esconder/i.test(text)) {
      setActiveWidget(null);
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "assistant",
            content: "Painel fechado com sucesso.",
            timestamp: new Date()
          }
        ]);
        setIsLoading(false);
      }, 300);
      return;
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          aiId: "mother",
          mode: "simulation",
          conversationId,
          motherPersona,
          weather: weather
            ? {
                city: weather.city,
                temp: weather.temp,
                feelsLike: weather.feelsLike,
                condition: weather.condition,
                description: weather.description,
                humidity: weather.humidity,
                windSpeed: weather.windSpeed,
              }
            : { city },
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error ?? "Erro ao conversar com a IA Mãe.");
      }

      const convId = response.headers.get("X-Conversation-Id");
      if (convId) setConversationId(convId);

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (!chunk) continue;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessage.id ? { ...m, content: m.content + chunk } : m
            )
          );
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro no chat.");
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col flex-1 min-h-0", className)}>
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {!activeWidget && (
          <ScrollArea className="flex-1 p-4 md:p-6" ref={scrollRef}>
            {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center pt-20">
            <div className="h-20 w-20 rounded-full bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20 shadow-[0_0_30px_rgba(79,70,229,0.2)]">
              <BrainCircuit className="h-10 w-10 text-indigo-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-100 mb-2">{emptyTitle}</h2>
            <p className="text-slate-400 mb-8 max-w-md text-center">{emptySubtitle}</p>

            {quickActions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                {quickActions.map((action) => {
                  const Icon = action.icon ?? BrainCircuit;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => sendMessage(action.label)}
                      disabled={isLoading}
                      className="flex items-center gap-3 p-4 rounded-xl border border-slate-800 bg-slate-900/40 hover:bg-slate-800 hover:border-indigo-500/50 transition-all text-left group disabled:opacity-50"
                    >
                      <div className="p-2 rounded-lg bg-slate-950 group-hover:bg-indigo-500/20 transition-colors">
                        <Icon className="h-4 w-4 text-indigo-400" />
                      </div>
                      <span className="text-sm font-medium text-slate-300 group-hover:text-slate-100 transition-colors">
                        {action.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 max-w-4xl mx-auto pb-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn("flex gap-4", msg.role === "user" ? "justify-end" : "justify-start")}
              >
                {msg.role === "assistant" && (
                  <div className="h-8 w-8 shrink-0 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mt-1">
                    <BrainCircuit className="h-4 w-4 text-indigo-400" />
                  </div>
                )}

                <div
                  className={cn(
                    "px-4 py-3 rounded-2xl max-w-[85%] text-sm shadow-sm whitespace-pre-wrap",
                    msg.role === "user"
                      ? "bg-indigo-600 text-white rounded-tr-sm"
                      : "bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-sm leading-relaxed"
                  )}
                >
                  {msg.content || (isLoading ? "..." : "")}
                </div>

                {msg.role === "user" && (
                  <div className="h-8 w-8 shrink-0 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mt-1">
                    <User className="h-4 w-4 text-slate-400" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex gap-4 justify-start">
                <div className="h-8 w-8 shrink-0 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                  <BrainCircuit className="h-4 w-4 text-indigo-400" />
                </div>
                <div className="px-4 py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 rounded-tl-sm flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processando...
                </div>
              </div>
            )}
          </div>
        )}
        </ScrollArea>
        )}
        {activeWidget && (
          <div className="flex-1 min-h-0 bg-[#0A0F1C] overflow-y-auto">
            <WidgetContainer
              widgetId={activeWidget}
              data={widgetData}
              onClose={() => setActiveWidget(null)}
              fullScreen={true}
            />
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-950/80 backdrop-blur-md border-t border-slate-800/50">
        <div className="max-w-4xl mx-auto relative flex flex-col gap-4">
          

          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(inputValue);
              }
            }}
            placeholder={inputPlaceholder}
            disabled={isLoading}
            className="w-full bg-slate-900/80 border-slate-700 text-slate-100 pr-12 py-6 rounded-xl shadow-inner focus-visible:ring-indigo-500"
          />
          <div className="absolute right-2 top-2">
            <Button
              onClick={() => sendMessage(inputValue)}
              disabled={!inputValue.trim() || isLoading}
              size="icon"
              className={cn(
                "transition-all",
                inputValue.trim()
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                  : "bg-slate-800 text-slate-500"
              )}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {footerNote && (
          <div className="text-center mt-2 text-[10px] text-slate-500 max-w-4xl mx-auto">{footerNote}</div>
        )}
      </div>
    </div>
  );
}
