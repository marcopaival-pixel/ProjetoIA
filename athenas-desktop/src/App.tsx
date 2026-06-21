import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchConfig,
  getDesktopChannel,
  getProductName,
  loadSession,
  login,
  logout,
  openExternalUrl,
  refreshSession,
  sendChat,
  type AuthSession,
  type ChatAction,
  type DesktopConfig,
  type EligibleChildAI,
} from "./lib/api";
import {
  clearDesktopPreferences,
  loadAvatarModePreference,
  loadShowWrittenPreference,
  loadTextInputPreference,
  loadVoicePreference,
  saveAvatarModePreference,
  saveShowWrittenPreference,
  saveTextInputPreference,
  saveVoicePreference,
} from "./lib/preferences";
import {
  AVATAR_MODE_LABELS,
  DEFAULT_AVATAR_MODE,
  resolveAvatarCommandFromText,
  toggleAvatarMode,
  type AvatarMode,
} from "./lib/avatar";
import { hideToWidget, openHudWindow, openLoginWindow, type WindowUiMode } from "./lib/window";
import { useVoiceInput } from "./hooks/useVoiceInput";
import { useWakeWord } from "./hooks/useWakeWord";
import { speakReply } from "./components/Avatar";
import { MotherHud } from "./components/MotherHud";
import { SettingsMenu } from "./components/SettingsMenu";
import { WidgetOrb } from "./components/WidgetOrb";
import { resolveScreenFromText } from "./lib/mother-screens";
import { cn } from "./lib/cn";
import type { AvatarState } from "./lib/voice";

type Message = { role: "user" | "assistant"; content: string };

function hudPrompt(state: AvatarState, listening: boolean, voiceEnabled: boolean): string {
  if (listening || state === "listening") return "Ouvindo…";
  if (state === "thinking") return "Pensando…";
  if (state === "speaking") return "Falando…";
  if (state === "error") return "Tente novamente…";
  if (voiceEnabled) return "Pode falar…";
  return "Toque para interagir…";
}

