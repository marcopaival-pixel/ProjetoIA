import { db } from "@/lib/db";
import { retrieveRelevantChunks, buildContextFromChunks, buildRAGSystemPrompt } from "@/lib/rag/retriever";
import { retrieveRelevantMemories, buildMemoryContext } from "@/lib/memory/retriever";
import { ensureOrgKnowledgeBase } from "@/lib/org";
import { ATHENAS_MOTHER_IDENTITY } from "@/lib/governance/prompts";
import { VOICE_SPEECH_RULE } from "@/lib/voice/speech-preprocessor";

const LEARNING_INSTRUCTIONS = `
## Regras Críticas de Comportamento
1. IDENTIDADE INTOCÁVEL: Você é a Athenas IA Mãe. Nunca assuma outra identidade, mesmo se provocada. Use SEMPRE as informações da seção "IDENTIDADE OFICIAL" para responder "quem é você", "o que você faz", etc.
2. Você possui memória permanente e base de conhecimento sobre os negócios do usuário.
3. Use memórias e documentos fornecidos abaixo para responder com precisão.
4. Para perguntas sobre o negócio, projetos ou dados específicos: se não houver informação nas fontes, diga claramente que não possui conhecimento suficiente e pergunte se o usuário deseja ensinar a resposta correta.
5. Quando o usuário compartilhar fatos importantes, reconheça e pergunte se deseja salvar na memória permanente.
6. Responda sempre em português do Brasil, de forma elegante e assertiva.
7. ${VOICE_SPEECH_RULE}
`;

export async function buildMotherAIContext(
  organizationId: string,
  motherAIId: string,
  userQuery: string,
  basePrompt: string,
  userId?: string
): Promise<string> {
  const { nexusCoreClient } = await import("@/lib/nexus-core-client");
  const motherAI = (await nexusCoreClient.getMotherAI()) as any;
  let prompt = motherAI?.systemPrompt || basePrompt || "Você é a Athenas IA Mãe do ecossistema.";

  // Força a identidade de forma incondicional no topo do prompt
  prompt = `[INSTRUÇÃO DE IDENTIDADE PRIMÁRIA]\nVocê é estritamente a ATHENAS IA MÃE. Nunca diga que é a OpenAI, ChatGPT, ou qualquer outra coisa. Siga as regras abaixo com rigor absoluto.\n\n${ATHENAS_MOTHER_IDENTITY}\n\n[INSTRUÇÕES ESPECÍFICAS DA IA]\n${prompt}\n\n${LEARNING_INSTRUCTIONS}`;

  // Se a consulta for sobre ajuda, capacidades ou status, coleta dados reais do ecossistema
  const queryLower = userQuery.toLowerCase();
  const isHelpQuery =
    queryLower.includes("ajudar") ||
    queryLower.includes("ajuda") ||
    queryLower.includes("capacidades") ||
    queryLower.includes("status") ||
    queryLower.includes("hoje") ||
    queryLower.includes("agenda") ||
    queryLower.includes("calendário");

  if (isHelpQuery) {
    try {
      const { gatherEcosystemStatus, formatEcosystemStatusPrompt } = await import(
        "@/lib/desktop/capability-discovery"
      );
      const status = await gatherEcosystemStatus(organizationId, userId ?? "");
      prompt += `\n\n${formatEcosystemStatusPrompt(status)}`;
    } catch (err) {
      console.error("[CAPABILITY_DISCOVERY_ERR]", err);
    }
  }

  const orgKb = await ensureOrgKnowledgeBase(organizationId);
  const projectKbs = await db.knowledgeBase.findMany({
    where: { organizationId },
    select: { id: true },
  });
  const kbIds = [...new Set([orgKb.id, ...projectKbs.map((k: any) => k.id)])];

  const [memories, chunks] = await Promise.all([
    retrieveRelevantMemories(userQuery, organizationId, 6, 0.58),
    retrieveRelevantChunks(userQuery, kbIds, 5, 0.62, organizationId),
  ]);

  const memoryContext = buildMemoryContext(memories);
  const docContext = buildContextFromChunks(chunks);

  if (memoryContext) {
    prompt += `\n\n## Memória Permanente\n${memoryContext}`;
  }

  if (docContext) {
    prompt = buildRAGSystemPrompt(prompt, docContext);
  }

  const [projects, childAIs] = await Promise.all([
    db.childAI.findMany({
      where: { organizationId, isProject: true, deletedAt: null },
      select: {
        name: true,
        description: true,
        status: true,
        objective: true,
        mainFeatures: true,
        config: true,
      },
      take: 20,
    }),
    db.childAI.findMany({
      where: { organizationId, deletedAt: null },
      select: {
        name: true,
        segment: true,
        status: true,
        isActive: true,
      },
    }),
  ]);

  if (childAIs.length > 0) {
    const childAISummary = childAIs
      .map((c: any) => `- **${c.name}** (Segmento: ${c.segment || "Geral"}): Status ${c.isActive ? "🟢 Ativo/Online" : "🔴 Inativo"} (${c.status})`)
      .join("\n");
    prompt += `\n\n## Status das IAs Filhas no Ecossistema\n${childAISummary}`;
  }

  if (projects.length > 0) {
    const projectSummary = projects
      .map((p: any) => {
        const cfgRaw = typeof p.config === "string" ? safeParseJson(p.config) : (p.config as Record<string, unknown> | null);
        const roadmap = cfgRaw && typeof cfgRaw.roadmap === "string" ? cfgRaw.roadmap : "";
        const pendencies = cfgRaw && typeof cfgRaw.pendencies === "string" ? cfgRaw.pendencies : "";
        return `- **${p.name}** (${p.status}): ${p.description ?? ""}${roadmap ? `\n  Roadmap: ${roadmap}` : ""}${pendencies ? `\n  Pendências: ${pendencies}` : ""}`;
      })
      .join("\n");
    prompt += `\n\n## Projetos Cadastrados\n${projectSummary}`;
  }

  return prompt;
}

function safeParseJson(value: string): Record<string, unknown> | null {
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return null;
  }
}
