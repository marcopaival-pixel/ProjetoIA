import { NextResponse } from "next/server";
import { subDays } from "date-fns";
import { requireSuperAdmin } from "@/lib/admin-access";
import { AnalyticsService } from "@/lib/consumption/analytics.service";
import { gatherWarRoomMonitoring } from "@/lib/war-room/monitor";
import { buildRuleBasedVerdicts } from "@/lib/war-room/verdicts";

const CHANNEL_LABELS: Record<string, string> = {
  WEB: "Chat Web",
  WHATSAPP: "Automação WPP",
  TELEGRAM: "Telegram",
  WIDGET: "Widget",
  UNKNOWN: "Outros",
};

function buildInsights(data: {
  segments: Awaited<ReturnType<typeof AnalyticsService.getBySegment>>;
  channels: Awaited<ReturnType<typeof AnalyticsService.getByChannel>>;
  churnRisk: Awaited<ReturnType<typeof AnalyticsService.getChurnRisk>>;
  monthlyTrend: Awaited<ReturnType<typeof AnalyticsService.getMonthlyTrend>>;
}) {
  const topSegment = data.segments[0];
  const lowestCostSegment = [...data.segments].sort((a, b) => a.custo - b.custo)[0];
  const topChannel = [...data.channels].sort((a, b) => b.tokensUsed - a.tokensUsed)[0];

  return {
    segments: topSegment
      ? `O segmento "${topSegment.name}" lidera em receita/uso (${topSegment.lucro.toLocaleString("pt-BR")} un.). ${
          lowestCostSegment && lowestCostSegment.name !== topSegment.name
            ? `"${lowestCostSegment.name}" tem menor custo operacional de tokens — bom candidato a campanhas de aquisição.`
            : "Monitore o custo de tokens por cliente neste segmento."
        }`
      : "Ainda não há dados suficientes de uso por segmento.",
    features: topChannel
      ? `O canal "${CHANNEL_LABELS[topChannel.channel] ?? topChannel.channel}" concentra ${topChannel.tokensUsed.toLocaleString("pt-BR")} tokens. Priorize melhorias e upsell neste canal.`
      : "Sem dados de canal ainda — incentive integrações WhatsApp e widget.",
    investments:
      data.monthlyTrend.length >= 2
        ? `Tendência dos últimos meses: ${data.monthlyTrend[data.monthlyTrend.length - 1]?.month} registrou ${Math.round(
            data.monthlyTrend[data.monthlyTrend.length - 1]?.atual ?? 0
          ).toLocaleString("pt-BR")} em receita de uso. Projeção conservadora incluída no gráfico.`
        : "Colete mais histórico de uso para projeções confiáveis.",
    churn:
      data.churnRisk.length > 0
        ? `${data.churnRisk.length} organização(ões) com queda abrupta de uso (>40% vs semana anterior). Ação de retenção recomendada.`
        : "Nenhum sinal crítico de churn detectado nos últimos 7 dias.",
  };
}

export async function GET() {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const endDate = new Date();
    const startDate = subDays(endDate, 30);

    const [overview, segments, channels, churnRisk, monthlyTrend, monitoring] = await Promise.all([
      AnalyticsService.getOverview(undefined, startDate, endDate),
      AnalyticsService.getBySegment(startDate, endDate),
      AnalyticsService.getByChannel(undefined, startDate, endDate),
      AnalyticsService.getChurnRisk(),
      AnalyticsService.getMonthlyTrend(6),
      gatherWarRoomMonitoring(),
    ]);

    const ruleVerdicts = buildRuleBasedVerdicts(monitoring);

    const featureRevenueData = channels
      .sort((a, b) => b.tokensUsed - a.tokensUsed)
      .slice(0, 5)
      .map((c) => ({
        subject: CHANNEL_LABELS[c.channel] ?? c.channel,
        A: c.tokensUsed,
        fullMark: Math.max(...channels.map((x) => x.tokensUsed), 1),
      }));

    return NextResponse.json({
      overview,
      segments,
      channels: channels.map((c) => ({
        ...c,
        label: CHANNEL_LABELS[c.channel] ?? c.channel,
      })),
      featureRevenueData,
      churnRisk,
      monthlyTrend,
      insights: buildInsights({ segments, channels, churnRisk, monthlyTrend }),
      monitoring,
      ruleVerdicts,
    });
  } catch (error) {
    console.error("[ADMIN_WAR_ROOM_GET]", error);
    return NextResponse.json({ error: "Erro ao carregar inteligência tática." }, { status: 500 });
  }
}
