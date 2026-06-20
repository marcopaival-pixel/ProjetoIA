import { prisma } from "@/lib/prisma";
import { AGENT_REGISTRY, SystemAgent } from "../ai/agents/registry";
import { TOOL_REGISTRY, ToolMetadata } from "../ai/tools/registry";

export interface AgentContextPackage {
  conversationId: string;
  userId: string;
  organizationId: string;
  currentContext: string;
  sourceAgent: string;
  targetAgent: string;
  transferredAt: string;
  activeTools: ToolMetadata[];
}

export class HandoffManager {
  /**
   * Prepara o pacote de contexto para a transferência
   */
  static async prepareHandoff(
    organizationId: string, 
    userId: string, 
    sourceId: string, 
    targetId: string, 
    conversationId: string
  ): Promise<{ newAgent: SystemAgent, contextPackage: AgentContextPackage }> {
    
    const targetAgent = AGENT_REGISTRY[targetId];
    if (!targetAgent) {
      throw new Error(`Target Agent [${targetId}] not found in registry.`);
    }

    // Resolve as tools permitidas para o agente alvo
    const activeTools = TOOL_REGISTRY.filter(t => targetAgent.allowedToolIds.includes(t.id));

    const contextPackage: AgentContextPackage = {
      conversationId,
      userId,
      organizationId,
      currentContext: "Usuário solicitou transferência explícita na sessão de voz.",
      sourceAgent: sourceId,
      targetAgent: targetId,
      transferredAt: new Date().toISOString(),
      activeTools
    };

    // Auditoria obrigatória de transferência no banco de dados (Memória Corporativa)
    await prisma.corporateMemory.create({
      data: {
        organizationId,
        decisionType: "VOICE_HANDOFF",
        description: `Transferência de Voz: [${sourceId}] -> [${targetId}]`,
        resultContext: JSON.stringify(contextPackage)
      }
    });

    console.log(`[HANDOFF_MANAGER] Pacote de Contexto preparado. Transferindo para ${targetAgent.name}`);

    return { newAgent: targetAgent, contextPackage };
  }
}
