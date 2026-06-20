import { prisma } from "@/lib/prisma";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";

const openai = createOpenAI({ apiKey: process.env.env || process.env.OPENAI_API_KEY });

const GlobalKnowledgeSchema = z.object({
  title: z.string(),
  segment: z.string().describe("O segmento de mercado genérico, ex: CLÍNICAS, VAREJO, SAAS, FITNESS"),
  anonymizedStrategy: z.string().describe("A estratégia de sucesso sem nomes de empresas, clientes ou dados pessoais."),
  expectedResult: z.string().describe("O resultado genérico esperado, ex: '+22% conversão'"),
  isSafeToPublish: z.boolean().describe("Falso se a IA não conseguir anonimizar completamente o dado ou conter PI vazado.")
});

export class CrossTenantLearner {
  
  static async syncGlobalKnowledge() {
    console.log("[CROSS_TENANT] Iniciando sincronização de Conhecimento Global Anonimizado...");

    // Busca aprendizados recentes das memórias corporativas locais
    const recentLocalMemories = await prisma.corporateMemory.findMany({
      where: {
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        decisionType: { in: ["ESTRATEGIA_DE_VENDAS", "RETENCAO", "INSIGHT_ANALISTA", "OPERACIONAL"] }
      },
      include: {
        organization: true
      }
    });

    let syncCount = 0;

    for (const memory of recentLocalMemories) {
      if (!memory.organization) continue;
      const segment = "Geral";

      const prompt = `
Você é o Agente de Curadoria Global da Nexus.
Recebemos um aprendizado local de uma organização do segmento: ${segment}.

Memória Local:
Título/Decisão: ${memory.decisionType}
Descrição: ${memory.description}
Lições Aprendidas: ${memory.lessonsLearned}
Contexto: ${memory.resultContext || "N/A"}

Sua tarefa:
Transforme isso em um Conhecimento Global (Global Knowledge).
REGRA DE OURO (NÍVEL GLOBAL): Você DEVE anonimizar os dados. 
Não cite nomes de empresas, clientes, CPFs, nem dados financeiros reais.
Se a tática for "ligar 5 minutos após lead", extraia apenas isso como estratégia genérica para o segmento.
Se contiver vazamentos impossíveis de limpar, marque isSafeToPublish como falso.
`;

      try {
        const { object: globalKnowledge } = await generateObject({
          model: openai("gpt-4o"),
          schema: GlobalKnowledgeSchema,
          prompt
        });

        if (globalKnowledge.isSafeToPublish) {
          // Verifica duplicidade no NexusIdeaBank pelo título base
          const exists = await prisma.nexusIdeaBank.findFirst({
            where: { title: globalKnowledge.title, category: segment }
          });

          if (!exists) {
            await prisma.nexusIdeaBank.create({
              data: {
                title: globalKnowledge.title,
                description: `Estratégia: ${globalKnowledge.anonymizedStrategy}\nResultado Esperado: ${globalKnowledge.expectedResult}`,
                category: segment,
                authorType: "NEXUS",
                status: "APROVADA"
              }
            });
            console.log(`[CROSS_TENANT] Novo Conhecimento Global salvo para o segmento: ${globalKnowledge.segment}`);
            syncCount++;
          }
        } else {
          console.log(`[CROSS_TENANT] Memória local [${memory.id}] bloqueada por risco de vazamento de dados (PI).`);
        }
      } catch (e) {
        console.error(`[CROSS_TENANT] Erro ao anonimizar memória ${memory.id}`, e);
      }
    }

    console.log(`[CROSS_TENANT] Sincronização concluída. ${syncCount} novas estratégias globais criadas.`);
  }
}
