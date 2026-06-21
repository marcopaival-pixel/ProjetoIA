import { useEffect, useState, useRef } from "react";
import { cn } from "../lib/cn";
import type { AvatarState } from "../lib/voice";
import type { AvatarMode } from "../lib/avatar";
import { WidgetContainer } from "./widgets/WidgetContainer";
import { AvatarManager } from "./avatar/AvatarManager";
type SystemHealth = {
  status: string;
  color: "green" | "blue" | "yellow" | "orange" | "red" | "purple" | "black-red";
  cpu: number;
  memory: number;
  db: string;
  openai: string;
  daughtersOnline: number;
  daughtersTotal: number;
  lastError: string;
  problem?: string;
  recommendedAction?: string;
  actionAvailable?: boolean;
};

type Props = {
  state: AvatarState;
  listening: boolean;
  prompt: string;
  tagline: string;
  caption?: string;
  showWrittenResponse: boolean;
  allowTextInput: boolean;
  input: string;
  loading: boolean;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onActivate: () => void;
  onClose: () => void;
  onOpenSettings: () => void;
  
  emotion?: "normal" | "success" | "warning" | "error" | "learning" | "green" | "blue" | "yellow" | "orange" | "red" | "purple" | "black-red";
  userName?: string;
  lastUserQuery?: string;
  hasMessages?: boolean;

  currentEnvironment?: string;
  creativePrompt?: string;
  isGeneratingCreative?: boolean;
  onSetEnvironment?: (env: string) => void;
  onSetGeneratingCreative?: (gen: boolean) => void;
  showDashboard?: boolean;
  onSetShowDashboard?: (show: boolean) => void;

  // Widget properties
  activeWidget?: string | null;
  widgetData?: any;
  onCloseWidget?: () => void;

  // Mother health check properties
  systemHealth?: SystemHealth;
  isCorrecting?: boolean;
  onTriggerCorrection?: () => void;
  onSimulateStatus?: (status: string) => void;

  avatarMode?: AvatarMode;
  onToggleAvatarMode?: () => void;
};
type LogStep = {
  label: string;
  status: "pending" | "active" | "completed";
};

function promptParts(prompt: string): { lead: string; rest: string } {
  if (prompt.startsWith("Pode ")) {
    return { lead: "Pode", rest: prompt.slice(4) };
  }
  return { lead: "", rest: prompt };
}

const getContextualSteps = (query: string): LogStep[] => {
  const q = query.toLowerCase().trim();
  if (!q) {
    return [
      { label: "Comando compreendido", status: "pending" },
      { label: "Processando intenção...", status: "pending" },
      { label: "Sintetizando resposta...", status: "pending" }
    ];
  }
  if (q.includes("academia") || q.includes("treino")) {
    return [
      { label: "Comando compreendido", status: "pending" },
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
      { label: "Comando compreendido", status: "pending" },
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
      { label: "Comando compreendido", status: "pending" },
      { label: "Acessando CRM corporativo...", status: "pending" },
      { label: "Buscando novos clientes de hoje...", status: "pending" },
      { label: "Calculando métricas de conversão...", status: "pending" },
      { label: "Resultado sintetizado", status: "pending" }
    ];
  }
  return [
    { label: "Comando compreendido", status: "pending" },
    { label: "Processando intenção...", status: "pending" },
    { label: "Consultando base de conhecimento...", status: "pending" },
    { label: "Sintetizando resposta estratégica...", status: "pending" },
    { label: "Resultado sintetizado", status: "pending" }
  ];
};

