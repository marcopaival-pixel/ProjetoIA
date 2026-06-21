export type ResolvedScreen = {
  screenId: string;
  name: string;
  data: Record<string, unknown>;
};

const SCREENS: Array<{
  id: string;
  name: string;
  patterns: RegExp[];
  aliases: string[];
}> = [
  { id: "weather", name: "Clima", patterns: [/clima|tempo|chover|temperatura|previs[aã]o|meteorolog/i], aliases: ["clima", "tempo"] },
  { id: "news", name: "Notícias", patterns: [/not[ií]cias|manchetes|jornal/i], aliases: ["noticias", "notícias"] },
  { id: "calendar", name: "Calendário", patterns: [/calend[aá]rio|vis[aã]o mensal/i], aliases: ["calendario", "calendário"] },
  { id: "stocks", name: "Bolsa de Valores", patterns: [/bolsa|a[cç][oõ]es|ibovespa|b3|cota[cç][aã]o/i], aliases: ["bolsa", "acoes", "ações"] },
  { id: "traffic", name: "Trânsito", patterns: [/tr[aâ]nsito|tr[aá]fego|congestionamento|rotas?/i], aliases: ["transito", "trânsito"] },
  { id: "agenda", name: "Agenda", patterns: [/agenda|compromissos?|tarefas?|o que tenho hoje/i], aliases: ["agenda", "compromissos"] },
  { id: "emails", name: "E-mails", patterns: [/e-?mail|e-?mails|correio|caixa de entrada/i], aliases: ["email", "emails"] },
  { id: "cameras", name: "Câmeras", patterns: [/c[aâ]meras?|monitoramento|v[ií]deo/i], aliases: ["cameras", "câmeras"] },
  { id: "academia", name: "Academia", patterns: [/academia|treino|fitness|personal/i], aliases: ["academia", "treino"] },
  { id: "financial", name: "Financeiro", patterns: [/financeiro|finan[cç]as|receita|faturamento/i], aliases: ["financeiro", "financas"] },
  { id: "sales", name: "Vendas", patterns: [/vendas|comercial|pipeline|leads?|crm/i], aliases: ["vendas", "comercial"] },
  { id: "reports", name: "Relatórios", patterns: [/relat[oó]rios?|dashboards?|an[aá]lise gerencial/i], aliases: ["relatorios", "relatórios"] },
];

export function resolveScreenFromText(text: string): ResolvedScreen | null {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return null;

  for (const screen of SCREENS) {
    if (screen.patterns.some((pattern) => pattern.test(normalized))) {
      const data: Record<string, unknown> = { screenId: screen.id, title: screen.name };
      if (screen.id === "weather") {
        const cityMatch = text.match(/(?:clima|tempo|temperatura|previs[aã]o)\s+(?:de|em|para|na|no)\s+(.+)/i);
        data.location = cityMatch?.[1]?.replace(/[?.!]+$/, "").trim() || "São Paulo, SP";
      }
      return { screenId: screen.id, name: screen.name, data };
    }
  }

  const openMatch = normalized.match(/(?:abrir|mostrar|ver|exibir)\s+(?:o\s+|a\s+)?(.+)/);
  if (openMatch?.[1]) {
    const target = openMatch[1].replace(/[?.!]+$/, "").trim();
    for (const screen of SCREENS) {
      if (screen.aliases.some((alias) => target.includes(alias) || alias.includes(target))) {
        return {
          screenId: screen.id,
          name: screen.name,
          data: { screenId: screen.id, title: screen.name },
        };
      }
    }
  }

  return null;
}

export function isKnownScreen(screenId: string): boolean {
  return SCREENS.some((screen) => screen.id === screenId);
}

export function getScreenName(screenId: string): string {
  return SCREENS.find((s) => s.id === screenId)?.name ?? screenId;
}
