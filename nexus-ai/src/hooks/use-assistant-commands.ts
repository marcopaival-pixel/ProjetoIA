import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useUiSettings } from "@/contexts/ui-settings-context";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { useWeather } from "@/contexts/weather-context";
import {
  dispatchMotherScreen,
  resolveMotherScreenFromText,
  parseWeatherWidgetData,
} from "@/lib/mother-screens/commands";
import { resolveAvatarCommandFromText } from "@/lib/avatar";

export type AssistantCommandFeedback = {
  text: string;
  action: () => void;
  shouldClose?: boolean;
};

export function useAssistantCommands(options?: { enableOrchestration?: boolean }) {
  const enableOrchestration = options?.enableOrchestration ?? true;
  const router = useRouter();
  const { uiSettings, updateUiSettings } = useUiSettings();
  const { availableAIs, summonAI, dismissAI, dismissAll } = useChildrenAi();
  const { city } = useWeather();

  const parseCommand = useCallback(
    (transcript: string): AssistantCommandFeedback | null => {
      const lower = transcript.toLowerCase();

      if (enableOrchestration) {
        const avatarCmd = resolveAvatarCommandFromText(transcript, uiSettings.avatarMode);
        if (avatarCmd.matched) {
          return {
            text: avatarCmd.reply,
            action: () => updateUiSettings({ avatarMode: avatarCmd.mode }),
            shouldClose: false,
          };
        }
      }

      const resolved = resolveMotherScreenFromText(lower);
      if (resolved) {
        return {
          text: `Abrindo o painel de ${resolved.screen.name} na sua tela.`,
          action: () => {
            const data =
              resolved.screenId === "weather"
                ? parseWeatherWidgetData(transcript, city || "São Paulo, SP")
                : resolved.data;
            dispatchMotherScreen(resolved.screenId, data);
          },
          shouldClose: true,
        };
      }

      // UI Commands
      if (/ocultar\s+transcri[çc][ãa]o/i.test(lower)) {
        return {
          text: "Ocultando transcrição.",
          action: () => {
            console.log("[Audit Log] Voz: Ocultar transcrição");
            updateUiSettings({ showTranscription: false });
          },
          shouldClose: false
        };
      }
      if (/mostrar\s+transcri[çc][ãa]o/i.test(lower)) {
        return {
          text: "Exibindo transcrição.",
          action: () => {
            console.log("[Audit Log] Voz: Mostrar transcrição");
            updateUiSettings({ showTranscription: true });
          },
          shouldClose: false
        };
      }
      // Controle de exibição de texto por voz
      if (/mostrar\s+texto/i.test(lower)) {
        return {
          text: "Exibindo texto na tela.",
          action: () => {
            console.log("[Audit Log] Voz: Mostrar texto");
            updateUiSettings({ showTranscription: true, responseMode: "voice_and_text" });
          },
          shouldClose: false
        };
      }
      if (/ocultar\s+texto/i.test(lower)) {
        return {
          text: "Ocultando texto. Responderei apenas por voz.",
          action: () => {
            console.log("[Audit Log] Voz: Ocultar texto");
            updateUiSettings({ showTranscription: false, responseMode: "voice_only" });
          },
          shouldClose: false
        };
      }
      if (/responder\s+apenas\s+por\s+voz/i.test(lower)) {
        return {
          text: "Certo, responderei apenas por voz agora.",
          action: () => {
            console.log("[Audit Log] Voz: Responder apenas por voz");
            updateUiSettings({ responseMode: "voice_only" });
          },
          shouldClose: false
        };
      }
      if (/responder\s+apenas\s+por\s+texto/i.test(lower)) {
        return {
          text: "A partir de agora responderei apenas por texto.",
          action: () => {
            console.log("[Audit Log] Voz: Responder apenas por texto");
            updateUiSettings({ responseMode: "text_only" });
          },
          shouldClose: false
        };
      }
      if (/responder\s+por\s+voz\s+e\s+texto/i.test(lower)) {
        return {
          text: "Responderei usando voz e texto.",
          action: () => {
            console.log("[Audit Log] Voz: Responder por voz e texto");
            updateUiSettings({ responseMode: "voice_and_text" });
          },
          shouldClose: false
        };
      }
      if (/ocultar\s+hist[óo]rico/i.test(lower)) {
        return {
          text: "Ocultando histórico da conversa.",
          action: () => {
            console.log("[Audit Log] Voz: Ocultar histórico");
            updateUiSettings({ showHistory: false });
          },
          shouldClose: false
        };
      }
      if (/mostrar\s+hist[óo]rico/i.test(lower)) {
        return {
          text: "Exibindo histórico da conversa.",
          action: () => {
            console.log("[Audit Log] Voz: Mostrar histórico");
            updateUiSettings({ showHistory: true });
          },
          shouldClose: false
        };
      }
      if (/ativar\s+modo\s+escuro/i.test(lower)) {
        return {
          text: "Modo escuro ativado.",
          action: () => {
            console.log("[Audit Log] Voz: Ativar modo escuro");
            updateUiSettings({ theme: "dark" });
          },
          shouldClose: false
        };
      }
      if (/ativar\s+modo\s+claro/i.test(lower)) {
        return {
          text: "Modo claro ativado.",
          action: () => {
            console.log("[Audit Log] Voz: Ativar modo claro");
            updateUiSettings({ theme: "light" });
          },
          shouldClose: false
        };
      }
      if (/aumentar\s+fonte/i.test(lower)) {
        return {
          text: "Aumentando o tamanho da fonte.",
          action: () => {
            console.log("[Audit Log] Voz: Aumentar fonte");
            updateUiSettings({ fontSize: "large" });
          },
          shouldClose: false
        };
      }
      if (/diminuir\s+fonte/i.test(lower)) {
        return {
          text: "Diminuindo o tamanho da fonte.",
          action: () => {
            console.log("[Audit Log] Voz: Diminuir fonte");
            updateUiSettings({ fontSize: "small" });
          },
          shouldClose: false
        };
      }
      if (/ativar\s+modo\s+jarvis/i.test(lower)) {
        return {
          text: "Iniciando modo de alta performance.",
          action: () => {
            console.log("[Audit Log] Voz: Ativar modo Jarvis");
            updateUiSettings({ jarvisMode: true, theme: "dark", showTranscription: false });
          },
          shouldClose: false
        };
      }
      if (/desativar\s+anima[çc][õo]es/i.test(lower)) {
        return {
          text: "Desativando animações visuais.",
          action: () => {
            console.log("[Audit Log] Voz: Desativar animações");
            updateUiSettings({ animationsEnabled: false });
          },
          shouldClose: false
        };
      }
      if (/minimizar/i.test(lower)) {
        return {
          text: "Minimizando assistente.",
          action: () => {
            console.log("[Audit Log] Voz: Minimizar assistente");
            window.dispatchEvent(new Event('nexus-ai-minimize'));
          }
        };
      }

      // Multi-Agent Commands (Mother AI orchestration — admin only)
      if (enableOrchestration && /(dispensar\s+todas|limpar\s+equipe)/i.test(lower)) {
        return {
          text: "Dispensando todas as especialistas.",
          action: () => dismissAll(),
          shouldClose: false
        };
      }

      if (enableOrchestration) {
        const dismissMatch = lower.match(/dispensar\s+([a-zA-ZÀ-ÿ]+)/i);
        if (dismissMatch) {
          const name = dismissMatch[1].trim();
          return {
            text: `Dispensando ${name}.`,
            action: () => dismissAI(name),
            shouldClose: false
          };
        }

        const summonMatch = lower.match(/(chame|convoque|adicionar)\s+(.*)/i);
        if (summonMatch) {
          const namesStr = summonMatch[2].replace(/ por favor| agora mesmo/gi, "").trim();
          const potentialNames = namesStr.split(/[\s,e]+/).map(n => n.trim()).filter(Boolean);

          const summoned: string[] = [];
          potentialNames.forEach(name => {
            if (summonAI(name)) {
              summoned.push(name);
            }
          });

          if (summoned.length > 0) {
            const namesFmt = summoned.join(", ").replace(/,([^,]*)$/, " e$1");
            return {
              text: `Convocando ${namesFmt} para a equipe.`,
              action: () => { console.log("Convocados:", summoned); },
              shouldClose: false
            };
          }
        }
      }

      const commands = enableOrchestration
        ? [
            { regex: /abrir\s+financeiro|mostrar\s+financeiro/i, response: "Abrindo o painel financeiro para você.", route: "/finance" },
            { regex: /abrir\s+dashboard|p[áa]gina\s+inicial/i, response: "Voltando para o dashboard.", route: "/" },
            { regex: /abrir\s+clientes|mostrar\s+clientes/i, response: "Aqui estão os seus clientes.", route: "/clients" },
            { regex: /abrir\s+relat[óo]rios|mostrar\s+relat[óo]rios/i, response: "Abrindo os relatórios do sistema.", route: "/analytics" },
            { regex: /abrir\s+configura[çc][õo]es/i, response: "Abrindo as configurações.", route: "/settings" },
            { regex: /abrir\s+chatbots/i, response: "Acessando seus chatbots.", route: "/agents" },
          ]
        : [
            { regex: /abrir\s+dashboard|p[áa]gina\s+inicial|voltar/i, response: "Abrindo o dashboard.", route: "/dashboard" },
            { regex: /abrir\s+relat[óo]rios|analytics/i, response: "Abrindo analytics.", route: "/dashboard/analytics" },
            { regex: /abrir\s+configura[çc][õo]es/i, response: "Abrindo as configurações.", route: "/dashboard/settings" },
            { regex: /abrir\s+chat|conversar/i, response: "Abrindo o chat.", route: "/dashboard/chat" },
            { regex: /abrir\s+conhecimento|ensinar/i, response: "Abrindo a central de conhecimento.", route: "/dashboard/knowledge" },
          ];

      for (const cmd of commands) {
        if (cmd.regex.test(lower)) {
          return {
            text: cmd.response,
            action: () => router.push(cmd.route),
          };
        }
      }

      return null;
    },
    [router, updateUiSettings, uiSettings.avatarMode, enableOrchestration, summonAI, dismissAI, dismissAll, availableAIs, city]
  );

  return { parseCommand };
}
