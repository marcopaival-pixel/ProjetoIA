import { Agent, AgentContext, AgentResult } from "./base";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { prisma } from "@/lib/prisma";
import { systemTools } from "../tools/system-tools";

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class OperationalAgent implements Agent {
  async execute(context: AgentContext): Promise<AgentResult> {
    const { organizationId, payload } = context;
    const { eventType, eventData } = payload;

    console.log(`[OPERATIONAL_AGENT] Processando evento proativo: ${eventType}`);

    const { nexusCoreClient } = await import("@/lib/nexus-core-client");
    const motherAI = (await nexusCoreClient.getMotherAI()) as any;

    const prompt = `
Você é o Agente Operacional Proativo da Nexus IA.
Um evento automatizado de negócio acabou de ocorrer.
Analise a situação de risco ou oportunidade e aja resolvendo o problema usando suas ferramentas operacionais se necessário.

Evento: ${eventType}
Dados: ${JSON.stringify(eventData, null, 2)}

Baseado nos manuais e nas diretrizes da organização, proponha e execute ações imediatamente (ex: registrar um alerta na memória, ou disparar comunicação).
Descreva detalhadamente a abordagem tomada.
`;

    try {
      // Executa o LLM para pensar e agir (proativamente). Suporta uso de tools em background.
      const { text } = await generateText({
        model: openai("gpt-4o"),
        system: motherAI?.systemPrompt || "Você é a IA Mãe atuando operativamente.",
        prompt,
        tools: systemTools, // Permite ao Agente ler CRM e registrar Memórias sozinho
      });

      console.log(`[OPERATIONAL_AGENT] Ação concluída:`, text);

      return {
        status: "SUCCESS",
        actionTaken: "Ações processadas com sucesso pelo LLM.",
        metadata: { aiResponse: text }
      };
    } catch (error) {
      console.error("[OPERATIONAL_AGENT] Erro:", error);
      return { status: "FAILED", actionTaken: "Falha na análise operacional do evento" };
    }
  }
}
