"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Mic, MicOff, Volume2, VolumeX, X, Settings } from "lucide-react";
import { AvatarManager } from "./avatar-manager";
import { ChildAIAvatar } from "@/components/children-ai/avatar";
import type { HUDState } from "./hud-avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useAssistantCommands } from "@/hooks/use-assistant-commands";
import { useRouter } from "next/navigation";
import { usePresence } from "@/contexts/presence-context";
import { useVoiceSettings } from "@/contexts/voice-settings-context";
import {
  MicrophoneCaptureSession,
  resolveCaptureProfile,
  extractBestTranscript,
  isTranscriptAccepted,
} from "@/lib/microphone-capture";
import { useUiSettings } from "@/contexts/ui-settings-context";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { buildClientWakeWords } from "@/lib/client-panel";
import { CameraFeed } from "@/components/camera/camera-feed";
import { SmartSummary } from "@/components/presence/smart-summary";
import { PresenceSettingsModal } from "@/components/presence/presence-settings-modal";
import { EnrollmentWizard } from "@/components/presence/enrollment-wizard";
import { useWeather } from "@/contexts/weather-context";
import { WeatherCondition } from "@/lib/weather";
import { extractPartialUiText, prepareTextForSpeech, resolveSpeechText } from "@/lib/voice/speech-preprocessor";
import { buildWakeWordList, stripWakeWords } from "@/lib/voice/wake-word-utils";
import { toggleAvatarMode } from "@/lib/avatar";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface LogStep {
  label: string;
  status: "pending" | "active" | "completed";
}

const getContextualSteps = (query: string, voiceBiometry: boolean, isInvader: boolean = false): LogStep[] => {
  const q = query.toLowerCase().trim();
  const steps: LogStep[] = [];

  if (voiceBiometry) {
    steps.push({
      label: isInvader ? "Biometria: NEGADA (Voz estranha)" : "Biometria: Autorizada (Marco)",
      status: "pending"
    });
  }

  if (isInvader && voiceBiometry) {
    return steps;
  }

  steps.push({ label: "Comando compreendido", status: "pending" });

  if (q.includes("academia") || q.includes("treino")) {
    return [
      ...steps,
      { label: "Consultando Nexus Academia...", status: "pending" },
      { label: "Verificando agenda de treinos...", status: "pending" },
      { label: "Analisando IA Filha Academia...", status: "pending" },
      { label: "Resultado sintetizado", status: "pending" }
    ];
  }
  if (
    q.includes("agenda") ||
    q.includes("compromisso") ||
    q.includes("calendario") ||
    q.includes("calendário") ||
    q.includes("tarefa")
  ) {
    return [
      ...steps,
      { label: "Acessando calendário Nexus...", status: "pending" },
      { label: "Buscando tarefas pendentes...", status: "pending" },
      { label: "Consolidando agenda do dia...", status: "pending" },
      { label: "Resultado sintetizado", status: "pending" }
    ];
  }
  if (
    q.includes("cliente") ||
    q.includes("vendas") ||
    q.includes("lead") ||
    q.includes("faturamento") ||
    q.includes("novos")
  ) {
    return [
      ...steps,
      { label: "Acessando CRM corporativo...", status: "pending" },
      { label: "Buscando novos clientes de hoje...", status: "pending" },
      { label: "Calculando métricas de conversão...", status: "pending" },
      { label: "Resultado sintetizado", status: "pending" }
    ];
  }
  return [
    ...steps,
    { label: "Processando intenção...", status: "pending" },
    { label: "Consultando base de conhecimento...", status: "pending" },
    { label: "Sintetizando resposta estratégica...", status: "pending" },
    { label: "Resultado sintetizado", status: "pending" }
  ];
};

const isSelfTriggering = (capturedText: string, currentTtsText: string): boolean => {
  if (!currentTtsText) return false;
  const cleanCaptured = capturedText.toLowerCase().trim();
  const cleanTts = currentTtsText.toLowerCase().trim();

  // If captured text is inside the TTS text or vice-versa
  if (cleanTts.includes(cleanCaptured) || cleanCaptured.includes(cleanTts)) {
    return true;
  }

  // Overlap check
  const wordsCaptured = cleanCaptured.split(/\s+/).filter(w => w.length > 2);
  if (wordsCaptured.length === 0) return false;

  let matchCount = 0;
  for (const word of wordsCaptured) {
    if (cleanTts.includes(word)) {
      matchCount++;
    }
  }

  const ratio = matchCount / wordsCaptured.length;
  return ratio > 0.4;
};

interface FullScreenAssistantProps {
  aiName?: string;
  primaryColor?: string;
  accentColor?: string;
  aiId?: string;
  childAIId?: string;
  avatarType?: string;
  avatarConfig?: { style?: string; animation?: string } | null;
  chatMode?: "simulation" | "production";
  onClose: () => void;
  isOpen: boolean;
  inline?: boolean;
  initialCommand?: string;
}

