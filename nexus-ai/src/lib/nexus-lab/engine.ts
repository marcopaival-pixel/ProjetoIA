import { prisma } from "@/lib/prisma";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import { TOOL_REGISTRY } from "../ai/tools/registry";

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Novo schema expandido aprovado pelo usuário
const InnovationSuggestionSchema = z.object({
  title: z.string(),
  executiveSummary: z.string(),
  identifiedProblem: z.string(),
  technicalAnalysis: z.object({
    complexity: z.string(),
    dependencies: z.array(z.string()),
    timeEstimate: z.string()
  }),
  financialAnalysis: z.object({
    estimatedSavingsOrCost: z.string(),
    roi: z.string()
  }),
  expectedImpact: z.string(),
  priority: z.enum(["BAIXA", "MEDIA", "ALTA", "CRITICA"]),
  affectedSector: z.string(),
  utilizedData: z.array(z.string()),
  implementationPlan: z.array(z.string()),
  risks: z.array(z.string()),
  successMetrics: z.array(z.string()),
  aiConfidence: z.number().min(0).max(100),
});

const AgentGenesisSchema = z.object({
  name: z.string(),
  slug: z.string(),
  segment: z.string(),
  objective: z.string(),
  systemPrompt: z.string(),
  suggestedTools: z.array(z.string()).describe("IDs das ferramentas do Tool Registry."),
  creationRationale: z.string().describe("Motivo da criação. Por que a IA decidiu criar este agente?"),
});

export class NexusEvolutionEngine {
  
  static async runDailyAnalysis() {
    console.log("[NEXUS_LAB] Iniciando orquestração de Agentes do Ecossistema...");

    // 1. Coleta de Dados Multicamadas (24h, 7d, 30d)
    const now = Date.now();
    const d24h = new Date(now - 24 * 60 * 60 * 1000);
    const d7d = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const d30d = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [usage24h, usage7d, usage30d, activeChildren] = await Promise.all([
      prisma.usageLog.aggregate({ _sum: { tokensUsed: true, cost: true }, where: { createdAt: { gte: d24h } } }),
      prisma.usageLog.aggregate({ _sum: { tokensUsed: true, cost: true }, where: { createdAt: { gte: d7d } } }),
      prisma.usageLog.aggregate({ _sum: { tokensUsed: true, cost: true }, where: { createdAt: { gte: d30d } } }),
      prisma.childAI.count({ where: { isActive: true, deletedAt: null } })
    ]);

    const systemMetrics = {
      shortTerm_24h: { tokens: usage24h._sum.tokensUsed || 0, cost: usage24h._sum.cost || 0 },
      midTerm_7d: { tokens: usage7d._sum.tokensUsed || 0, cost: usage7d._sum.cost || 0 },
      longTerm_30d: { tokens: usage30d._sum.tokensUsed || 0, cost: usage30d._sum.cost || 0 },
      totalActiveSpecialists: activeChildren
    };

    // 2. Orquestração de Múltiplos Agentes Especializados (Stub preparado)
    await this.runAnalystAgent(systemMetrics);
    await this.runStrategicAgent(systemMetrics);
    // await this.runFinancialAgent(systemMetrics);
    // await this.runOperationalAgent(systemMetrics);
    
    console.log("[NEXUS_LAB] Orquestração diária concluída.");
  }

  private static async runAnalystAgent(metrics: any) {
    console.log("[NEXUS_LAB] Agente Analista gerando insights...");
    
    const promptContext = `
Você é o Agente Analista Chefe do Nexus Innovation Lab.
Analise as métricas globais do SaaS em três horizontes (24h, 7d, 30d):
${JSON.stringify(metrics, null, 2)}

Regras de Análise:
- 24h: detectar anomalias (picos de custo ou inatividade repentina).
- 7d: detectar tendências (crescimento ou perda de tração).
- 30d: detectar padrões estratégicos e de longo prazo.

Sua tarefa é sugerir UMA (1) inovação de alto impacto ou otimização baseada nestes números.
Retorne o JSON estrito respeitando o schema fornecido.
`;

    try {
      const { object: suggestion } = await generateObject({
        model: openai("gpt-4o"),
        schema: InnovationSuggestionSchema,
        prompt: promptContext,
      });

      // 3. Verificação de Duplicidade no Lab e na Memória
      const [labExists, memoryExists] = await Promise.all([
        prisma.nexusInnovationSuggestion.findFirst({
          where: { title: { contains: suggestion.title } }
        }),
        prisma.corporateMemory.findFirst({
          where: { description: { contains: suggestion.title } }
        })
      ]);

      if (!labExists && !memoryExists) {
        // 4. Salva a sugestão no banco formatada (mapeando o JSON expandido pro schema atual ou JSON dinâmico)
        await prisma.nexusInnovationSuggestion.create({
          data: {
            title: suggestion.title,
            description: suggestion.executiveSummary + "\n\n" + suggestion.identifiedProblem,
            objectives: suggestion.expectedImpact,
            benefits: suggestion.successMetrics.join(", "),
            technicalAnalysis: suggestion.technicalAnalysis,
            commercialAnalysis: { impact: suggestion.expectedImpact, sector: suggestion.affectedSector },
            financialAnalysis: suggestion.financialAnalysis,
            status: "PENDING",
          }
        });

        // 5. Retroalimenta a Memória Global Corporativa
        await prisma.corporateMemory.create({
          data: {
            decisionType: "INSIGHT_ANALISTA",
            description: `O Agente Analista gerou a sugestão estratégica: ${suggestion.title}`,
            resultContext: JSON.stringify(metrics),
            lessonsLearned: `Identificado via análise multi-camadas. Confiança: ${suggestion.aiConfidence}%`
          }
        });

        console.log(`[NEXUS_LAB] Insight do Agente Analista salvo na Memória Global: ${suggestion.title}`);
      } else {
        console.log("[NEXUS_LAB] Insight duplicado encontrado. Atualização ignorada para evitar redundância.");
      }
    } catch (error) {
      console.error("[NEXUS_LAB] Erro no Agente Analista:", error);
    }
  }