export function MotherHud({
  state,
  listening,
  prompt,
  tagline,
  caption,
  showWrittenResponse,
  allowTextInput,
  input,
  loading,
  onInputChange,
  onSend,
  onActivate,
  onClose,
  onOpenSettings,
  emotion = "normal",
  userName = "Marco",
  lastUserQuery = "",
  currentEnvironment = "normal",
  creativePrompt = "",
  isGeneratingCreative = false,
  onSetEnvironment,
  onSetGeneratingCreative,
  showDashboard = true,
  onSetShowDashboard,
  activeWidget,
  widgetData,
  onCloseWidget,
  systemHealth,
  isCorrecting,
  onTriggerCorrection,
  onSimulateStatus,
  avatarMode = "orbital",
  onToggleAvatarMode,
}: Props) {  const { lead, rest } = promptParts(prompt);
  const [micVolume, setMicVolume] = useState(0);
  const [voiceVolume, setVoiceVolume] = useState(0);
  const [reasoningSteps, setReasoningSteps] = useState<LogStep[]>([]);
  const [creativeStep, setCreativeStep] = useState(0);

  useEffect(() => {
    if (!isGeneratingCreative) {
      setCreativeStep(0);
      return;
    }

    const interval = setInterval(() => {
      setCreativeStep((prev) => {
        if (prev >= 3) {
          clearInterval(interval);
          setTimeout(() => {
            if (onSetGeneratingCreative && onSetEnvironment) {
              onSetGeneratingCreative(false);
              onSetEnvironment("creative");
            }
          }, 800);
          return 3;
        }
        return prev + 1;
      });
    }, 1200);

    return () => clearInterval(interval);
  }, [isGeneratingCreative]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Web Audio mic analyser
  useEffect(() => {
    if (!listening) {
      setMicVolume(0);
      return;
    }

    let audioContext: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    let stream: MediaStream | null = null;
    let animationFrameId: number;

    async function initAudio() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 64;
        source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateVolume = () => {
          if (!analyser) return;
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;
          setMicVolume(average / 128); // Normalize to 0-1 approx
          animationFrameId = requestAnimationFrame(updateVolume);
        };
        updateVolume();
      } catch (err) {
        console.warn("Falha ao acessar microfone para efeitos visuais", err);
      }
    }

    initAudio();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (source) source.disconnect();
      if (audioContext) audioContext.close();
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [listening]);

  // Periodic voice envelope simulator when speaking
  useEffect(() => {
    if (state !== "speaking") {
      setVoiceVolume(0);
      return;
    }

    let animationFrameId: number;
    const startTime = Date.now();

    const updateVoice = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const base = Math.sin(elapsed * 18) * Math.cos(elapsed * 8);
      const noise = Math.sin(elapsed * 45) * 0.2;
      const rawVal = Math.max(0.2, base + noise + 0.6); // scale from 0.2 to 1.2
      setVoiceVolume(rawVal);
      animationFrameId = requestAnimationFrame(updateVoice);
    };

    updateVoice();

    return () => cancelAnimationFrame(animationFrameId);
  }, [state]);

  // Handle reasoning logs progression
  useEffect(() => {
    const isThinking = state === "thinking";
    if (!isThinking) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (state === "idle") {
        setElapsedTime(0);
        setReasoningSteps([]);
      }
      return;
    }

    // Set initial steps
    const steps = getContextualSteps(lastUserQuery || input);
    setReasoningSteps(steps.map((s, idx) => (idx === 0 ? { ...s, status: "active" } : s)));
    setElapsedTime(0);

    const startTime = Date.now();
    timerRef.current = window.setInterval(() => {
      setElapsedTime(Number(((Date.now() - startTime) / 1000).toFixed(1)));
    }, 100);

    // Progress through steps
    const interval = Math.max(400, Math.min(800, 2500 / steps.length));
    const timeouts: number[] = [];

    steps.forEach((_, index) => {
      if (index === 0) return;
      const timeout = window.setTimeout(() => {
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
  }, [state, lastUserQuery]);

  // Mark last step completed when transitioning away from thinking
  useEffect(() => {
    if (state === "speaking" || state === "idle") {
      setReasoningSteps((prev) =>
        prev.map((s) => (s.status === "active" ? { ...s, status: "completed" } : s))
      );
    }
  }, [state]);

  // Dynamically calculate greeting based on local time
  const getGreeting = () => {
    const hour = new Date().getHours();
    const cleanName = userName ? userName.split(" ")[0] : "Marco";
    if (hour >= 5 && hour < 12) return `Bom dia, ${cleanName}.`;
    if (hour >= 12 && hour < 18) return `Boa tarde, ${cleanName}.`;
    return `Boa noite, ${cleanName}.`;
  };

  // Determine active visual volume multiplier (mic or voice)
  const currentVolume = listening ? micVolume : state === "speaking" ? voiceVolume : 0;
  const activeScale = 1 + currentVolume * 0.15;
  const activeGlowScale = 1 + currentVolume * 0.4;

  return (
    <div className={cn("hud-screen", currentEnvironment && `env-${currentEnvironment}`, activeWidget && "has-active-widget")}>
      {isGeneratingCreative && (
        <div className="creative-generating-overlay">
          <div className="creative-generating-box">
            <h3 className="creative-generating-title">ATHENAS CREATIVE ENGINE</h3>
            <p style={{ color: "#a1a1aa", fontSize: "0.9rem", marginBottom: 20 }}>
              Gerando ambiente para: <strong style={{ color: "#818cf8" }}>"{creativePrompt}"</strong>
            </p>
            <div className="creative-generating-steps">
              <div className={cn("creative-generating-step", creativeStep === 0 && "active", creativeStep > 0 && "completed")}>
                {creativeStep > 0 ? "✓" : creativeStep === 0 ? <div className="creative-spinner" /> : <div className="creative-dot" />}
                <span>Processando prompt conceitual...</span>
              </div>
              <div className={cn("creative-generating-step", creativeStep === 1 && "active", creativeStep > 1 && "completed")}>
                {creativeStep > 1 ? "✓" : creativeStep === 1 ? <div className="creative-spinner" /> : <div className="creative-dot" />}
                <span>Sintetizando arquitetura e iluminação...</span>
              </div>
              <div className={cn("creative-generating-step", creativeStep === 2 && "active", creativeStep > 2 && "completed")}>
                {creativeStep > 2 ? "✓" : creativeStep === 2 ? <div className="creative-spinner" /> : <div className="creative-dot" />}
                <span>Gerando texturas e hologramas 3D...</span>
              </div>
              <div className={cn("creative-generating-step", creativeStep === 3 && "active", creativeStep > 3 && "completed")}>
                {creativeStep >= 3 ? "✓" : <div className="creative-dot" />}
                <span>Estabilizando ambiente dinâmico...</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="hud-main-layout">
        {!activeWidget && (
          <div className="hud-chat-column">
            <div className="hud-toolbar">
            <button type="button" className="hud-icon-btn" onClick={onOpenSettings} aria-label="Configurações">
              ⚙
            </button>
            <button type="button" className="hud-icon-btn" onClick={onClose} aria-label="Minimizar">
              ×
            </button>
          </div>

          <button
            type="button"
            className="hud-stage"
            onClick={onActivate}
            aria-label="Ativar microfone"
          >
            <AvatarManager
              mode={avatarMode}
              state={state}
              emotion={emotion}
              listening={listening}
              voiceVolume={voiceVolume}
              micVolume={micVolume}
              activeScale={activeScale}
              activeGlowScale={activeGlowScale}
              onToggleMode={onToggleAvatarMode}
            />
          </button>
          <div className="hud-copy">
            <p className="hud-prompt">
              {lead ? (
                <>
                  <span className="hud-prompt-highlight">{lead}</span>
                  {rest}
                </>
              ) : (
                prompt
              )}
            </p>
            <p className="hud-tagline">{tagline}</p>

            {/* Reasoning logs panel */}
            {(state === "thinking" || reasoningSteps.length > 0) && (
              <div className="hud-logs">
                <div className="hud-log-title">
                  <span>TELEMETRIA DE PROCESSAMENTO</span>
                  <span>{elapsedTime > 0 ? `${elapsedTime.toFixed(1)}s` : "Aguardando..."}</span>
                </div>
                <div className="hud-log-list">
                  {reasoningSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "hud-log-item",
                        step.status === "active" && "active",
                        step.status === "completed" && "completed"
                      )}
                    >
                      {step.status === "completed" ? (
                        <span>✓</span>
                      ) : step.status === "active" ? (
                        <div className="hud-log-spinner" />
                      ) : (
                        <span>•</span>
                      )}
                      <span>{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Written Response caption */}
            {showWrittenResponse && caption && state !== "thinking" && (
              <p className="hud-caption" aria-live="polite">
                {caption}
              </p>
            )}

            {showWrittenResponse && allowTextInput && (
              <div className="hud-input-row">
                <input
                  type="text"
                  value={input}
                  placeholder='Ex: "Consultar academia" ou "Verificar clientes"'
                  onChange={(e) => onInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onSend();
                    }
                  }}
                />
                <button type="button" className="hud-send-btn" disabled={loading || !input.trim()} onClick={onSend}>
                  Enviar
                </button>
              </div>
            )}
          </div>
        </div>
        )}

        {/* Jarvis Dashboard no lado direito (ou tela cheia) */}
        {showDashboard && (
          <div
            className={cn("hud-dashboard-column", activeWidget && "hud-dashboard-column--widget")}
            style={activeWidget ? { width: "100%", maxWidth: "none", flex: 1, paddingLeft: "30px" } : undefined}
          >
            <div className={cn("jarvis-dashboard", activeWidget && "jarvis-dashboard--widget")} style={activeWidget ? { width: "100%", maxWidth: "none", minHeight: "80vh" } : undefined}>
              <div className="jarvis-dashboard-header">
                <h4 className="jarvis-greeting">{activeWidget ? "Central de Widgets" : getGreeting()}</h4>
                <button
                  type="button"
                  className="jarvis-close-btn"
                  onClick={() => {
                    if (activeWidget && onCloseWidget) {
                      onCloseWidget();
                    } else if (onSetShowDashboard) {
                      onSetShowDashboard(false);
                    }
                  }}
                  title={activeWidget ? "Fechar Widget" : "Fechar Dashboard"}
                >
                  ×
                </button>
              </div>

              {activeWidget ? (
                <WidgetContainer widgetId={activeWidget} data={widgetData} />
              ) : systemHealth ? (
                <>
                  <div className="jarvis-grid">
                    <div className="jarvis-card">
                      <span className="jarvis-card-label">STATUS</span>
                      <div className={cn("jarvis-card-value jarvis-card-status", systemHealth.color)}>
                        <span className={cn("jarvis-status-dot", systemHealth.color)} style={{ 
                          background: systemHealth.color === "green" ? "#10b981" 
                                    : systemHealth.color === "blue" ? "#3b82f6"
                                    : systemHealth.color === "yellow" ? "#fbbf24"
                                    : systemHealth.color === "orange" ? "#f97316"
                                    : systemHealth.color === "red" ? "#ef4444"
                                    : systemHealth.color === "purple" ? "#a855f7"
                                    : systemHealth.color === "black-red" ? "#dc2626"
                                    : "#dc2626",
                          boxShadow: `0 0 8px ${systemHealth.color === "green" ? "#10b981" 
                                    : systemHealth.color === "blue" ? "#3b82f6"
                                    : systemHealth.color === "yellow" ? "#fbbf24"
                                    : systemHealth.color === "orange" ? "#f97316"
                                    : systemHealth.color === "red" ? "#ef4444"
                                    : systemHealth.color === "purple" ? "#a855f7"
                                    : systemHealth.color === "black-red" ? "#dc2626"
                                    : "#dc2626"}`
                        }} />
                        <span className={cn("jarvis-card-value", systemHealth.color)}>{systemHealth.status}</span>
                      </div>
                    </div>
                    <div className="jarvis-card">
                      <span className="jarvis-card-label">COR</span>
                      <span className={cn("jarvis-card-value", systemHealth.color)} style={{ textTransform: "uppercase" }}>
                        {systemHealth.color === "green" ? "VERDE"
                          : systemHealth.color === "blue" ? "AZUL"
                          : systemHealth.color === "yellow" ? "AMARELO"
                          : systemHealth.color === "orange" ? "LARANJA"
                          : systemHealth.color === "red" ? "VERMELHO"
                          : systemHealth.color === "purple" ? "ROXO"
                          : "PRETO / BRILHO VERMELHO"}
                      </span>
                    </div>
                    <div className="jarvis-card">
                      <span className="jarvis-card-label">CPU</span>
                      <span className={cn("jarvis-card-value", systemHealth.cpu > 80 ? "red" : systemHealth.cpu > 60 ? "amber" : "cyan")}>
                        {systemHealth.cpu}%
                      </span>
                    </div>
                    <div className="jarvis-card">
                      <span className="jarvis-card-label">MEMÓRIA</span>
                      <span className={cn("jarvis-card-value", systemHealth.memory > 80 ? "red" : systemHealth.memory > 60 ? "amber" : "cyan")}>
                        {systemHealth.memory}%
                      </span>
                    </div>
                    <div className="jarvis-card">
                      <span className="jarvis-card-label">BANCO DE DADOS</span>
                      <span className={cn("jarvis-card-value", systemHealth.db === "ONLINE" ? "green" : systemHealth.db === "LENTO" ? "orange" : "red")}>
                        {systemHealth.db}
                      </span>
                    </div>
                    <div className="jarvis-card">
                      <span className="jarvis-card-label">API OPENAI</span>
                      <span className={cn("jarvis-card-value", systemHealth.openai === "ONLINE" ? "green" : "red")}>
                        {systemHealth.openai}
                      </span>
                    </div>
                    <div className="jarvis-card" style={{ gridColumn: "span 2" }}>
                      <span className="jarvis-card-label">IA FILHAS</span>
                      <span className="jarvis-card-value cyan">
                        {systemHealth.daughtersOnline}/{systemHealth.daughtersTotal} ONLINE
                      </span>
                    </div>
                    <div className="jarvis-card" style={{ gridColumn: "span 2" }}>
                      <span className="jarvis-card-label">ÚLTIMO ERRO</span>
                      <span className={cn("jarvis-card-value", systemHealth.lastError === "Nenhum" ? "cyan" : "red")} style={{ fontSize: "0.85rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {systemHealth.lastError}
                      </span>
                    </div>
                  </div>

                  {/* Warning panel with auto-correction action */}
                  {systemHealth.problem && (
                    <div className={cn("health-warning-box", systemHealth.color)}>
                      <h5 className="health-warning-title">Problema Detectado</h5>
                      <p className="health-warning-desc">{systemHealth.problem}</p>
                      {systemHealth.recommendedAction && (
                        <p className="health-warning-action">
                          Ação Recomendada: <strong>{systemHealth.recommendedAction}</strong>
                        </p>
                      )}
                      {systemHealth.actionAvailable && onTriggerCorrection && (
                        <button 
                          type="button" 
                          className="btn-correct" 
                          disabled={isCorrecting}
                          onClick={onTriggerCorrection}
                        >
                          {isCorrecting ? "EXECUTANDO CORREÇÃO..." : "CORRIGIR AUTOMATICAMENTE"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Simulation Panel */}
                  {onSimulateStatus && (
                    <div className="simulator-box">
                      <h6 className="simulator-title">🧪 SIMULADOR DE STATUS</h6>
                      <div className="simulator-buttons">
                        <button type="button" className={cn("btn-sim", systemHealth.color === "green" && "active")} onClick={() => onSimulateStatus("green")}>
                          🟢 Saudável
                        </button>
                        <button type="button" className={cn("btn-sim", systemHealth.color === "blue" && "active")} onClick={() => onSimulateStatus("blue")}>
                          🔵 Estudando
                        </button>
                        <button type="button" className={cn("btn-sim", systemHealth.color === "yellow" && "active")} onClick={() => onSimulateStatus("yellow")}>
                          🟡 Alerta Recursos
                        </button>
                        <button type="button" className={cn("btn-sim", systemHealth.color === "orange" && "active")} onClick={() => onSimulateStatus("orange")}>
                          🟠 Falha Academia
                        </button>
                        <button type="button" className={cn("btn-sim", systemHealth.color === "red" && "active")} onClick={() => onSimulateStatus("red")}>
                          🔴 Banco Offline
                        </button>
                        <button type="button" className={cn("btn-sim", systemHealth.color === "purple" && "active")} onClick={() => onSimulateStatus("purple")}>
                          🟣 Manutenção
                        </button>
                        <button type="button" className={cn("btn-sim", systemHealth.color === "black-red" && "active")} style={{ gridColumn: "span 2" }} onClick={() => onSimulateStatus("black-red")}>
                          ⚫ Invasão Detectada
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