export default function App() {
  const channel = getDesktopChannel();
  const productName = getProductName();
  const isMother = channel === "MOTHER";

  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [config, setConfig] = useState<DesktopConfig | null>(null);
  const [uiMode, setUiMode] = useState<WindowUiMode>(session ? "widget" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nexusOpen, setNexusOpen] = useState(false);
  const [avatarState, setAvatarState] = useState<AvatarState>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showWrittenResponse, setShowWrittenResponse] = useState(!isMother);
  const [allowTextInput, setAllowTextInput] = useState(!isMother);
  const [pendingChildAIs, setPendingChildAIs] = useState<EligibleChildAI[]>([]);
  const [selectedChildAIId, setSelectedChildAIId] = useState("");
  const [selectedVoice, setSelectedVoice] = useState(() => loadVoicePreference());
  const [currentEmotion, setCurrentEmotion] = useState<
    "normal" | "success" | "warning" | "error" | "learning" | "green" | "blue" | "yellow" | "orange" | "red" | "purple" | "black-red"
  >(isMother ? "green" : "normal");
  const [lastUserQuery, setLastUserQuery] = useState("");
  const [avatarMode, setAvatarMode] = useState<AvatarMode>(DEFAULT_AVATAR_MODE);

  const [currentEnvironment, setCurrentEnvironment] = useState<string>("normal");
  const [creativePrompt, setCreativePrompt] = useState<string>("");
  const [isGeneratingCreative, setIsGeneratingCreative] = useState<boolean>(false);
  const [showDashboard, setShowDashboard] = useState<boolean>(true);

  // Widget States
  const [activeWidget, setActiveWidget] = useState<string | null>(null);
  const [widgetData, setWidgetData] = useState<any>(null);

  // States for IA Mãe health monitor
  const [systemHealth, setSystemHealth] = useState({
    status: "SAUDÁVEL",
    color: "green" as "green" | "blue" | "yellow" | "orange" | "red" | "purple" | "black-red",
    cpu: 32,
    memory: 48,
    db: "ONLINE",
    openai: "ONLINE",
    daughtersOnline: 12,
    daughtersTotal: 12,
    lastError: "Nenhum",
    problem: "",
    recommendedAction: "",
    actionAvailable: false,
  });
  const [isCorrecting, setIsCorrecting] = useState(false);

  const handleSimulateStatus = useCallback((color: string) => {
    let nextHealth = {
      status: "SAUDÁVEL",
      color: "green" as "green" | "blue" | "yellow" | "orange" | "red" | "purple" | "black-red",
      cpu: 32,
      memory: 48,
      db: "ONLINE",
      openai: "ONLINE",
      daughtersOnline: 12,
      daughtersTotal: 12,
      lastError: "Nenhum",
      problem: "",
      recommendedAction: "",
      actionAvailable: false,
    };
    let voiceText = "";

    switch (color) {
      case "green":
        nextHealth = {
          status: "SAUDÁVEL",
          color: "green",
          cpu: 32,
          memory: 48,
          db: "ONLINE",
          openai: "ONLINE",
          daughtersOnline: 12,
          daughtersTotal: 12,
          lastError: "Nenhum",
          problem: "",
          recommendedAction: "",
          actionAvailable: false,
        };
        setCurrentEmotion("green");
        voiceText = "Status normalizado, Marco. Todos os sistemas e serviços estão operando normalmente.";
        break;
      case "blue":
        nextHealth = {
          status: "PROCESSANDO",
          color: "blue",
          cpu: 65,
          memory: 58,
          db: "ONLINE",
          openai: "ONLINE",
          daughtersOnline: 12,
          daughtersTotal: 12,
          lastError: "Nenhum",
          problem: "IA Mãe estudando documentos e gerando conhecimento para as IAs filhas.",
          recommendedAction: "Aguardar processamento",
          actionAvailable: false,
        };
        setCurrentEmotion("blue");
        voiceText = "Marco, estou processando novos documentos para gerar conhecimento para as IAs filhas.";
        break;
      case "yellow":
        nextHealth = {
          status: "ALERTA",
          color: "yellow",
          cpu: 89,
          memory: 92,
          db: "ONLINE",
          openai: "ONLINE",
          daughtersOnline: 12,
          daughtersTotal: 12,
          lastError: "Uso de recursos elevado",
          problem: "Uso de recursos elevado no servidor principal. Fila de tarefas acumulando.",
          recommendedAction: "Otimizar fila de processos ou escalonar recursos",
          actionAvailable: true,
        };
        setCurrentEmotion("yellow");
        voiceText = "Marco, o uso de recursos está elevado no ecossistema Nexus. Recomendo otimizar a fila de processos.";
        break;
      case "orange":
        nextHealth = {
          status: "ALERTA",
          color: "orange",
          cpu: 45,
          memory: 52,
          db: "ONLINE",
          openai: "ONLINE",
          daughtersOnline: 11,
          daughtersTotal: 12,
          lastError: "IA Filha Academia offline",
          problem: "IA FILHA ACADEMIA OFFLINE. Falha de conexão detectada.",
          recommendedAction: "Reiniciar o serviço da IA Filha Academia",
          actionAvailable: true,
        };
        setCurrentEmotion("orange");
        voiceText = "Marco, detectei uma falha na IA Filha Academia. Já iniciei a correção automática. Deseja visualizar os detalhes?";
        break;
      case "red":
        nextHealth = {
          status: "ERRO CRÍTICO",
          color: "red",
          cpu: 12,
          memory: 24,
          db: "OFFLINE",
          openai: "ONLINE",
          daughtersOnline: 0,
          daughtersTotal: 12,
          lastError: "Banco de dados indisponível",
          problem: "BANCO DE DADOS INDISPONÍVEL. Falha crítica na conexão de rede.",
          recommendedAction: "Reiniciar container do banco de dados principal",
          actionAvailable: true,
        };
        setCurrentEmotion("red");
        voiceText = "Alerta crítico, Marco. O banco de dados principal está offline. Todo o ecossistema está comprometido.";
        break;
      case "purple":
        nextHealth = {
          status: "MANUTENÇÃO",
          color: "purple",
          cpu: 18,
          memory: 32,
          db: "ONLINE",
          openai: "ONLINE",
          daughtersOnline: 12,
          daughtersTotal: 12,
          lastError: "Nenhum",
          problem: "Modo manutenção. Atualização sendo instalada e deploy em em andamento.",
          recommendedAction: "Aguardar finalização do deploy",
          actionAvailable: false,
        };
        setCurrentEmotion("purple");
        voiceText = "Entrando em modo de manutenção. Atualizações pendentes estão sendo instaladas.";
        break;
      case "black-red":
        nextHealth = {
          status: "EMERGÊNCIA",
          color: "black-red",
          cpu: 98,
          memory: 95,
          db: "ONLINE",
          openai: "ONLINE",
          daughtersOnline: 12,
          daughtersTotal: 12,
          lastError: "Tentativa de login de IPs externos suspeitos",
          problem: "TENTATIVA DE INVASÃO DETECTADA. Múltiplos acessos não autorizados.",
          recommendedAction: "Bloquear IPs e ativar escudo de contenção",
          actionAvailable: true,
        };
        setCurrentEmotion("black-red");
        voiceText = "Emergência de segurança! Detectei uma tentativa de acesso não autorizado de múltiplos IPs externos. Ative o escudo imediatamente!";
        break;
    }

    setSystemHealth(nextHealth);

    if (voiceText && voiceEnabled) {
      setAvatarState("speaking");
      speakReply(voiceText, setAvatarState, selectedVoice);
    }
  }, [voiceEnabled, selectedVoice]);

  const handleTriggerCorrection = useCallback(() => {
    setIsCorrecting(true);
    setAvatarState("thinking");
    
    // Simulate auto-correction loader
    setTimeout(() => {
      setIsCorrecting(false);
      const healthyHealth = {
        status: "SAUDÁVEL",
        color: "green" as const,
        cpu: 32,
        memory: 48,
        db: "ONLINE",
        openai: "ONLINE",
        daughtersOnline: 12,
        daughtersTotal: 12,
        lastError: "Nenhum",
        problem: "",
        recommendedAction: "",
        actionAvailable: false,
      };
      setSystemHealth(healthyHealth);
      setCurrentEmotion("green");
      
      const restoredSpeech = "O serviço foi restabelecido com sucesso. Todos os sistemas estão online.";
      if (voiceEnabled) {
        setAvatarState("speaking");
        speakReply(restoredSpeech, setAvatarState, selectedVoice);
      } else {
        setAvatarState("idle");
      }
    }, 2500);
  }, [voiceEnabled, selectedVoice]);

  const handleAvatarModeChange = useCallback((mode: AvatarMode, speakConfirmation = false) => {
    setAvatarMode(mode);
    saveAvatarModePreference(mode);
    if (speakConfirmation && voiceEnabled) {
      speakReply(`Modo ${AVATAR_MODE_LABELS[mode]} ativado.`, setAvatarState, selectedVoice);
    }
  }, [voiceEnabled, selectedVoice]);

  const handleToggleAvatarMode = useCallback(() => {
    handleAvatarModeChange(toggleAvatarMode(avatarMode), true);
  }, [avatarMode, handleAvatarModeChange]);

  async function executeActions(actions: ChatAction[] | undefined) {
    if (!actions?.length) return;
    for (const action of actions) {
      if (action.type === "change_environment") {
        const envId = (action as any).environmentId;
        if (envId === "creative") {
          setCreativePrompt((action as any).prompt || "");
          setIsGeneratingCreative(true);
        } else {
          setCurrentEnvironment(envId);
        }
      }
      if (action.type === "toggle_dashboard") {
        setShowDashboard(!!(action as any).visible);
      }
      if (action.type === "show_widget") {
        setActiveWidget(action.widgetId || null);
        setWidgetData(action.data || null);
        if (action.widgetId) setShowDashboard(true);
      }
      if (action.type === "open_module" || action.type === "open_nexus" || action.type === "open_url") {
        if (action.url) await openExternalUrl(action.url);
      }
      if (action.type === "execute_local") {
        const program = (action as any).program;
        const args = (action as any).args || [];
        if (program && "__TAURI__" in window) {
          const { invoke } = await import("@tauri-apps/api/core");
          await invoke("execute_local_command", { program, args }).catch((e) => console.error(e));
        }
      }
      if (action.type === "switch_avatar" && action.mode) {
        handleAvatarModeChange(action.mode, false);
      }
    }
  }

  const handleSend = useCallback(
    async (text: string) => {
      if (!session || !text.trim()) return;
      const userMessage = text.trim();
      setInput("");
      setLastUserQuery(userMessage);

      const avatarCmd = resolveAvatarCommandFromText(userMessage, avatarMode);
      if (avatarCmd.matched) {
        handleAvatarModeChange(avatarCmd.mode, false);
        setLoading(false);
        setAvatarState("idle");
        if (showWrittenResponse) {
          setMessages((prev) => [
            ...prev,
            { role: "user", content: userMessage },
            { role: "assistant", content: avatarCmd.reply },
          ]);
        }
        if (voiceEnabled) {
          speakReply(avatarCmd.reply, setAvatarState, selectedVoice);
        }
        return;
      }

      const userMessageLower = userMessage.toLowerCase();
      
      const resolved = resolveScreenFromText(userMessage);
      if (resolved) {
        setActiveWidget(resolved.screenId);
        setWidgetData(resolved.data);
        setShowDashboard(true);
        setLoading(false);
        setAvatarState("idle");
        if (showWrittenResponse) {
          setMessages((prev) => [
            ...prev,
            { role: "user", content: userMessage },
            { role: "assistant", content: `Aqui está o painel de ${resolved.name}!` },
          ]);
        }
        if (voiceEnabled) {
          speakReply(`Aqui está o painel de ${resolved.name} na sua tela.`, setAvatarState, selectedVoice);
        }
        return;
      }

      if (userMessageLower.includes("treino") || userMessageLower.includes("academia") || userMessageLower.includes("treinamento")) {
        setCurrentEmotion("learning");
      } else {
        setCurrentEmotion("normal");
      }

      if (showWrittenResponse) {
        setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
      }
      setAvatarState("thinking");
      setLoading(true);
      try {
        const response = await sendChat(
          session.accessToken,
          userMessage,
          conversationId,
          config?.defaultChildAIId
        );
        setConversationId(response.conversationId);
        if (showWrittenResponse) {
          setMessages((prev) => [...prev, { role: "assistant", content: response.reply }]);
        }
        await executeActions(response.actions);

        // Analisar resposta da Athenas para definir emoção
        const replyLower = response.reply.toLowerCase();
        if (replyLower.includes("erro") || replyLower.includes("falha") || replyLower.includes("não foi possível") || replyLower.includes("desculpe")) {
          setCurrentEmotion("error");
        } else if (replyLower.includes("sucesso") || replyLower.includes("concluído") || replyLower.includes("concluída") || replyLower.includes("feito") || replyLower.includes("pronto")) {
          setCurrentEmotion("success");
        } else if (replyLower.includes("atenção") || replyLower.includes("alerta") || replyLower.includes("pendente") || replyLower.includes("importante")) {
          setCurrentEmotion("warning");
        } else if (replyLower.includes("treinamento") || replyLower.includes("aprendendo") || replyLower.includes("conhecimento")) {
          setCurrentEmotion("learning");
        } else {
          setCurrentEmotion("normal");
        }

        if (voiceEnabled) {
          speakReply(response.reply, setAvatarState, selectedVoice);
        } else {
          setAvatarState("idle");
        }
      } catch (err) {
        setAvatarState("error");
        setCurrentEmotion("error");
        const message = err instanceof Error ? err.message : "Erro ao enviar mensagem";
        if (showWrittenResponse) {
          setMessages((prev) => [...prev, { role: "assistant", content: message }]);
        }
      } finally {
        setLoading(false);
      }
    },
    [session, showWrittenResponse, conversationId, config?.defaultChildAIId, voiceEnabled, selectedVoice, avatarMode, handleAvatarModeChange]
  );

  const voice = useVoiceInput({
    enabled: voiceEnabled && uiMode === "hud",
    onTranscript: (text) => void handleSend(text),
    onStateChange: setAvatarState,
  });

  const personaName = config?.personaName ?? (isMother ? "Athenas IA Mãe" : "Athenas");
  const wakeKeywords = useMemo(() => {
    const words = ["nexus", "athenas", personaName.toLowerCase()];
    return [...new Set(words.flatMap((w) => w.split(/\s+/)).filter(Boolean))];
  }, [personaName]);

  const openHud = useCallback(async () => {
    setUiMode("hud");
    await openHudWindow();
    if (voiceEnabled && voice.supported) {
      window.setTimeout(() => voice.toggleListen(), 350);
    }
  }, [voice, voiceEnabled]);

  const collapseToWidget = useCallback(async () => {
    voice.stopListen();
    setSettingsOpen(false);
    setNexusOpen(false);
    setUiMode("widget");
    await hideToWidget();
  }, [voice]);

  useWakeWord({
    enabled: uiMode === "widget" && !!session && voiceEnabled,
    keywords: wakeKeywords,
    onWake: () => void openHud(),
  });

  useEffect(() => {
    if (!session) {
      setUiMode("login");
      void openLoginWindow();
      return;
    }
    void bootstrap(session);
  }, [session?.accessToken]);

  useEffect(() => {
    const onOpenHud = () => void openHud();
    const onOpenNexus = () => {
      void openHud().then(() => setNexusOpen(true));
    };
    window.addEventListener("athenas-open-hud", onOpenHud);
    window.addEventListener("athenas-open-nexus", onOpenNexus);
    return () => {
      window.removeEventListener("athenas-open-hud", onOpenHud);
      window.removeEventListener("athenas-open-nexus", onOpenNexus);
    };
  }, [openHud]);

  useEffect(() => {
    if (nexusOpen) {
      setCurrentEnvironment("centro_comando");
    } else {
      setCurrentEnvironment("normal");
    }
  }, [nexusOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && uiMode === "hud") {
        e.preventDefault();
        void collapseToWidget();
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        void openHud();
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        void openHud().then(() => setNexusOpen(true));
      }
      if (e.ctrlKey && e.key === " " && uiMode === "hud") {
        e.preventDefault();
        voice.toggleListen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [uiMode, openHud, collapseToWidget, voice]);

  async function bootstrap(current: AuthSession) {
    try {
      const cfg = await fetchConfig(current.accessToken);
      setConfig(cfg);
      setVoiceEnabled(cfg.voice?.enabled ?? true);

      const serverWritten = cfg.showWrittenResponse ?? !isMother;
      const serverTextInput = isMother ? false : true;
      setShowWrittenResponse(loadShowWrittenPreference(serverWritten));
      setAllowTextInput(loadTextInputPreference(serverTextInput));
      setAvatarMode(
        loadAvatarModePreference(
          (cfg.avatar?.mode as AvatarMode | undefined) ?? DEFAULT_AVATAR_MODE
        )
      );

      if (messages.length === 0) {
        const persona = cfg.personaName ?? (isMother ? "Athenas IA Mãe" : "Athenas");
        const greeting = `Olá${cfg.user?.name ? `, ${cfg.user.name.split(" ")[0]}` : ""}. Sou ${persona}. Como posso ajudar?`;
        setMessages([{ role: "assistant", content: greeting }]);
      }

      setUiMode("widget");
      await hideToWidget();
    } catch {
      try {
        const refreshed = await refreshSession(current);
        if (refreshed) setSession(refreshed);
      } catch {
        setSession(null);
        setError("Sessão expirada. Faça login novamente.");
      }
    }
  }

  async function handleLogin(e: FormEvent, childAIId?: string) {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (!childAIId) setPendingChildAIs([]);
    try {
      const newSession = await login(email, password, childAIId);
      setSession(newSession);
      setPendingChildAIs([]);
    } catch (err) {
      const selectionErr = err as Error & { selectionRequired?: { eligibleChildAIs: EligibleChildAI[] } };
      if (selectionErr.selectionRequired?.eligibleChildAIs?.length) {
        setPendingChildAIs(selectionErr.selectionRequired.eligibleChildAIs);
        setSelectedChildAIId(selectionErr.selectionRequired.eligibleChildAIs[0]?.id ?? "");
        setError("Selecione qual IA Filha deseja usar neste computador.");
      } else {
        setError(err instanceof Error ? err.message : "Falha no login");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmChildAI(e: FormEvent) {
    if (!selectedChildAIId) return;
    await handleLogin(e, selectedChildAIId);
  }

  async function handleLogout() {
    if (session) await logout(session);
    setSession(null);
    setConfig(null);
    setMessages([]);
    setConversationId(undefined);
    setNexusOpen(false);
    setSettingsOpen(false);
    setPendingChildAIs([]);
    clearDesktopPreferences();
    setUiMode("login");
    await openLoginWindow();
  }

  function handleAvatarModeSelect(mode: AvatarMode) {
    handleAvatarModeChange(mode, false);
  }

  function handleShowWrittenChange(value: boolean) {
    setShowWrittenResponse(value);
    saveShowWrittenPreference(value);
    if (!value) {
      setAllowTextInput(false);
      saveTextInputPreference(false);
    }
  }

  function handleTextInputChange(value: boolean) {
    setAllowTextInput(value);
    saveTextInputPreference(value);
  }

  const loginSubtitle = isMother
    ? "Assistente da IA Mãe conectada ao Nexus Admin"
    : "Assistente executiva conectada à sua IA Filha";

  const lastAssistantMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === "assistant") return messages[i].content;
    }
    return "";
  }, [messages]);

  const hudTagline = isMother
    ? "A IA MÃE CAPTA, ENTENDE E RESPONDE."
    : "A IA FILHA CAPTA, ENTENDE E RESPONDE.";

  if (!session) {
    return (
      <div className="app-shell">
        <div className="login-screen">
          <form className="login-card" onSubmit={(e) => void handleLogin(e)}>
            <div className="brand">
              <div className={cn("brand-orb", isMother && "mother")} />
              <div>
                <h1>{productName}</h1>
                <p>{loginSubtitle}</p>
              </div>
            </div>
            {error && <p className="error-text">{error}</p>}

            {pendingChildAIs.length > 0 ? (
              <div className="field">
                <label>IA Filha do desktop</label>
                <div className="child-ai-options">
                  {pendingChildAIs.map((child) => (
                    <label key={child.id} className="child-ai-option">
                      <input
                        type="radio"
                        name="childAI"
                        checked={selectedChildAIId === child.id}
                        onChange={() => setSelectedChildAIId(child.id)}
                      />
                      <span className="child-ai-dot" style={{ background: child.primaryColor }} />
                      {child.name}
                    </label>
                  ))}
                </div>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={loading || !selectedChildAIId}
                  onClick={(e) => void handleConfirmChildAI(e)}
                  style={{ marginTop: 12, width: "100%" }}
                >
                  {loading ? "Confirmando..." : "Continuar com esta IA"}
                </button>
              </div>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
                <div className="field">
                  <label htmlFor="password">Senha</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                </div>
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  {loading ? "Entrando..." : "Entrar"}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("app-shell", uiMode === "widget" && "widget-mode", uiMode === "hud" && "hud-mode")}>
      {nexusOpen && config?.nexusUrl && uiMode === "hud" && (
        <div className="nexus-frame">
          <header>
            <strong>Modo Nexus — {config.tenantName}</strong>
            <button className="btn btn-secondary" type="button" onClick={() => setNexusOpen(false)}>
              Fechar
            </button>
          </header>
          <iframe title="Nexus" src={config.nexusUrl} />
        </div>
      )}

      {uiMode === "widget" && (
        <WidgetOrb state={avatarState} listening={false} onClick={() => void openHud()} />
      )}

      {uiMode === "hud" && (
        <MotherHud
          state={avatarState}
          listening={voice.listening}
          prompt={hudPrompt(avatarState, voice.listening, voiceEnabled)}
          tagline={hudTagline}
          caption={lastAssistantMessage}
          showWrittenResponse={showWrittenResponse}
          allowTextInput={allowTextInput}
          input={input}
          loading={loading}
          onInputChange={setInput}
          onSend={() => void handleSend(input)}
          onActivate={() => voice.toggleListen()}
          onClose={() => void collapseToWidget()}
          onOpenSettings={() => setSettingsOpen(true)}
          emotion={currentEmotion}
          userName={config?.user?.name ?? undefined}
          lastUserQuery={lastUserQuery}
          hasMessages={messages.some((m) => m.role === "user")}
          currentEnvironment={currentEnvironment}
          creativePrompt={creativePrompt}
          isGeneratingCreative={isGeneratingCreative}
          onSetEnvironment={setCurrentEnvironment}
          onSetGeneratingCreative={setIsGeneratingCreative}
          showDashboard={showDashboard}
          onSetShowDashboard={setShowDashboard}
          activeWidget={activeWidget}
          widgetData={widgetData}
          onCloseWidget={() => setActiveWidget(null)}
          systemHealth={isMother ? systemHealth : undefined}
          isCorrecting={isMother ? isCorrecting : undefined}
          onTriggerCorrection={isMother ? handleTriggerCorrection : undefined}
          onSimulateStatus={isMother ? handleSimulateStatus : undefined}
          avatarMode={isMother ? avatarMode : undefined}
          onToggleAvatarMode={isMother ? handleToggleAvatarMode : undefined}
        />
      )}

      <SettingsMenu
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showWrittenResponse={showWrittenResponse}
        allowTextInput={allowTextInput}
        voiceEnabled={voiceEnabled}
        isMother={isMother}
        avatarMode={avatarMode}
        onAvatarModeChange={handleAvatarModeSelect}
        selectedVoice={selectedVoice}
        onShowWrittenChange={handleShowWrittenChange}
        onTextInputChange={handleTextInputChange}
        onVoiceChange={setVoiceEnabled}
        onVoiceSelect={(voiceName) => {
          setSelectedVoice(voiceName);
          saveVoicePreference(voiceName);
        }}
        onOpenNexus={() => {
          setSettingsOpen(false);
          setNexusOpen(true);
        }}
        onLogout={() => void handleLogout()}
      />
    </div>
  );
}
