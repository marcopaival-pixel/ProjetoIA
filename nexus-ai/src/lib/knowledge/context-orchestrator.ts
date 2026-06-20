import { db } from "@/lib/db";
import { ensureOrgKnowledgeBase } from "@/lib/org";
import { buildContextFromChunks } from "@/lib/rag/retriever";
import { retrieveRelevantMemories, buildMemoryContext } from "@/lib/memory/retriever";
import {
  retrieveProtectedBaseChunks,
  retrieveCompanyKnowledgeChunks,
} from "./layer-retriever";

const CHILD_AI_LAYER_INSTRUCTIONS = `
## Arquitetura de Conhecimento (3 Camadas)
1. **Base Protegida (Athenas)** — melhores práticas do segmento. Nunca contradiga esta camada.
2. **Empresa** — dados específicos desta organização (preços, horários, regras, equipe).
3. **Memória Operacional** — fatos recentes do dia a dia. Podem ser temporários.

Ao responder, combine as camadas quando relevante:
- Use a Base para orientações gerais ("Segundo as melhores práticas...").
- Use a Empresa para dados locais ("Na sua unidade, o plano Premium custa...").
- Use a Memória Operacional para contexto recente ("Conforme registrado ontem...").
`;

export async function buildChildAIContext(
  organizationId: string,
  childAIId: string,
  userQuery: string,
  basePrompt: string,
  options?: { simulation?: boolean }
): Promise<string> {
  const [orgKb, childAI] = await Promise.all([
    ensureOrgKnowledgeBase(organizationId),
    db.childAI.findFirst({
      where: { id: childAIId, organizationId, deletedAt: null },
      include: { knowledgeBase: true, knowledgeBases: true },
    }),
  ]);

  if (!childAI) return basePrompt;

  const childKbIds = [
    ...(childAI.knowledgeBase ? [childAI.knowledgeBase.id] : []),
    ...childAI.knowledgeBases.map((kb) => kb.id),
  ];

  let prompt = `${basePrompt}\n\n${CHILD_AI_LAYER_INSTRUCTIONS}`;

  if (userQuery.trim()) {
    const [baseChunks, companyChunks, memories] = await Promise.all([
      retrieveProtectedBaseChunks(userQuery, childKbIds, organizationId, 4, 0.62),
      retrieveCompanyKnowledgeChunks(userQuery, orgKb.id, childKbIds, organizationId, 5, 0.65),
      retrieveRelevantMemories(userQuery, organizationId, 4, 0.58, { childAIId }),
    ]);

    if (baseChunks.length > 0) {
      prompt += `\n\n## Camada 1 — Conhecimento Base Protegido (Athenas)\n${buildContextFromChunks(baseChunks)}`;
    }

    if (companyChunks.length > 0) {
      prompt += `\n\n## Camada 2 — Conhecimento da Empresa\n${buildContextFromChunks(companyChunks)}`;
    }

    const memoryContext = buildMemoryContext(memories);
    if (memoryContext) {
      prompt += `\n\n## Camada 3 — Memória Operacional\n${memoryContext}`;
    }
  }

  if (options?.simulation) {
    prompt +=
      "\n\n[MODO SIMULAÇÃO] Esta é uma conversa de teste. O cliente está validando respostas antes de liberar para produção. Seja preciso e indique quando não tiver certeza.";
  }

  return prompt;
}