  // --- Stubs para futura orquestração (Preparado para IA Mãe escalável) ---
  
  private static async runStrategicAgent(metrics: any) {
    console.log("[NEXUS_LAB] Agente Estratégico (Genesis) analisando lacunas na rede de agentes...");
    
    // Obter lista das IAs atuais para não duplicar especialistas
    const currentAIs = await prisma.childAI.findMany({ select: { name: true, segment: true } });
    
    const promptContext = `
Você é o Agente Estratégico (Genesis) da Nexus IA.
Seu objetivo é encontrar gargalos operacionais e propor a criação de um NOVO Agente Especialista (IA Filha).

Métricas Atuais:
${JSON.stringify(metrics, null, 2)}

Agentes Já Existentes no Ecossistema:
${JSON.stringify(currentAIs, null, 2)}

Ferramentas Disponíveis (Tool Registry):
${JSON.stringify(TOOL_REGISTRY.map(t => ({ id: t.id, name: t.name, risk: t.risk, segment: t.recommendedSegments })), null, 2)}

Se detectar a falta de uma inteligência específica (ex: Marketing, Retenção, Financeiro), proponha um novo Agente.
Selecione as 'suggestedTools' EXATAMENTE como os IDs do Tool Registry fornecido. Não invente IDs de tools.
Retorne no formato JSON.
`;

    try {
      const { object: genesisProposal } = await generateObject({
        model: openai("gpt-4o"),
        schema: AgentGenesisSchema,
        prompt: promptContext,
      });

      console.log(`[NEXUS_LAB] Genesis Engine propõe nova IA: ${genesisProposal.name} com ferramentas: ${genesisProposal.suggestedTools.join(", ")}`);

      // Validação de segurança: Filtrar tools que não existem no registry
      const validTools = genesisProposal.suggestedTools.filter(tId => TOOL_REGISTRY.find(r => r.id === tId));

      // Como o Innovation Lab analisa a globalidade, vamos pegar a primeira org para o MVP de registro
      const org = await prisma.organization.findFirst();
      if (!org) return;

      // Salva a IA Filha no banco com status PROPOSED
      await prisma.childAI.create({
        data: {
          organizationId: org.id,
          name: genesisProposal.name,
          slug: genesisProposal.slug.toLowerCase().replace(/[^a-z0-9]/g, "-"),
          segment: genesisProposal.segment,
          description: genesisProposal.creationRationale,
          objective: genesisProposal.objective,
          systemPrompt: genesisProposal.systemPrompt,
          model: "gpt-4o-mini", // Agentes propostos nascem com modelo mais barato
          status: "PROPOSED",
          config: JSON.stringify({ assignedTools: validTools }),
          isActive: false // Nasce desligado até aprovação humana
        }
      });

      // Registra o marco na Memória Global
      await prisma.corporateMemory.create({
        data: {
          decisionType: "GENESE_AGENTE",
          description: `IA Mãe propôs a criação autônoma do agente: ${genesisProposal.name} (${genesisProposal.segment})`,
          lessonsLearned: genesisProposal.creationRationale,
        }
      });

    } catch (error) {
      console.error("[NEXUS_LAB] Erro na Gênese de Agentes:", error);
    }
  }

  private static async runFinancialAgent(metrics: any) {
    // Focado estritamente em billing, tokens, pricing e forecast de revenue.
  }

  private static async runOperationalAgent(metrics: any) {
    // Focado na saúde dos servidores, banco de dados (Vector Search lag), etc.
  }
}
