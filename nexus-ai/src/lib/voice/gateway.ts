import WebSocket from "ws";
import { asSchema } from "ai";
import { systemTools } from "../ai/tools/system-tools";
import { PlaybookEngine } from "../events/playbook-graph";
import { HandoffManager } from "./handoff-manager";
import { AGENT_REGISTRY } from "../ai/agents/registry";

export class NexusVoiceGateway {
  private ws: WebSocket | null = null;
  private organizationId: string;
  private currentAgentId: string = "nexus";

  constructor(organizationId: string) {
    this.organizationId = organizationId;
  }

  /**
   * Conecta à OpenAI Realtime API
   * Essa conexão idealmente é instanciada por um Worker ou Custom Server Node.js,
   * atuando como ponte entre o LiveKit e a OpenAI.
   */
  public connect() {
    const url = "wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-10-01";
    this.ws = new WebSocket(url, {
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "OpenAI-Beta": "realtime=v1",
      },
    });

    this.ws.on("open", () => {
      console.log("[VOICE_GATEWAY] Conectado à OpenAI Realtime API.");
      this.initializeSession();
    });

    this.ws.on("message", async (data: string) => {
      await this.handleOpenAIMessage(JSON.parse(data));
    });

    this.ws.on("close", () => {
      console.log("[VOICE_GATEWAY] Conexão Realtime encerrada.");
    });
  }

  private initializeSession() {
    if (!this.ws) return;
    
    // Injeta as Tools disponíveis na sessão WSS para que a IA de voz possa chamar CRMs e Memória
    const toolsPayload = Object.entries(systemTools).map(([key, toolDef]) => {
      const schema = (toolDef as { inputSchema?: Parameters<typeof asSchema>[0] }).inputSchema;
      return {
        type: "function" as const,
        name: key,
        description: toolDef.description,
        parameters: schema
          ? asSchema(schema).jsonSchema
          : { type: "object", properties: {} },
      };
    });

    // Injeta a Tool de Handoff
    toolsPayload.push({
      type: "function",
      name: "transfer_to_agent",
      description: "Transfere a sessão de voz para outro agente especialista (financeiro, marketing, operacional, nexus). Use quando o usuário pedir.",
      parameters: {
        type: "object",
        properties: { targetAgent: { type: "string" } },
        required: ["targetAgent"]
      } as any
    });

    const sessionUpdate = {
      type: "session.update",
      session: {
        modalities: ["text", "audio"],
        instructions: AGENT_REGISTRY[this.currentAgentId].systemPrompt,
        voice: AGENT_REGISTRY[this.currentAgentId].voice,
        tools: toolsPayload,
        tool_choice: "auto",
      }
    };

    this.ws.send(JSON.stringify(sessionUpdate));
  }

  private async handleOpenAIMessage(event: any) {
    switch (event.type) {
      case "response.audio.delta":
        // Aqui enviaríamos o chunk de áudio base64 de volta para o LiveKit Room
        this.emitToLiveKit(event.delta);
        break;

      case "response.function_call_arguments.done":
        // A IA Mãe em voz decidiu usar uma ferramenta do Nexus!
        await this.handleToolCall(event);
        break;

      case "input_audio_buffer.speech_started":
        // BARGE-IN DETECTADO: Usuário começou a falar enquanto a IA falava.
        console.log("[VOICE_GATEWAY] Barge-in! Interrompendo áudio da IA...");
        this.interruptLiveKitAudio();
        break;
        
      default:
        break;
    }
  }

  private async handleToolCall(event: any) {
    console.log(`[VOICE_GATEWAY] Tool invocada via Voz: ${event.name}`);
    const args = JSON.parse(event.arguments);
    let result: any = "";

    try {
      // 1. Verificar se é um Handoff de Agentes
      if (event.name === "transfer_to_agent") {
        const { targetAgent } = args;
        const { newAgent, contextPackage } = await HandoffManager.prepareHandoff(
          this.organizationId, "voice-user", this.currentAgentId, targetAgent, "ws-session"
        );
        this.currentAgentId = targetAgent;

        // Atualiza a sessão inteira da OpenAI (troca a voz e o prompt)
        const newToolsPayload = contextPackage.activeTools.map(t => ({
          type: "function",
          name: t.id,
          description: t.description,
          parameters: { type: "object", properties: {} } // mock parameters
        }));

        // Adiciona a tool de handoff de volta para permitir "Voltar para Nexus"
        newToolsPayload.push({
          type: "function",
          name: "transfer_to_agent",
          description: "Retorna a ligação para a Nexus IA ou outro especialista.",
          parameters: { type: "object", properties: { targetAgent: { type: "string" } }, required: ["targetAgent"] } as any
        });

        this.ws?.send(JSON.stringify({
          type: "session.update",
          session: {
            instructions: newAgent.systemPrompt,
            voice: newAgent.voice,
            tools: newToolsPayload
          }
        }));

        // Injeta o histórico silenciosamente no novo Agente para manter fluidez
        this.ws?.send(JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "system",
            content: [{ type: "input_text", text: `[CONTEXTO INTERNO]: Ocorreu um Handoff. Você é agora o agente '${newAgent.name}'. Histórico e contexto passados: ${JSON.stringify(contextPackage)}. Continue a conversa naturalmente.` }]
          }
        }));

        result = `Transferência bem sucedida. O usuário agora está falando com ${newAgent.name}.`;

      // 2. Verificar se é uma chamada de Playbook/Automação
      } else if (event.name === "dispararPlaybook") {
        const playbookResult = await PlaybookEngine.invoke({
           organizationId: this.organizationId,
           eventType: "VOICE_COMMAND",
           eventData: args
        });
        result = `Playbook iniciado. Status: ${playbookResult.executionStatus}`;
      } else {
        // 2. Executar tool comum do system-tools
        const toolFn = systemTools[event.name as keyof typeof systemTools]?.execute;
        if (toolFn) {
          result = await toolFn(args, { toolCallId: event.call_id, messages: [] });
        } else {
          result = "Ferramenta não encontrada no Tool Registry.";
        }
      }
    } catch (e: any) {
      result = `Erro ao executar ferramenta: ${e.message}`;
    }

    // Devolvemos o resultado da execução física para a OpenAI Realtime API ler em áudio
    if (this.ws) {
      this.ws.send(JSON.stringify({
        type: "conversation.item.create",
        item: {
          type: "function_call_output",
          call_id: event.call_id,
          output: typeof result === "string" ? result : JSON.stringify(result)
        }
      }));
      
      // Solicita a geração da resposta de áudio baseada no resultado
      this.ws.send(JSON.stringify({ type: "response.create" }));
    }
  }

  // --- STUBS DE CONEXÃO COM LIVEKIT ---
  
  public sendAudioToOpenAI(base64PcmAudio: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: "input_audio_buffer.append",
        audio: base64PcmAudio
      }));
    }
  }

  private emitToLiveKit(base64AudioDelta: string) {
    // Injetar o PCM gerado pela OpenAI na sala do LiveKit
  }

  private interruptLiveKitAudio() {
    // Cortar o buffer do LiveKit para parar de emitir voz pro usuário
  }
}
