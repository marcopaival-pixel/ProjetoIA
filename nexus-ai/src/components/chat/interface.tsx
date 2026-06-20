"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send,
  Brain,
  Loader2,
  RefreshCw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  X,
  StopCircle,
  FlaskConical,
  Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { resolveSpeechText } from "@/lib/voice/speech-preprocessor";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

type ChatMode = "simulation" | "production";

const DONT_KNOW_PHRASES = [
  "não tenho informações",
  "não possuo conhecimento",
  "não sei ao certo",
  "não tenho certeza",
  "não encontrei",
  "não tenho essa informação",
  "não consigo responder",
];

function detectsDontKnow(text: string): boolean {
  const lower = text.toLowerCase();
  return DONT_KNOW_PHRASES.some((phrase) => lower.includes(phrase));
}

export function ChatInterface() {
  const { activeChildAI, can } = useChildrenAi();
  const [mode, setMode] = useState<ChatMode>("simulation");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [teachPanel, setTeachPanel] = useState<{ messageId: string; question: string } | null>(null);
  const [teachForm, setTeachForm] = useState({ title: "", content: "", category: "Geral" });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const greeting =
    (activeChildAI?.config as Record<string, unknown>)?.greeting as string | undefined;

  const resetChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    if (activeChildAI) {
      const welcome: Message = {
        id: "welcome",
        role: "assistant",
        content:
          greeting ??
          `Olá! Sou a ${activeChildAI.name}. Como posso ajudar você hoje?`,
        timestamp: new Date(),
      };
      setMessages([welcome]);
    }
  }, [activeChildAI, greeting]);

  useEffect(() => {
    resetChat();
  }, [resetChat, mode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !activeChildAI) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    const history = [...messages.filter((m) => m.id !== "welcome"), userMessage];
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          childAIId: activeChildAI.id,
          mode,
          conversationId,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error ?? "Erro na resposta");
      }

      const convId = response.headers.get("X-Conversation-Id");
      if (convId) setConversationId(convId);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (chunk) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMessage.id
                  ? { ...m, content: m.content + chunk }
                  : m
              )
            );
          }
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao comunicar com a IA.");
    } finally {
      setIsLoading(false);
    }
  };

  const submitTeach = async () => {
    if (!teachForm.content.trim() || !activeChildAI) return;
    const res = await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: teachForm.title || "Resposta ensinada",
        content: teachForm.content,
        category: teachForm.category,
        source: "SUPERVISED",
        priority: "HIGH",
        childAIId: activeChildAI.id,
      }),
    });
    if (res.ok) {
      toast.success("Resposta salva! Aguardando consolidação na memória.");
      setTeachPanel(null);
    } else {
      toast.error("Erro ao salvar.");
    }
  };

  const playAudio = async (messageId: string, content: string) => {
    if (playingAudioId === messageId && audioRef.current) {
      audioRef.current.paused ? audioRef.current.play() : audioRef.current.pause();
      if (!audioRef.current.paused) setPlayingAudioId(messageId);
      else setPlayingAudioId(null);
      return;
    }
    setIsAudioLoading(messageId);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: resolveSpeechText(content).speechText,
          aiId: activeChildAI?.slug,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setPlayingAudioId(null);
      audio.play();
      setPlayingAudioId(messageId);
    } catch {
      toast.error("Erro ao gerar áudio");
    } finally {
      setIsAudioLoading(null);
    }
  };

  if (!activeChildAI) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400">Selecione uma IA Filha para iniciar o chat.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Mode bar */}
      <div
        className={cn(
          "px-4 py-2.5 border-b flex items-center justify-between gap-4",
          mode === "simulation"
            ? "bg-amber-500/10 border-amber-500/20"
            : "bg-green-500/10 border-green-500/20"
        )}
      >
        <div className="flex items-center gap-2">
          {mode === "simulation" ? (
            <FlaskConical className="w-4 h-4 text-amber-400" />
          ) : (
            <Radio className="w-4 h-4 text-green-400" />
          )}
          <span className={cn("text-sm font-medium", mode === "simulation" ? "text-amber-300" : "text-green-300")}>
            {mode === "simulation"
              ? "Modo Simulação — testes não afetam produção"
              : "Modo Produção — conversas reais com clientes"}
          </span>
        </div>
        <div className="flex gap-1 bg-black/20 rounded-lg p-1">
          {(["simulation", "production"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-md transition font-medium",
                mode === m
                  ? m === "simulation"
                    ? "bg-amber-500 text-black"
                    : "bg-green-500 text-black"
                  : "text-gray-400 hover:text-white"
              )}
            >
              {m === "simulation" ? "Simulação" : "Produção"}
            </button>
          ))}
        </div>
      </div>

      {/* Header */}
      <div className="h-12 border-b border-white/5 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: activeChildAI.primaryColor }}
          >
            <Brain className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-white text-sm font-medium">{activeChildAI.name}</span>
        </div>
        <button
          onClick={resetChat}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-white/5 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Nova conversa
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn("flex gap-4", message.role === "user" && "flex-row-reverse")}
          >
            {message.role === "assistant" ? (
              <div
                className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center"
                style={{ background: activeChildAI.primaryColor }}
              >
                <Brain className="w-4 h-4 text-white" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-purple-600 flex-shrink-0 flex items-center justify-center text-white text-sm font-bold">
                U
              </div>
            )}
            <div className={cn("flex flex-col gap-1 max-w-[75%]", message.role === "user" && "items-end")}>
              <div
                className={cn(
                  "px-4 py-3 rounded-2xl text-sm leading-relaxed",
                  message.role === "assistant"
                    ? "bg-[#1a1a2e] text-gray-200 rounded-tl-sm"
                    : "bg-purple-600 text-white rounded-tr-sm"
                )}
              >
                {message.content || (
                  <div className="flex items-center gap-1.5 py-1">
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:0.1s]" />
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  </div>
                )}
              </div>
              {message.role === "assistant" && message.content && message.id !== "welcome" && (
                <div className="flex items-center gap-2 px-1">
                  <button
                    onClick={() => navigator.clipboard.writeText(message.content)}
                    className="text-gray-600 hover:text-gray-400 transition"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button className="text-gray-600 hover:text-green-400 transition">
                    <ThumbsUp className="w-3 h-3" />
                  </button>
                  <button className="text-gray-600 hover:text-red-400 transition">
                    <ThumbsDown className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => playAudio(message.id, message.content)}
                    className={cn("transition", playingAudioId === message.id ? "text-purple-400" : "text-gray-600 hover:text-blue-400")}
                  >
                    {isAudioLoading === message.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : playingAudioId === message.id ? (
                      <StopCircle className="w-3 h-3" />
                    ) : (
                      <Volume2 className="w-3 h-3" />
                    )}
                  </button>
                  {can("knowledge:write") && detectsDontKnow(message.content) && (
                    <button
                      onClick={() => {
                        const prevUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
                        setTeachPanel({ messageId: message.id, question: prevUser });
                        setTeachForm({ title: prevUser.slice(0, 80), content: "", category: "Geral" });
                      }}
                      className="flex items-center gap-1 text-xs text-yellow-400 hover:text-yellow-300 bg-yellow-500/10 px-2 py-0.5 rounded-full transition"
                    >
                      <Brain className="w-3 h-3" />
                      Ensinar
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="p-4 border-t border-white/5">
        {teachPanel && can("knowledge:write") && (
          <div className="mb-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-yellow-300 text-sm font-medium flex items-center gap-2">
                <Brain className="w-4 h-4" />
                Aprovação de aprendizado
              </p>
              <button onClick={() => setTeachPanel(null)} className="text-gray-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-gray-400 text-xs">Pergunta: {teachPanel.question}</p>
            <textarea
              value={teachForm.content}
              onChange={(e) => setTeachForm({ ...teachForm, content: e.target.value })}
              placeholder="Digite a resposta correta..."
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none"
            />
            <div className="flex gap-2">
              <button
                onClick={submitTeach}
                disabled={!teachForm.content.trim()}
                className="bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
              >
                Aprovar aprendizado
              </button>
              <button
                onClick={() => setTeachPanel(null)}
                className="text-gray-400 text-xs px-3 py-2 rounded-lg bg-white/5"
              >
                Ignorar
              </button>
            </div>
          </div>
        )}
        <div className="flex items-end gap-3 bg-[#1a1a2e] border border-white/10 rounded-2xl p-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Mensagem para ${activeChildAI.name}...`}
            rows={1}
            className="flex-1 bg-transparent text-white placeholder-gray-500 resize-none focus:outline-none text-sm leading-relaxed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="w-9 h-9 nexus-gradient rounded-xl flex items-center justify-center text-white disabled:opacity-40"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-center text-xs text-gray-600 mt-2">
          {mode === "simulation"
            ? "Modo teste — valide respostas antes de liberar para produção."
            : "Modo produção — conversas reais com seus clientes."}
        </p>
      </div>
    </div>
  );
}
