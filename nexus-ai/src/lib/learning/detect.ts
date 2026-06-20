import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type MemorySuggestion = {
  shouldSuggest: boolean;
  title?: string;
  category?: string;
  content?: string;
  priority?: "LOW" | "NORMAL" | "HIGH" | "CRITICAL";
};

export async function detectMemoryCandidate(
  userMessage: string,
  assistantReply: string
): Promise<MemorySuggestion> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Analise a troca e decida se há informação importante para memória permanente (prioridades, decisões, regras de negócio, metas, clientes, processos, roadmaps).
Responda JSON: {"shouldSuggest":boolean,"title":string,"category":string,"content":string,"priority":"LOW"|"NORMAL"|"HIGH"|"CRITICAL"}
Categorias válidas: Projeto, Funcionalidade, Decisão, Regra de Negócio, Cliente, Ideia, Processo, Roadmap, Meta, Conversa, Produto, Documentação, Contrato, Financeiro, Marketing, Geral.
Se não houver nada relevante, shouldSuggest=false.`,
        },
        {
          role: "user",
          content: `Usuário: ${userMessage}\n\nAssistente: ${assistantReply}`,
        },
      ],
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) return { shouldSuggest: false };

    const parsed = JSON.parse(raw) as MemorySuggestion;
    return parsed.shouldSuggest ? parsed : { shouldSuggest: false };
  } catch {
    return { shouldSuggest: false };
  }
}
