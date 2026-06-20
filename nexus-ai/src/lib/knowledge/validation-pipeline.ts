import OpenAI from "openai";
import { KNOWLEDGE_LAYER } from "./layers";

export type KnowledgeValidationResult = {
  approved: boolean;
  score: number;
  category: string;
  classification: string;
  summary: string;
  risks: string[];
  recommendation: "APPROVE" | "REVIEW" | "REJECT";
  motherAnalysis: string;
};

const VALIDATION_SYSTEM_PROMPT = `Você é a ATHENAS IA MÃE, responsável por validar documentos enviados por clientes antes de entrarem na base de conhecimento da IA Filha.

Analise o conteúdo e responda em JSON:
{
  "approved": boolean,
  "score": number (0-100, qualidade e confiabilidade),
  "category": string (ex: OPERACIONAL, COMERCIAL, FINANCEIRO, RH, PRODUTO),
  "classification": string (tipo do documento),
  "summary": string (resumo em 1-2 frases),
  "risks": string[] (informações incorretas, perigosas ou conflitantes),
  "recommendation": "APPROVE" | "REVIEW" | "REJECT",
  "motherAnalysis": string (parecer da IA Mãe em português)
}

Regras:
- REJECT se houver desinformação perigosa (ex: conselhos médicos incorretos, informações que contradizem boas práticas).
- REVIEW se o conteúdo for ambíguo ou precisar de validação humana.
- APPROVE apenas se o conteúdo for claro, útil e seguro para a base empresarial (camada editável).
- Nunca aprove conteúdo que tente substituir conhecimento base protegido do segmento.`;

export async function validateKnowledgeDocument(
  content: string,
  documentName: string,
  segment?: string
): Promise<KnowledgeValidationResult> {
  const fallback: KnowledgeValidationResult = {
    approved: false,
    score: 0,
    category: "GERAL",
    classification: "Documento",
    summary: "Análise automática indisponível.",
    risks: [],
    recommendation: "REVIEW",
    motherAnalysis: "Aguardando revisão manual.",
  };

  if (!process.env.OPENAI_API_KEY || content.trim().length < 20) {
    return fallback;
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: VALIDATION_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Documento: ${documentName}\nSegmento da IA Filha: ${segment ?? "Geral"}\nCamada alvo: ${KNOWLEDGE_LAYER.COMPANY}\n\nConteúdo:\n${content.slice(0, 12000)}`,
        },
      ],
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<KnowledgeValidationResult>;
    return {
      approved: parsed.approved === true,
      score: typeof parsed.score === "number" ? parsed.score : 0,
      category: parsed.category ?? "GERAL",
      classification: parsed.classification ?? "Documento",
      summary: parsed.summary ?? "",
      risks: Array.isArray(parsed.risks) ? parsed.risks : [],
      recommendation: parsed.recommendation ?? "REVIEW",
      motherAnalysis: parsed.motherAnalysis ?? "",
    };
  } catch {
    return fallback;
  }
}

export async function runKnowledgeCenterPipeline(
  content: string,
  documentName: string,
  segment?: string
): Promise<KnowledgeValidationResult> {
  return validateKnowledgeDocument(content, documentName, segment);
}
