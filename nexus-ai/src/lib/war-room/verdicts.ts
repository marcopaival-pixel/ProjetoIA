import OpenAI from "openai";
import type { WarRoomMonitoring } from "./monitor";

export type WarRoomVerdict = {
  entityType: "organization" | "childAI" | "platform";
  entityId: string;
  entityName: string;
  riskLevel: "BAIXO" | "MEDIO" | "ALTO" | "CRITICO";
  reasons: string[];
  suggestion: string;
  packageSuggestion?: string | null;
};

export function buildRuleBasedVerdicts(monitoring: WarRoomMonitoring): WarRoomVerdict[] {
  const verdicts: WarRoomVerdict[] = [];
  const byChild = new Map<string, WarRoomVerdict>();

  for (const child of monitoring.childAIs) {
    if (!child.isActive) continue;

    const reasons: string[] = [];
    let riskScore = 0;

    if (child.tokenDeltaPercent !== null && child.tokenDeltaPercent >= 35) {
      reasons.push(`${child.tokenDeltaPercent}% aumento de consumo de IA vs semana anterior`);
      riskScore += 2;
    }
    if (child.tokenDeltaPercent !== null && child.tokenDeltaPercent <= -35 && child.tokensPrev7d > 50) {
      reasons.push(`Queda de ${Math.abs(child.tokenDeltaPercent)}% no uso — possível churn`);
      riskScore += 2;
    }
    if (child.pendingDocuments > 0) {
      reasons.push(`${child.pendingDocuments} documento(s) aguardando aprovação na base`);
      riskScore += 1;
    }
    if (child.packageOutdated) {
      reasons.push(
        `Pacote global desatualizado (${child.packageVersionTag} → ${child.latestPublishedTag})`
      );
      riskScore += 2;
    }
    if (!child.online && child.tokensLast7d > 100) {
      reasons.push("Sem atividade nas últimas 24h apesar de uso recente na semana");
      riskScore += 1;
    }

    if (reasons.length === 0) continue;

    const riskLevel =
      riskScore >= 4 ? "CRITICO" : riskScore >= 3 ? "ALTO" : riskScore >= 2 ? "MEDIO" : "BAIXO";

    const suggestion = child.packageOutdated
      ? `Atualizar pacote ${child.segment} para ${child.latestPublishedTag} e revisar base de conhecimento.`
      : child.pendingDocuments > 0
        ? "Revisar documentos pendentes na Central de Conhecimento."
        : child.tokenDeltaPercent !== null && child.tokenDeltaPercent <= -35
          ? "Acionar retenção — verificar satisfação e qualidade das respostas."
          : "Monitorar consumo e validar respostas da IA Filha.";

    byChild.set(child.id, {
      entityType: "childAI",
      entityId: child.id,
      entityName: child.name,
      riskLevel,
      reasons,
      suggestion,
      packageSuggestion: child.packageOutdated ? child.latestPublishedTag : null,
    });
  }

  verdicts.push(...byChild.values());

  if (monitoring.summary.failedTrainings > 0) {
    verdicts.push({
      entityType: "platform",
      entityId: "platform",
      entityName: "Plataforma Athenas",
      riskLevel: "ALTO",
      reasons: [`${monitoring.summary.failedTrainings} sync(s) de treinamento falharam`],
      suggestion: "Investigar logs de TrainingSession e reprocessar pacotes afetados.",
    });
  }

  if (monitoring.summary.pendingGlobalVersions > 0) {
    verdicts.push({
      entityType: "platform",
      entityId: "global-memory",
      entityName: "Global Memory",
      riskLevel: "MEDIO",
      reasons: [`${monitoring.summary.pendingGlobalVersions} versão(ões) aguardando aprovação`],
      suggestion: "Revisar e publicar pacotes na Central Global Memory.",
    });
  }

  return verdicts
    .sort((a, b) => {
      const rank = { CRITICO: 0, ALTO: 1, MEDIO: 2, BAIXO: 3 };
      return rank[a.riskLevel] - rank[b.riskLevel];
    })
    .slice(0, 12);
}

const VERDICT_SYSTEM = `Você é a ATHENAS IA MÃE — supervisora da plataforma Nexus.
Analise os dados operacionais e produza vereditos táticos para o War Room.
Responda em JSON:
{
  "verdicts": [
    {
      "entityType": "childAI" | "organization" | "platform",
      "entityId": "string",
      "entityName": "string",
      "riskLevel": "BAIXO" | "MEDIO" | "ALTO" | "CRITICO",
      "reasons": ["string"],
      "suggestion": "string",
      "packageSuggestion": "string ou null"
    }
  ],
  "executiveSummary": "string — 2-3 frases para o super admin"
}

Seja assertiva, acionável e escreva em português do Brasil.
Priorize IAs Filhas com risco médio/alto. Máximo 8 vereditos.`;

export async function generateMotherAIVerdicts(
  monitoring: WarRoomMonitoring,
  ruleVerdicts: WarRoomVerdict[]
): Promise<{ verdicts: WarRoomVerdict[]; executiveSummary: string }> {
  if (!process.env.OPENAI_API_KEY) {
    return {
      verdicts: ruleVerdicts,
      executiveSummary:
        "Análise automática (OPENAI_API_KEY ausente). Vereditos baseados em regras operacionais.",
    };
  }

  const context = {
    summary: monitoring.summary,
    topChildAIs: monitoring.childAIs.slice(0, 15),
    alerts: monitoring.alerts.slice(0, 20),
    ruleVerdicts,
  };

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: VERDICT_SYSTEM },
        {
          role: "user",
          content: `Dados do War Room:\n${JSON.stringify(context, null, 2).slice(0, 14000)}`,
        },
      ],
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new Error("Resposta vazia");

    const parsed = JSON.parse(raw) as {
      verdicts?: WarRoomVerdict[];
      executiveSummary?: string;
    };

    const verdicts =
      Array.isArray(parsed.verdicts) && parsed.verdicts.length > 0
        ? parsed.verdicts.slice(0, 8)
        : ruleVerdicts;

    return {
      verdicts,
      executiveSummary:
        parsed.executiveSummary ??
        "Plataforma monitorada. Revise os vereditos por IA Filha abaixo.",
    };
  } catch (error) {
    console.error("[WAR_ROOM_VERDICTS]", error);
    return {
      verdicts: ruleVerdicts,
      executiveSummary: "Falha na análise IA Mãe — exibindo vereditos por regras operacionais.",
    };
  }
}