export function FullScreenAssistant({
  aiName = "Minha IA",
  primaryColor = "#6366f1",
  accentColor = "#8b5cf6",
  aiId,
  childAIId,
  avatarType,
  avatarConfig,
  chatMode = "simulation",
  onClose,
  isOpen,
  inline = false,
  initialCommand,
}: FullScreenAssistantProps) {
  const [sphereState, setSphereState] = useState<HUDState>("idle");
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentResponse, setCurrentResponse] = useState("");

  const { weather, city } = useWeather();
  const currentCondition = weather?.condition || "sunny";
  const [taskQueue, setTaskQueue] = useState<string[]>([]);
  const [showPresenceSettings, setShowPresenceSettings] = useState(false);
  const [showEnrollment, setShowEnrollment] = useState(false);
  const [isCapturingCommand, setIsCapturingCommand] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [isInterrupted, setIsInterrupted] = useState(false);

  // New States for Visual Reactivity & Telemetry
  const [micLevel, setMicLevel] = useState(0);
  const [currentColor, setCurrentColor] = useState(primaryColor);
  const [lastUserQuery, setLastUserQuery] = useState("");
  const [reasoningSteps, setReasoningSteps] = useState<LogStep[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [criticalPendingCommand, setCriticalPendingCommand] = useState("");
  const [showJarvisDashboard, setShowJarvisDashboard] = useState(true);

  useEffect(() => {
    setCurrentColor(primaryColor);
  }, [primaryColor]);

  // Sync micLevel from MicrophoneCaptureSession
  useEffect(() => {
    if (!isListening) {
      setMicLevel(0);
      return;
    }
    const iv = setInterval(() => {
      if (micCaptureRef.current) {
        setMicLevel(micCaptureRef.current.getAudioLevel());
      }
    }, 50);
    return () => clearInterval(iv);
  }, [isListening]);

  // Handle progressive logs timing
  useEffect(() => {
    const isThinking = sphereState === "thinking";
    if (!isThinking) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (sphereState === "idle" || sphereState === "listening") {
        setElapsedTime(0);
        setReasoningSteps([]);
      }
      return;
    }

    const isInvader = (lastUserQuery || textInput).toLowerCase().includes("invasor");
    const steps = getContextualSteps(lastUserQuery || textInput, settings.ownerVoiceRecognition, isInvader);
    setReasoningSteps(steps.map((s, idx) => (idx === 0 ? { ...s, status: "active" } : s)));
    setElapsedTime(0);

    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedTime(Number(((Date.now() - startTime) / 1000).toFixed(1)));
    }, 100);

    const interval = Math.max(400, Math.min(800, 2500 / steps.length));
    const timeouts: NodeJS.Timeout[] = [];

    steps.forEach((_, index) => {
      if (index === 0) return;
      const timeout = setTimeout(() => {
        setReasoningSteps((prev) => {
          const next = [...prev];
          if (next[index - 1]) next[index - 1]!.status = "completed";
          if (next[index]) next[index]!.status = "active";
          return next;
        });
      }, index * interval);
      timeouts.push(timeout);
    });

    return () => {
      timeouts.forEach(clearTimeout);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [sphereState, lastUserQuery]);

  useEffect(() => {
    if (sphereState === "speaking" || sphereState === "idle") {
      setReasoningSteps((prev) =>
        prev.map((s) => (s.status === "active" ? { ...s, status: "completed" } : s))
      );
    }
  }, [sphereState]);
  
  const { settings, activeUserName, handleFaceDetected, isRecognizing, setActiveSpeaker } = usePresence();
  const { settings: voiceSettings } = useVoiceSettings();
  const { uiSettings, updateUiSettings } = useUiSettings();
  const showWrittenResponse = uiSettings.responseMode !== "voice_only";
  const { summonedAIs } = useChildrenAi();
  const isClientMode = Boolean(childAIId);

  const handleToggleAvatarMode = useCallback(() => {
    if (isClientMode) return;
    updateUiSettings({ avatarMode: toggleAvatarMode(uiSettings.avatarMode) });
  }, [isClientMode, uiSettings.avatarMode, updateUiSettings]);
  const clientWakeWords = isClientMode ? buildClientWakeWords(aiName) : [];

  const recognitionRef = useRef<any>(null);
  const micCaptureRef = useRef<MicrophoneCaptureSession | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const currentTtsTextRef = useRef("");
  const pendingVoiceCommandRef = useRef("");
  const greetedThisSessionRef = useRef(false);
  const sendToAIRef = useRef<(text: string, isVoice?: boolean) => void>(() => {});

  const isListeningRef = useRef(isListening);
  const isMutedRef = useRef(isMuted);
  const isCapturingRef = useRef(isCapturingCommand);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const speechRecoveryFailuresRef = useRef(0);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isCapturingRef.current = isCapturingCommand;
  }, [isCapturingCommand]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      handleStopAll();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);
  
  const { parseCommand } = useAssistantCommands({ enableOrchestration: !isClientMode });
  const router = useRouter();

  const handleStopAll = () => {
    speechRecoveryFailuresRef.current = 0;
    stopListening();
    synthRef.current?.cancel();
    currentTtsTextRef.current = "";
    if (abortControllerRef.current) abortControllerRef.current.abort();
    setSphereState("idle");
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        rec.stop();
      } catch (e) {}
    }
    if (micCaptureRef.current) {
      micCaptureRef.current.stop().catch(() => {});
      micCaptureRef.current = null;
    }
    if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
    setIsListening(false);
    setIsCapturingCommand(false);
    window.dispatchEvent(new Event('nexus-ai-listening-stop'));
  };

  const speak = useCallback((text: string, onEndCallback?: () => void) => {
    if (isMuted || !synthRef.current || uiSettings.responseMode === "text_only") {
      if (onEndCallback) onEndCallback();
      return;
    }

    synthRef.current.cancel();
    const speechText = prepareTextForSpeech(text);
    currentTtsTextRef.current = speechText;
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = "pt-BR";
    utterance.rate = 1.0;
    utterance.pitch = 1.1;

    const voices = synthRef.current.getVoices();
    const ptVoices = voices.filter((v) => v.lang.startsWith("pt"));
    
    // As vozes femininas da OpenAI são nova e shimmer
    const isFemale = voiceSettings.aiVoice === "nova" || voiceSettings.aiVoice === "shimmer";
    
    let selectedVoice = ptVoices[0];
    if (isFemale) {
      selectedVoice = ptVoices.find(v => /(Francisca|Luciana|Maria|Vitoria|Zira|Google português do Brasil)/i.test(v.name)) || ptVoices[0];
    } else {
      selectedVoice = ptVoices.find(v => /(Daniel|Antonio|Thiago)/i.test(v.name)) || ptVoices[0];
    }
    
    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.onstart = () => setSphereState("speaking");
    utterance.onend = () => {
      setSphereState("idle");
      utteranceRef.current = null;
      currentTtsTextRef.current = "";

      const pending = pendingVoiceCommandRef.current.trim();
      if (pending) {
        pendingVoiceCommandRef.current = "";
        setTimeout(() => sendToAIRef.current(pending, true), 250);
      }

      if (onEndCallback) onEndCallback();
    };
    utterance.onerror = () => {
      setSphereState("idle");
      currentTtsTextRef.current = "";
      if (onEndCallback) onEndCallback();
    };

    utteranceRef.current = utterance;
    synthRef.current.speak(utterance);
  }, [isMuted, voiceSettings.aiVoice, uiSettings.responseMode]);

  const sendToAI = useCallback(async (text: string, isVoice: boolean = false) => {
    const wakeWords = buildWakeWordList(
      voiceSettings.wakeWord,
      isClientMode ? clientWakeWords : []
    );
    const processedText = isVoice ? stripWakeWords(text, wakeWords) : text.trim();

    if (!processedText.trim()) {
      if (isVoice) {
        toast.message("Não entendi. Pode repetir?", { icon: "🎤" });
      }
      return;
    }

    setLastUserQuery(processedText);

    const lowerText = processedText.toLowerCase().trim();

    // 1. Verificar se há um comando crítico pendente de confirmação por frase de segurança
    if (criticalPendingCommand) {
      setIsInterrupted(false);
      setSphereState("thinking");
      setTimeout(() => {
        if (lowerText.includes("confirmar") || lowerText.includes("athenas alpha")) {
          setCriticalPendingCommand("");
          setCurrentColor("#10b981"); // Success Green
          setSphereState("speaking");
          const reply = "Código de segurança confirmado com sucesso. Ação crítica executada.";
          setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: reply }]);
          speak(reply);
        } else {
          setCriticalPendingCommand("");
          setCurrentColor("#ef4444"); // Error Red
          setSphereState("speaking");
          const reply = "Confirmação incorreta. Comando crítico cancelado por motivos de segurança.";
          setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: reply }]);
          speak(reply);
        }
      }, 1500);
      return;
    }

    // 2. Lógica de Perfis de Voz
    let speaker = "Marco";
    let role = "Administrador Principal";
    let confidence = 98.4;
    let actualCommand = processedText;

    if (lowerText.startsWith("teste maria:")) {
      speaker = "Maria";
      role = "Gerente Financeira (Nível 2)";
      confidence = 94.2;
      actualCommand = processedText.slice("teste maria:".length).trim();
    } else if (lowerText.includes("cliente") && !lowerText.includes("athenas")) {
      // Reconhecer como cliente convidado (Nível 3)
    }

    // Se a biometria estiver ativa, envia dados do locutor ao SmartSummary
    if (settings.ownerVoiceRecognition) {
      setActiveSpeaker(speaker, role, confidence);
    } else {
      setActiveSpeaker(null, null, null);
    }

    const cleanCommand = actualCommand.toLowerCase().trim();

    // 3. Simulação de Cadastro de Nova Voz (Nível 2)
    if (cleanCommand.includes("reconheça a voz da maria") || cleanCommand.includes("cadastrar voz")) {
      setIsInterrupted(false);
      setSphereState("thinking");
      setTimeout(() => {
        setSphereState("speaking");
        const reply = "Locutor Maria identificado. Iniciando o cadastro de assinatura vocal. Por favor, Maria, siga os passos na tela.";
        setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: reply }]);
        speak(reply, () => {
          setShowEnrollment(true);
        });
      }, 1200);
      return;
    }

    // 4. Simulação de Modo Convidado / Temporário (Nível 3)
    if (cleanCommand.includes("converse com meu cliente") || cleanCommand.includes("modo convidado")) {
      setIsInterrupted(false);
      setSphereState("thinking");
      setTimeout(() => {
        setSphereState("speaking");
        setCurrentColor("#00f0ff");
        setActiveSpeaker("Convidado", "Cliente Convidado (Nível 3)", 91.5);
        const reply = "Modo Convidado ativo com restrições. Dados privados, finanças e configurações estão bloqueados.";
        setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: reply }]);
        speak(reply);
      }, 1200);
      return;
    }

    // 5. Restrição de comandos críticos para Nível 2 / Invasores / Convidados
    const isCritical = cleanCommand.includes("transfira") || cleanCommand.includes("apague") || cleanCommand.includes("desligue o servidor");

    if (isCritical && speaker !== "Marco" && settings.ownerVoiceRecognition) {
      setIsInterrupted(false);
      setSphereState("thinking");
      setTimeout(() => {
        setCurrentColor("#ef4444"); // Error Red
        setSphereState("speaking");
        const reply = `Permissão negada. O usuário '${speaker}' (${role}) não possui autoridade para executar comandos críticos.`;
        setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: reply }]);
        speak(reply);
      }, 1200);
      return;
    }

    // 6. Dupla confirmação de comando crítico para Administrador (Nível 1 - Marco)
    if (isCritical && speaker === "Marco" && settings.ownerVoiceRecognition) {
      setIsInterrupted(false);
      setSphereState("thinking");
      setTimeout(() => {
        setCriticalPendingCommand(actualCommand);
        setCurrentColor("#f59e0b"); // Warning Amber
        setSphereState("speaking");
        const actionLabel = cleanCommand.includes("transfira") ? "Transferência Bancária" : cleanCommand.includes("apague") ? "Exclusão do Banco de Dados" : "Desligamento do Servidor Principal";
        const reply = `Comando crítico detectado: [${actionLabel}]. Confirme com a frase de segurança: 'Confirmar código Athenas Alpha'.`;
        setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: reply }]);
        speak(reply);
      }, 1500);
      return;
    }

    // 7. Atalhos de teste local para visualizar as cores de emoção sutil imediatamente
    if (lowerText.startsWith("teste ")) {
      setIsInterrupted(false);
      setSphereState("thinking");
      
      setTimeout(() => {
        let reply = "";
        let color = primaryColor;
        
        if (lowerText.includes("invasor")) {
          if (settings.ownerVoiceRecognition) {
            reply = "Acesso recusado. A assinatura de voz captada não corresponde à biometria do criador Marco.";
            color = "#ef4444"; // red
          } else {
            reply = "Aviso do sistema: Comando de invasão simulada executado. Para bloquear invasores, ative a Biometria de Voz nas configurações de Presença.";
            color = "#f59e0b"; // warning (yellow)
          }
        } else if (lowerText.includes("sucesso")) {
          reply = "Teste de sucesso executado! Sistema operando com 100% de estabilidade.";
          color = "#10b981";
        } else if (lowerText.includes("erro")) {
          reply = "Simulação de erro ativada. Falha detectada no Gateway de integração.";
          color = "#ef4444";
        } else if (lowerText.includes("atencao") || lowerText.includes("alerta")) {
          reply = "Aviso do sistema: Há tarefas pendentes aguardando sua revisão.";
          color = "#f59e0b";
        } else if (lowerText.includes("aprendendo") || lowerText.includes("treino")) {
          reply = "Processamento de otimização de conhecimento ativo no banco do Nexus.";
          color = "#a855f7";
        } else {
          reply = "Simulação de estado normal ativa.";
          color = primaryColor;
        }

        setMessages((prev) => [
          ...prev,
          { role: "user", content: processedText },
          { role: "assistant", content: reply },
        ]);
        setCurrentColor(color);
        speak(reply);
      }, 1500);
      return;
    }

    // Check for quick commands first (Navigation)
    const commandMatch = parseCommand(processedText);
    if (commandMatch) {
      setSphereState("thinking");
      setMessages((prev) => [...prev, { role: "user", content: processedText }, { role: "assistant", content: commandMatch.text }]);
      setCurrentResponse(commandMatch.text);
      
      speak(commandMatch.text, () => {
        commandMatch.action();
        if (commandMatch.shouldClose !== false) {
          setTimeout(onClose, 1000); // Close after navigating
        }
      });
      return;
    }

    setIsInterrupted(false);
    setSphereState("thinking");

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({
          messages: [...messages, { role: "user", content: processedText }],
          aiId: childAIId ? undefined : aiId,
          childAIId,
          mode: chatMode,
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
          ...(isClientMode
            ? {}
            : {
                aiId,
                summonedAIs: summonedAIs.map((a) => ({
                  name: a.name,
                  segment: a.segment,
                  systemPrompt: a.systemPrompt,
                })),
              }),
          voiceMode: uiSettings.responseMode !== "text_only",
        }),
      });

      if (!res.ok) {
        const errorBody = await res.text().catch(() => "");
        console.error("[sendToAI] API error:", res.status, errorBody);
        throw new Error(`API error ${res.status}: ${errorBody}`);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (chunk) {
            fullResponse += chunk;
            setCurrentResponse(extractPartialUiText(fullResponse));
          }
        }
      }

      console.log("[sendToAI] Full response length:", fullResponse.length);

      const responseText = fullResponse || "Desculpe, não consegui processar sua solicitação.";
      const { displayText, speechText } = resolveSpeechText(responseText);
      setCurrentResponse(displayText);

      // Analisar resposta para atualizar cor do avatar
      const replyLower = displayText.toLowerCase();
      if (replyLower.includes("erro") || replyLower.includes("falha") || replyLower.includes("não foi possível") || replyLower.includes("desculpe")) {
        setCurrentColor("#ef4444"); // error
      } else if (replyLower.includes("sucesso") || replyLower.includes("concluído") || replyLower.includes("concluída") || replyLower.includes("feito") || replyLower.includes("pronto")) {
        setCurrentColor("#10b981"); // success
      } else if (replyLower.includes("atenção") || replyLower.includes("alerta") || replyLower.includes("pendente") || replyLower.includes("importante")) {
        setCurrentColor("#f59e0b"); // warning
      } else if (replyLower.includes("treinamento") || replyLower.includes("aprendendo") || replyLower.includes("conhecimento")) {
        setCurrentColor("#a855f7"); // learning
      } else {
        setCurrentColor(primaryColor);
      }

      setMessages((prev) => [
        ...prev,
        { role: "user", content: processedText },
        { role: "assistant", content: displayText },
      ]);
      speak(speechText, () => {
        // Process next item in queue if Mode C (queue) or Mode B (pause/resume)
        setTaskQueue(prev => {
          if (prev.length > 0) {
            const nextTask = prev[0];
            const newQueue = prev.slice(1);
            setTimeout(() => sendToAI(nextTask), 500);
            return newQueue;
          }
          window.dispatchEvent(new Event('nexus-ai-speech-ended'));
          return prev;
        });
      });
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log("Fetch aborted via Barge-In");
        setSphereState("idle");
      } else {
        console.error("[sendToAI] Error:", err);
        setSphereState("idle");
        setCurrentColor("#ef4444");
        toast.error("Erro ao conectar com a IA");
      }
    }
  }, [messages, aiId, childAIId, chatMode, isClientMode, speak, parseCommand, onClose, summonedAIs, primaryColor, voiceSettings.wakeWord, clientWakeWords, uiSettings.responseMode, weather, city, settings.ownerVoiceRecognition]);

  useEffect(() => {
    sendToAIRef.current = sendToAI;
  }, [sendToAI]);

  const startListening = useCallback(async (retryCount = 3) => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      toast.error("Reconhecimento de voz não suportado. Use Chrome.");
      return;
    }

    const baseProfile = resolveCaptureProfile(
      voiceSettings.sensitivity,
      voiceSettings.lowVolumeMode
    );
    const captureProfile = {
      ...baseProfile,
      silenceMs: baseProfile.silenceMs + (voiceSettings.vadEnabled ? 400 : 0),
    };

    try {
      if (!micCaptureRef.current) {
        micCaptureRef.current = new MicrophoneCaptureSession();
      }
      await micCaptureRef.current.start(
        captureProfile,
        voiceSettings.echoCancellation
      );
    } catch (e) {
      console.error("Microphone capture failed:", e);
      if (retryCount > 0) {
        setTimeout(() => startListening(retryCount - 1), 600);
        return;
      }
      toast.error("Não foi possível acessar o microfone. Verifique as permissões.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = voiceSettings.language || "pt-BR";
    recognition.continuous = captureProfile.continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    let lastInterim = "";
    let lastConfidence = 0;

    recognition.onstart = () => {
      speechRecoveryFailuresRef.current = 0;
      setIsListening(true);
      setSphereState("idle");
      window.dispatchEvent(new Event("nexus-ai-listening-start"));
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      let interimConfidence = 0;
      let finalConfidence = 0;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const best = extractBestTranscript(event.results[i] as SpeechRecognitionResult);
        const confidence = (event.results[i] as SpeechRecognitionResult)[0]?.confidence ?? 0;

        if (event.results[i].isFinal) {
          final += best;
          finalConfidence = Math.max(finalConfidence, confidence);
        } else {
          interim += best;
          interimConfidence = Math.max(interimConfidence, confidence);
        }
      }

      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }

      // If AI is speaking, detect interrupt words OR wake words (barge-in)
      if (synthRef.current?.speaking) {
        const spokenText = (final || interim).toLowerCase();

        // 1. Anti-self-triggering filter
        if (voiceSettings.antiSelfTriggering && isSelfTriggering(spokenText, currentTtsTextRef.current)) {
          console.log("[Anti-Self-Triggering] Ignored loop input matching current TTS:", spokenText);
          return;
        }

        // 2. Main voice (Marco) priority check
        if (voiceSettings.ownerVoiceRecognition && activeUserName && activeUserName !== "Marco") {
          console.warn("[Voice Biometry] Non-admin speaker tried to interrupt. Ignored.");
          return;
        }

        const interruptWords = ["pare", "para", "interrompa", "espere", "espera", "um momento", "aguarda", "aguarde"];
        const wakeWords = isClientMode
          ? clientWakeWords
          : ["atenas", "athenas", "nexus", "nexos", "nexo", "ia mae", "central"];
        const isInterrupt = interruptWords.some(w => spokenText.includes(w));
        const isWake = wakeWords.some(w => spokenText.includes(w));
        if (isInterrupt || isWake) {
          synthRef.current?.cancel();
          if (abortControllerRef.current) abortControllerRef.current.abort();
          setCurrentResponse("");
          setTranscript("");
          lastInterim = "";
          currentTtsTextRef.current = "";
          if (isInterrupt && !isWake) {
            setIsInterrupted(true);
            setSphereState("interrupted");
          } else {
            setIsInterrupted(false);
            setSphereState("listening");
          }
        } else {
          const capturedWhileSpeaking = (final || interim).trim();
          if (
            capturedWhileSpeaking.length >= captureProfile.minChars &&
            !(voiceSettings.antiSelfTriggering && isSelfTriggering(spokenText, currentTtsTextRef.current))
          ) {
            pendingVoiceCommandRef.current = capturedWhileSpeaking;
          }
        }
        return;
      }

      const text = (final || interim).trim();
      const confidence = final ? finalConfidence : interimConfidence;
      const audioLevel = micCaptureRef.current?.getAudioLevel() ?? 0;
      const hasQuietAudio = audioLevel > 0.012;

      if (!text && hasQuietAudio) {
        setSphereState("listening");
        silenceTimeoutRef.current = setTimeout(() => {
          const captured = lastInterim.trim();
          if (captured.length >= captureProfile.minChars) {
            setTranscript("");
            lastInterim = "";
            sendToAI(captured, true);
          }
        }, captureProfile.silenceMs + 500);
        return;
      }

      if (!isTranscriptAccepted(text, confidence, captureProfile) && !(hasQuietAudio && text.length >= 1)) {
        return;
      }

      lastInterim = text;
      lastConfidence = confidence;
      setTranscript(text);
      setIsInterrupted(false);
      setSphereState("listening");

      if (final && isTranscriptAccepted(final.trim(), finalConfidence, captureProfile)) {
        setTranscript("");
        lastInterim = "";
        sendToAI(final.trim(), true);
      } else if (!final && text.length >= captureProfile.minChars) {
        silenceTimeoutRef.current = setTimeout(() => {
          const captured = lastInterim.trim();
          const level = micCaptureRef.current?.getAudioLevel() ?? 0;
          const acceptQuiet =
            isTranscriptAccepted(captured, lastConfidence, captureProfile) ||
            (level > 0.01 && captured.length >= captureProfile.minChars);

          if (acceptQuiet) {
            setTranscript("");
            lastInterim = "";
            sendToAI(captured, true);
          }
        }, captureProfile.silenceMs);
      }
    };

    recognition.onerror = (event: any) => {
      const recoverableErrors = ["no-speech", "network", "service-not-available"];

      if (recoverableErrors.includes(event.error)) {
        if (event.error === "network" || event.error === "service-not-available") {
          speechRecoveryFailuresRef.current += 1;
          if (speechRecoveryFailuresRef.current >= 4) {
            toast.error(
              "Reconhecimento de voz indisponível. Verifique sua conexão com a internet — o Chrome usa servidores na nuvem para transcrever áudio."
            );
            speechRecoveryFailuresRef.current = 0;
          }
        }

        if (isOpen && recognitionRef.current === recognition) {
          const delay =
            event.error === "network" || event.error === "service-not-available"
              ? Math.min(1500 * speechRecoveryFailuresRef.current, 6000)
              : captureProfile.restartMs;
          setTimeout(() => {
            if (isOpen && recognitionRef.current === recognition) {
              try {
                recognition.start();
              } catch {
                /* recognition may already be starting */
              }
            }
          }, delay);
        }
        return;
      }

      if ((event.error === "not-allowed" || event.error === "aborted" || event.error === "audio-capture") && retryCount > 0) {
        setTimeout(() => startListening(retryCount - 1), 600);
      } else if (event.error !== "aborted") {
        const userMessage =
          event.error === "not-allowed"
            ? "Permissão de microfone negada. Libere o acesso nas configurações do navegador."
            : event.error === "audio-capture"
              ? "Não foi possível capturar áudio. Verifique se outro app está usando o microfone."
              : `Erro no reconhecimento de voz: ${event.error}`;
        console.warn("Speech recognition error in FullScreenAssistant:", event.error);
        toast.error(userMessage);
        setIsListening(false);
        setSphereState("idle");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      window.dispatchEvent(new Event('nexus-ai-listening-stop'));
      
      if (isOpen && recognitionRef.current === recognition) {
        setTimeout(() => {
          if (isOpen && recognitionRef.current === recognition) {
            try { recognition.start(); } catch (e) {}
          }
        }, captureProfile.restartMs);
      }
    };

    recognitionRef.current = recognition;
    
    try {
      recognition.start();
    } catch (e) {
      if (retryCount > 0) {
        setTimeout(() => startListening(retryCount - 1), 600);
      }
    }
  }, [sendToAI, voiceSettings.sensitivity, voiceSettings.lowVolumeMode, voiceSettings.language, voiceSettings.echoCancellation, voiceSettings.vadEnabled, isOpen]);

  // Listener global para reiniciar escuta após a IA falar
  useEffect(() => {
    const handleSpeechEnded = () => {
      if (isOpen && taskQueue.length === 0 && !isListening) {
        setTimeout(() => startListening(), 500);
      }
    };
    window.addEventListener('nexus-ai-speech-ended', handleSpeechEnded);
    return () => window.removeEventListener('nexus-ai-speech-ended', handleSpeechEnded);
  }, [isOpen, startListening, taskQueue.length, isListening]);

  // Listener global para minimizar via voz
  useEffect(() => {
    const handleMinimize = () => {
      onClose();
    };
    window.addEventListener('nexus-ai-minimize', handleMinimize);
    return () => window.removeEventListener('nexus-ai-minimize', handleMinimize);
  }, [onClose]);

  // Listener para interrupção (Barge-In)
  useEffect(() => {
    const handleInterruption = (e: Event) => {
      const customEvent = e as CustomEvent;
      const command = customEvent.detail?.command;
      const displayCommand = command || "Interrupção manual";
      
      console.log(`[Audit Log] Barge-In ativado por: ${activeUserName || 'Desconhecido'}. Comando interrompido. Novo texto detectado: "${displayCommand}"`);
      
      const mode = voiceSettings.bargeInMode;
      
      if (mode === "queue") {
        setTaskQueue(prev => [...prev, displayCommand]);
        toast.success("Comando adicionado à fila");
        return;
      }
      
      if (mode === "pause") {
        setTaskQueue(prev => [...prev, "Continuando o que estava falando antes..."]); // mockup for resume
      }
      
      // Interrupt mode (default) or after setting pause queue
      if (synthRef.current) {
        synthRef.current.cancel();
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      stopListening();
      
      const isActualSpeech = command && command.trim() !== "" && command.trim().toLowerCase() !== voiceSettings.wakeWord.toLowerCase();

      if (isActualSpeech) {
        setTranscript(command);
        setCurrentResponse("");
        setIsCapturingCommand(false);
        setIsInterrupted(false);
        setSphereState("thinking");
        toast("Processando...", { icon: "🧠" });
        sendToAI(command);
      } else {
        setTranscript("");
        setCurrentResponse("");
        setIsCapturingCommand(true);
        setIsInterrupted(true);
        setSphereState("interrupted");
        toast("Interrompida. Aguardando instrução.", { icon: "🔴" });
        
        // Play a quick sound to acknowledge interruption
        try {
          const audio = new Audio('/sounds/bloop.mp3');
          audio.play().catch(() => {});
        } catch (e) {}

        setTimeout(() => {
          startListening();
        }, 300);
      }
    };

    window.addEventListener('nexus-ai-interrupted', handleInterruption);
    return () => window.removeEventListener('nexus-ai-interrupted', handleInterruption);
  }, [voiceSettings.bargeInMode, voiceSettings.wakeWord, stopListening, startListening, activeUserName, sendToAI]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      stopListening();
      synthRef.current?.cancel();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // When opened, reset states
  useEffect(() => {
    if (isOpen) {
      greetedThisSessionRef.current = false;
      setSphereState("idle");
      setTranscript("");
      setCurrentResponse("");
      setIsCapturingCommand(false);
      setIsInterrupted(false);
      
      // Auto-start listening on open; reduced delay to quickly acquire mic
      setTimeout(() => {
        if (!isListeningRef.current) {
           startListening();
        }
      }, 400);

      // If a command was passed directly (e.g. said at the same time as wake word), process it
      if (initialCommand && initialCommand.trim().length > 3) {
        greetedThisSessionRef.current = true;
        setTimeout(() => {
          sendToAI(initialCommand, true);
        }, 500);
      } else if (!greetedThisSessionRef.current) {
        greetedThisSessionRef.current = true;
        const userName = activeUserName || "Marco";
        const greetings = [
          `Sim, ${userName}. Estou ouvindo.`,
          `Como posso ajudar?`,
          `Pronta para receber instruções.`,
        ];
        const greeting = greetings[Math.floor(Math.random() * greetings.length)];
        setTimeout(() => {
          speak(greeting);
        }, 350);
      }
    } else {
      greetedThisSessionRef.current = false;
      pendingVoiceCommandRef.current = "";
      stopListening();
      synthRef.current?.cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Saudação por reconhecimento facial — apenas se ainda não cumprimentou nesta sessão
  useEffect(() => {
    if (activeUserName && isOpen && !greetedThisSessionRef.current) {
      greetedThisSessionRef.current = true;
      const greeting = `${settings.customGreeting}, ${activeUserName}. Como posso ajudar hoje?`;
      speak(greeting);
    }
  }, [activeUserName, isOpen, settings.customGreeting, speak]);

  const handleToggleListen = () => {
    // Agora o microfone é contínuo, este botão não é mais exibido, mas a função fica se precisarmos num fallback
    if (isListening) stopListening();
    else startListening();
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    
    if (synthRef.current) synthRef.current.cancel();
    if (abortControllerRef.current) abortControllerRef.current.abort();
    
    setIsCapturingCommand(false);
    setSphereState("thinking");
    setCurrentResponse("");
    setTranscript(textInput); // Mostra o que o usuário digitou
    
    sendToAI(textInput.trim());
    setTextInput("");
  };

  // Mapeamento de estado para texto
  const getStateText = () => {
    switch (sphereState) {
      case "listening": return "Escutando...";
      case "thinking": return "Analisando solicitação...";
      case "speaking": return "Falando...";
      case "interrupted": return "Aguardando nova instrução...";
      default: return isListening ? "Pode falar..." : `Diga ${voiceSettings.wakeWord} para iniciar uma conversa.`;
    }
  };

  // Status badge configuration with semantic colors
  const statusConfig = {
    idle: { color: "bg-green-500", shadow: "shadow-[0_0_10px_rgba(34,197,94,0.7)]", label: "Ouvindo", pulse: true },
    listening: { color: "bg-green-400", shadow: "shadow-[0_0_10px_rgba(74,222,128,0.7)]", label: "Ouvindo...", pulse: true },
    thinking: { color: "bg-blue-500", shadow: "shadow-[0_0_10px_rgba(59,130,246,0.7)]", label: "Processando", pulse: false },
    speaking: { color: "bg-violet-500", shadow: "shadow-[0_0_10px_rgba(139,92,246,0.7)]", label: "Respondendo", pulse: false },
    interrupted: { color: "bg-red-500", shadow: "shadow-[0_0_10px_rgba(239,68,68,0.7)]", label: "Interrompida", pulse: true },
  };
  const currentStatus = statusConfig[sphereState] ?? statusConfig.idle;

  const getWeatherGradient = () => {
    switch (currentCondition) {
      case "sunny":
        return `radial-gradient(circle at center, rgba(245, 158, 11, 0.08) 0%, transparent 70%)`;
      case "rainy":
        return `radial-gradient(circle at center, rgba(59, 130, 246, 0.08) 0%, transparent 70%)`;
      case "stormy":
        return `radial-gradient(circle at center, rgba(139, 92, 246, 0.08) 0%, transparent 70%)`;
      case "snowy":
        return `radial-gradient(circle at center, rgba(255, 255, 255, 0.08) 0%, transparent 70%)`;
      case "night":
        return `radial-gradient(circle at center, rgba(9, 9, 20, 0.8) 0%, transparent 75%)`;
      case "cloudy":
        return `radial-gradient(circle at center, rgba(100, 116, 139, 0.08) 0%, transparent 70%)`;
      default:
        return `radial-gradient(circle at center, ${primaryColor}15 0%, transparent 70%)`;
    }
  };

  const content = (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="assistant-overlay"
            initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={uiSettings.animationsEnabled ? { duration: 0.4, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
          className={cn(
            inline 
              ? "relative flex-1 w-full h-full rounded-2xl flex flex-col items-center justify-between overflow-hidden" 
              : "fixed inset-0 z-[100] flex flex-col items-center justify-between backdrop-blur-2xl overflow-hidden",
            uiSettings.theme === "light" ? (inline ? "bg-white/10" : "bg-white/90") : (inline ? "bg-black/10" : "bg-black/90"),
            uiSettings.jarvisMode ? "bg-black/95" : ""
          )}
          style={{
            backgroundImage: getWeatherGradient()
          }}
        >
          {/* Dynamic Weather Background Canvas/CSS Effects */}
          <WeatherBackground condition={currentCondition} />

          {/* Header Controls */}
          <div className="w-full flex items-center justify-between p-6 z-10">
            <div className="flex items-center gap-3">
              <motion.div
                key={sphereState}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
                className={cn(
                  "w-3 h-3 rounded-full",
                  currentStatus.color,
                  currentStatus.shadow,
                  currentStatus.pulse && "animate-pulse"
                )}
              />
              <motion.span
                key={`label-${sphereState}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="text-white/80 font-medium tracking-widest uppercase text-sm"
              >
                {currentStatus.label}
              </motion.span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowPresenceSettings(true)}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors"
                title="Configurações de Presença"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button
                onClick={onClose}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Central Avatar */}
          <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl px-4 z-10 relative">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="mb-8 relative flex items-center justify-center min-h-[min(62vh,620px)]"
            >
              {!isClientMode && summonedAIs.length > 0 && (
                <div className="absolute w-[520px] h-[520px] flex items-center justify-center">
                  <AnimatePresence>
                    {summonedAIs.map((ai, index) => {
                      const angle = (index * (360 / summonedAIs.length)) * (Math.PI / 180);
                      const radius = 250;
                      const x = Math.cos(angle) * radius;
                      const y = Math.sin(angle) * radius;
                      
                      return (
                        <motion.div
                          key={ai.id}
                          initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                          animate={{ opacity: 1, scale: 1, x, y }}
                          exit={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                          transition={{ type: "spring", stiffness: 100, damping: 15 }}
                          className="absolute flex flex-col items-center gap-2"
                        >
                          <ChildAIAvatar
                            state={sphereState === "speaking" ? "idle" : sphereState}
                            primaryColor={ai.primaryColor}
                            accentColor={ai.accentColor ?? "#8b5cf6"}
                            size="md"
                            aiName={ai.name}
                            avatarType={ai.avatarType}
                            avatarConfig={
                              ai.avatarConfig as { style?: string; animation?: string } | null | undefined
                            }
                          />
                          <div className="text-center">
                            <span className="text-white text-xs font-semibold drop-shadow-md">{ai.name}</span>
                            <br />
                            <span className="text-white/60 text-[10px]">{ai.segment}</span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
              
              <div
                className="z-10 relative max-w-full max-h-full flex items-center justify-center"
                style={{
                  filter: `drop-shadow(0 0 48px ${currentColor}55) drop-shadow(0 0 120px ${currentColor}22)`,
                  transition: "filter 0.3s ease",
                }}
              >
                {isClientMode ? (
                  <ChildAIAvatar
                    state={sphereState === "idle" && isListening ? "listening" : sphereState}
                    primaryColor={currentColor}
                    accentColor={accentColor}
                    size="xl"
                    aiName={aiName}
                    avatarType={avatarType}
                    avatarConfig={avatarConfig}
                  />
                ) : (
                  <AvatarManager
                    mode={uiSettings.avatarMode}
                    state={sphereState === "idle" && isListening ? "listening" : sphereState}
                    primaryColor={currentColor}
                    size="hero"
                    premium
                    micLevel={micLevel}
                    listening={isListening || sphereState === "listening"}
                    onToggleMode={handleToggleAvatarMode}
                    showToggle
                  />
                )}
              </div>
            </motion.div>

            {/* Real-time processing logs (Floating left sidebar) */}
            {(sphereState === "thinking" || reasoningSteps.length > 0) && (
              <div className={cn(
                "bg-zinc-950/80 border border-cyan-500/20 rounded-2xl p-5 font-mono text-xs text-left shadow-[0_0_25px_rgba(6,182,212,0.15)] backdrop-blur-xl z-50 transition-all duration-300",
                inline ? "absolute left-6 top-1/2 -translate-y-1/2 w-72" : "fixed left-8 top-1/2 -translate-y-1/2 w-80"
              )}>
                <div className="flex justify-between border-b border-white/10 pb-2.5 mb-4 text-cyan-400 font-bold tracking-wider">
                  <span>TELEMETRIA DE IA</span>
                  <span>{elapsedTime > 0 ? `${elapsedTime.toFixed(1)}s` : "Aguardando..."}</span>
                </div>
                <div className="flex flex-col gap-3">
                  {reasoningSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "flex items-center gap-2.5 py-1 px-2 rounded-lg transition-all",
                        step.status === "active" ? "text-white bg-white/5" : step.status === "completed" ? "text-emerald-400" : "text-zinc-500"
                      )}
                    >
                      {step.status === "completed" ? (
                        <span className="text-emerald-400 font-bold">✓</span>
                      ) : step.status === "active" ? (
                        <div className="w-3.5 h-3.5 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                      ) : (
                        <span className="text-zinc-600">•</span>
                      )}
                      <span className="tracking-wide">{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Transcription & Responses */}
            {!uiSettings.jarvisMode && uiSettings.showTranscription && (
            <div className="h-32 flex items-center justify-center text-center w-full max-w-2xl">
              <AnimatePresence mode="wait">
                {transcript || currentResponse ? (
                  <motion.div
                    key="content"
                    initial={uiSettings.animationsEnabled ? { opacity: 0, y: 10 } : { opacity: 1 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={uiSettings.animationsEnabled ? { opacity: 0, y: -10 } : { opacity: 0 }}
                    transition={uiSettings.animationsEnabled ? undefined : { duration: 0 }}
                    className="space-y-4"
                  >
                    {transcript && (
                      <p className={cn(
                        "text-white/50 font-light italic",
                        uiSettings.fontSize === "small" ? "text-base md:text-lg" :
                        uiSettings.fontSize === "large" ? "text-xl md:text-2xl" :
                        "text-lg md:text-xl",
                        uiSettings.theme === "light" ? "text-black/50" : "text-white/50"
                      )}>
                        "{transcript}"
                      </p>
                    )}
                    {currentResponse && showWrittenResponse && uiSettings.responseMode !== "voice_only" && (
                      <div className="w-full max-w-2xl mx-auto bg-black/40 border border-white/10 rounded-2xl p-5 shadow-2xl backdrop-blur-md transition-all">
                        <p className={cn(
                          "leading-relaxed font-normal text-center drop-shadow-md text-white/90",
                          uiSettings.fontSize === "small" ? "text-sm md:text-base" :
                          uiSettings.fontSize === "large" ? "text-lg md:text-xl" :
                          "text-base md:text-lg"
                        )}
                           style={{ 
                             textShadow: `0 2px 8px rgba(0,0,0,0.8), 0 0 12px ${currentColor}33` 
                           }}>
                          {currentResponse}
                        </p>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={uiSettings.animationsEnabled ? undefined : { duration: 0 }}
                    className="flex flex-col items-center justify-center gap-4"
                  >
                    <p className={cn(
                      "text-2xl md:text-3xl font-medium tracking-wide drop-shadow-lg",
                      uiSettings.theme === "light" ? "text-black/80" : "text-white/90"
                    )}>
                      {getStateText()}
                    </p>
                    
                    {sphereState === "idle" && (
                      <p className={cn(
                        "text-sm font-light uppercase tracking-widest",
                        uiSettings.theme === "light" ? "text-black/40" : "text-white/40"
                      )}>
                        {isClientMode
                          ? `${aiName} está pronta para ajudar.`
                          : "A IA Mãe capta, entende e responde."}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            )}


            {/* Jarvis Dashboard (Floating right sidebar) */}
            {sphereState === "idle" && messages.length === 0 && !currentResponse && showJarvisDashboard && (
              <div className={cn(
                "bg-zinc-950/80 border border-white/10 rounded-2xl p-5 backdrop-blur-xl shadow-2xl animate-fade-in z-50 transition-all duration-300",
                inline ? "absolute right-6 top-1/2 -translate-y-1/2 w-72" : "fixed right-8 top-1/2 -translate-y-1/2 w-80"
              )}>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-4">
                  <h4 className="flex items-center gap-2 text-white font-light tracking-wide text-base text-left">
                    <span className="w-1.5 h-4 bg-cyan-400 shadow-[0_0_8px_#00f0ff] rounded" />
                    {(() => {
                      const hr = new Date().getHours();
                      const cleanName = activeUserName ? activeUserName.split(" ")[0] : "Marco";
                      if (hr >= 5 && hr < 12) return `Bom dia, ${cleanName}.`;
                      if (hr >= 12 && hr < 18) return `Boa tarde, ${cleanName}.`;
                      return `Boa noite, ${cleanName}.`;
                    })()}
                  </h4>
                  <button
                    onClick={() => setShowJarvisDashboard(false)}
                    className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
                    title="Fechar painel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-col gap-2.5">
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-left relative overflow-hidden group hover:border-cyan-500/30 transition-all flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-zinc-500 uppercase tracking-widest">Clima ({weather?.city || "Brasília"})</span>
                      <span className="block text-xs font-semibold text-white mt-0.5">
                        {weather ? `${weather.temp}°C • ${weather.description}` : "Carregando..."}
                      </span>
                    </div>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-left relative overflow-hidden group hover:border-cyan-500/30 transition-all flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-zinc-500 uppercase tracking-widest">Tarefas</span>
                      <span className="block text-xs font-semibold text-amber-500 mt-0.5">4 Pendentes</span>
                    </div>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-left relative overflow-hidden group hover:border-cyan-500/30 transition-all flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-zinc-500 uppercase tracking-widest">Clientes</span>
                      <span className="block text-xs font-semibold text-white mt-0.5">7 Novos Hoje</span>
                    </div>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-left relative overflow-hidden group hover:border-cyan-500/30 transition-all flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-zinc-500 uppercase tracking-widest">IA Academia</span>
                      <span className="block text-xs font-semibold text-white mt-0.5">82% Treinada</span>
                    </div>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-left relative overflow-hidden group hover:border-cyan-500/30 transition-all flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-zinc-500 uppercase tracking-widest">Nexus Status</span>
                      <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                        <span>Operacional</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Controls & Text Input */}
          <div className="w-full pb-8 px-6 flex flex-col items-center z-10 max-w-2xl mx-auto">
            <form 
              onSubmit={handleTextSubmit}
              className="w-full flex items-center gap-3 bg-white/5 backdrop-blur-xl border border-white/10 rounded-full px-4 py-2 hover:bg-white/10 transition-colors focus-within:bg-white/10 focus-within:border-white/20"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Ou digite sua mensagem aqui..."
                className="flex-1 bg-transparent border-none outline-none text-white/90 placeholder:text-white/30 text-sm py-2"
              />
              <button
                type="submit"
                disabled={!textInput.trim() || sphereState === "thinking"}
                className={cn(
                  "p-2 rounded-full transition-all",
                  textInput.trim() 
                    ? "bg-purple-500 text-white hover:bg-purple-400" 
                    : "bg-white/10 text-white/30"
                )}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </form>
          </div>



          {/* Smart Summary */}
          {isOpen && <SmartSummary />}

        </motion.div>
        )}
      </AnimatePresence>

      {/* Modals outside of AnimatePresence to avoid key issues */}
      <PresenceSettingsModal 
        isOpen={showPresenceSettings} 
        onClose={() => setShowPresenceSettings(false)}
        onOpenEnrollment={() => {
          setShowPresenceSettings(false);
          setShowEnrollment(true);
        }}
      />

      <EnrollmentWizard 
        isOpen={showEnrollment} 
        onClose={() => {
          setShowEnrollment(false);
          setTimeout(() => {
            if (isOpen) startListening();
          }, 600);
        }} 
      />
    </>
  );

  if (typeof window === "undefined") return null;
  return inline ? <>{content}</> : createPortal(content, document.body);
}

function WeatherBackground({ condition }: { condition: WeatherCondition }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Particle logic based on condition
    let particles: any[] = [];

    if (condition === "rainy" || condition === "stormy") {
      const count = condition === "stormy" ? 120 : 60;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          length: Math.random() * 20 + 10,
          speed: Math.random() * 12 + 8,
          opacity: Math.random() * 0.3 + 0.1,
        });
      }
    } else if (condition === "snowy") {
      for (let i = 0; i < 50; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 3 + 1,
          d: Math.random() * 50,
          speed: Math.random() * 1.5 + 0.5,
          opacity: Math.random() * 0.5 + 0.2,
        });
      }
    } else if (condition === "night") {
      for (let i = 0; i < 80; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.5 + 0.5,
          twinkleSpeed: Math.random() * 0.05 + 0.01,
          opacity: Math.random(),
          phase: Math.random() * Math.PI,
        });
      }
    }

    let flashTimer = 0;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      if (condition === "rainy" || condition === "stormy") {
        if (condition === "stormy") {
          flashTimer += Math.random();
          if (flashTimer > 100) {
            if (Math.random() > 0.95) {
              ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
              ctx.fillRect(0, 0, width, height);
              flashTimer = 0;
            }
          }
        }

        ctx.lineWidth = 1.5;
        for (let p of particles) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 2, p.y + p.length);
          ctx.strokeStyle = `rgba(174, 207, 238, ${p.opacity})`;
          ctx.stroke();

          p.y += p.speed;
          p.x -= 0.5;
          if (p.y > height) {
            p.y = -p.length;
            p.x = Math.random() * width;
          }
        }
      } else if (condition === "snowy") {
        for (let p of particles) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
          ctx.fill();

          p.y += p.speed;
          p.x += Math.sin(p.d) * 0.5;
          p.d += 0.01;

          if (p.y > height) {
            p.y = -5;
            p.x = Math.random() * width;
          }
        }
      } else if (condition === "night") {
        for (let p of particles) {
          p.phase += p.twinkleSpeed;
          const currentOpacity = Math.abs(Math.sin(p.phase)) * p.opacity;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${currentOpacity})`;
          ctx.fill();
        }
      }

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationId);
    };
  }, [condition]);

  if (condition === "sunny") {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[20%] w-[60%] h-[60%] rounded-full bg-amber-500/10 blur-[120px] animate-pulse" style={{ animationDuration: "8s" }} />
        <div className="absolute -bottom-[20%] -right-[20%] w-[60%] h-[60%] rounded-full bg-orange-500/5 blur-[120px]" />
      </div>
    );
  }

  if (condition === "cloudy") {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[10%] left-[-10%] w-[50%] h-[30%] bg-zinc-400/30 blur-[80px] rounded-full animate-pulse" style={{ animationDuration: "12s" }} />
        <div className="absolute top-[40%] right-[-10%] w-[40%] h-[25%] bg-zinc-500/20 blur-[80px] rounded-full animate-pulse" style={{ animationDuration: "15s" }} />
      </div>
    );
  }

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-0" />;
}
