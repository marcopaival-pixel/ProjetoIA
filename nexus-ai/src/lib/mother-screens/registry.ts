export type MotherScreenMetric = {
  label: string;
  value: string;
  tone?: "cyan" | "green" | "amber" | "red" | "purple";
};

export type MotherScreenItem = {
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
  badgeTone?: "cyan" | "green" | "amber" | "red" | "purple";
};

export type MotherScreenDefinition = {
  id: string;
  name: string;
  description: string;
  layout: string;
  permissions: string[];
  commandPatterns: RegExp[];
  aliases: string[];
  accentColor: string;
  hero: {
    title: string;
    subtitle: string;
    highlight?: string;
    highlightLabel?: string;
  };
  metrics: MotherScreenMetric[];
  items: MotherScreenItem[];
  sidePanel?: {
    title: string;
    items: MotherScreenItem[];
  };
};

export const MOTHER_SCREENS: Record<string, MotherScreenDefinition> = {
  weather: {
    id: "weather",
    name: "Clima",
    description: "Previsão do tempo, radar e índices meteorológicos.",
    layout: "weather-dashboard-v1",
    permissions: ["LOCATION_READ"],
    commandPatterns: [/clima|tempo|chover|temperatura|previs[aã]o|meteorolog/i],
    aliases: ["clima", "tempo", "meteorologia"],
    accentColor: "#38bdf8",
    hero: { title: "São Paulo, SP", subtitle: "Ensolarado", highlight: "26°C", highlightLabel: "Sensação 28°C" },
    metrics: [
      { label: "Umidade", value: "65%", tone: "cyan" },
      { label: "Vento", value: "12 km/h", tone: "cyan" },
      { label: "UV", value: "Alto", tone: "amber" },
      { label: "Chuva", value: "0%", tone: "green" },
    ],
    items: [
      { title: "10:00", subtitle: "27°C · Ensolarado", meta: "0%" },
      { title: "12:00", subtitle: "28°C · Parcialmente nublado", meta: "10%" },
      { title: "15:00", subtitle: "27°C · Ensolarado", meta: "0%" },
    ],
    sidePanel: {
      title: "Próximos 7 dias",
      items: [
        { title: "Hoje", subtitle: "21° / 29°", badge: "☀️" },
        { title: "Amanhã", subtitle: "20° / 27°", badge: "☁️" },
        { title: "Quarta", subtitle: "19° / 24°", badge: "🌧️" },
      ],
    },
  },
  news: {
    id: "news",
    name: "Notícias",
    description: "Feed de notícias curadas e alertas do ecossistema Nexus.",
    layout: "news-feed-v1",
    permissions: [],
    commandPatterns: [/not[ií]cias|manchetes|jornal|feed de not/i],
    aliases: ["noticias", "notícias", "manchetes"],
    accentColor: "#818cf8",
    hero: { title: "Central de Notícias", subtitle: "12 fontes monitoradas", highlight: "8", highlightLabel: "Novas hoje" },
    metrics: [
      { label: "Brasil", value: "24", tone: "cyan" },
      { label: "Tech", value: "11", tone: "purple" },
      { label: "Negócios", value: "9", tone: "green" },
      { label: "Alertas", value: "2", tone: "amber" },
    ],
    items: [
      { title: "IA generativa acelera automação em academias", subtitle: "TechCrunch · há 12 min", badge: "Tech", badgeTone: "purple" },
      { title: "B3 registra alta em empresas de saúde digital", subtitle: "Valor · há 34 min", badge: "Mercado", badgeTone: "green" },
      { title: "Nexus expande integrações para clínicas", subtitle: "Athenas Blog · há 1 h", badge: "Produto", badgeTone: "cyan" },
      { title: "Previsão de chuvas fortes na capital", subtitle: "Climatempo · há 2 h", badge: "Clima", badgeTone: "amber" },
    ],
  },
  calendar: {
    id: "calendar",
    name: "Calendário",
    description: "Visão mensal de eventos, feriados e marcos da plataforma.",
    layout: "calendar-month-v1",
    permissions: [],
    commandPatterns: [/calend[aá]rio|m[eê]s|vis[aã]o mensal/i],
    aliases: ["calendario", "calendário"],
    accentColor: "#a78bfa",
    hero: { title: "Junho 2025", subtitle: "3 feriados · 18 eventos", highlight: "20", highlightLabel: "Hoje" },
    metrics: [
      { label: "Eventos", value: "18", tone: "purple" },
      { label: "Reuniões", value: "7", tone: "cyan" },
      { label: "Deadlines", value: "4", tone: "amber" },
      { label: "Livres", value: "12", tone: "green" },
    ],
    items: [
      { title: "Seg 16", subtitle: "Review estratégico IA Mãe", meta: "09:00", badge: "Reunião", badgeTone: "cyan" },
      { title: "Qua 18", subtitle: "Release Athenas Desktop", meta: "14:00", badge: "Release", badgeTone: "purple" },
      { title: "Sex 20", subtitle: "Demo clientes enterprise", meta: "10:30", badge: "Comercial", badgeTone: "green" },
    ],
  },
  stocks: {
    id: "stocks",
    name: "Bolsa de Valores",
    description: "Cotações, índices e movimentação do mercado financeiro.",
    layout: "stocks-board-v1",
    permissions: [],
    commandPatterns: [/bolsa|a[cç][oõ]es|ibovespa|b3|cota[cç][aã]o|mercado financeiro/i],
    aliases: ["bolsa", "acoes", "ações", "ibovespa"],
    accentColor: "#34d399",
    hero: { title: "Ibovespa", subtitle: "Mercado aberto", highlight: "+1,24%", highlightLabel: "127.842 pts" },
    metrics: [
      { label: "PETR4", value: "+2,1%", tone: "green" },
      { label: "VALE3", value: "+0,8%", tone: "green" },
      { label: "ITUB4", value: "-0,4%", tone: "red" },
      { label: "USD/BRL", value: "5,42", tone: "amber" },
    ],
    items: [
      { title: "PETR4", subtitle: "R$ 38,42", meta: "+2,1%", badge: "Alta", badgeTone: "green" },
      { title: "VALE3", subtitle: "R$ 62,15", meta: "+0,8%", badge: "Alta", badgeTone: "green" },
      { title: "WEGE3", subtitle: "R$ 48,90", meta: "-1,2%", badge: "Baixa", badgeTone: "red" },
      { title: "BBDC4", subtitle: "R$ 14,22", meta: "+0,3%", badge: "Estável", badgeTone: "cyan" },
    ],
  },
  traffic: {
    id: "traffic",
    name: "Trânsito",
    description: "Condições de tráfego, rotas e tempo estimado de deslocamento.",
    layout: "traffic-map-v1",
    permissions: ["LOCATION_READ"],
    commandPatterns: [/tr[aâ]nsito|tr[aá]fego|congestionamento|rotas?|deslocamento/i],
    aliases: ["transito", "trânsito", "trafego"],
    accentColor: "#fb923c",
    hero: { title: "São Paulo — Centro", subtitle: "Tráfego moderado", highlight: "28 min", highlightLabel: " até Faria Lima" },
    metrics: [
      { label: "Marginal", value: "Lento", tone: "amber" },
      { label: "Pinheiros", value: "Parado", tone: "red" },
      { label: "9 de Julho", value: "Fluido", tone: "green" },
      { label: "Radares", value: "6", tone: "cyan" },
    ],
    items: [
      { title: "Av. Paulista → Faria Lima", subtitle: "28 min · rota recomendada", badge: "Moderado", badgeTone: "amber" },
      { title: "Marginal Tietê Leste", subtitle: "45 min · congestionamento", badge: "Lento", badgeTone: "red" },
      { title: "Av. Brasil", subtitle: "19 min · tráfego fluido", badge: "Bom", badgeTone: "green" },
    ],
  },
  agenda: {
    id: "agenda",
    name: "Agenda",
    description: "Compromissos do dia, tarefas e lembretes prioritários.",
    layout: "agenda-day-v1",
    permissions: [],
    commandPatterns: [/agenda|compromissos?|tarefas?|o que tenho hoje|minha agenda/i],
    aliases: ["agenda", "compromissos", "tarefas"],
    accentColor: "#22d3ee",
    hero: { title: "Agenda de Hoje", subtitle: "Sexta-feira, 20 de junho", highlight: "5", highlightLabel: "Compromissos" },
    metrics: [
      { label: "Reuniões", value: "3", tone: "cyan" },
      { label: "Tarefas", value: "7", tone: "purple" },
      { label: "Urgentes", value: "2", tone: "red" },
      { label: "Concluídas", value: "4", tone: "green" },
    ],
    items: [
      { title: "09:00 — Stand-up Nexus", subtitle: "Sala de Comando · 30 min", badge: "Em 15 min", badgeTone: "amber" },
      { title: "11:00 — Review IAs Filhas", subtitle: "Centro de Operações", badge: "Confirmado", badgeTone: "green" },
      { title: "14:30 — Alinhamento comercial", subtitle: "Google Meet", badge: "Pendente", badgeTone: "cyan" },
      { title: "17:00 — Fechamento financeiro", subtitle: "Relatório mensal", badge: "Urgente", badgeTone: "red" },
    ],
  },
  emails: {
    id: "emails",
    name: "E-mails",
    description: "Caixa de entrada prioritária e resumo inteligente de mensagens.",
    layout: "inbox-v1",
    permissions: [],
    commandPatterns: [/e-?mail|e-?mails|correio|caixa de entrada|mensagens/i],
    aliases: ["email", "emails", "e-mails"],
    accentColor: "#60a5fa",
    hero: { title: "Caixa de Entrada", subtitle: "marco@athenas.ai", highlight: "12", highlightLabel: "Não lidos" },
    metrics: [
      { label: "Não lidos", value: "12", tone: "cyan" },
      { label: "Prioritários", value: "4", tone: "red" },
      { label: "Respostas", value: "3", tone: "amber" },
      { label: "Arquivados", value: "28", tone: "green" },
    ],
    items: [
      { title: "Proposta comercial — Grupo FitLife", subtitle: "Comercial · há 20 min", badge: "Prioritário", badgeTone: "red" },
      { title: "Relatório semanal de uso da plataforma", subtitle: "Analytics · há 1 h", badge: "Novo", badgeTone: "cyan" },
      { title: "Atualização de segurança MFA", subtitle: "Segurança · há 3 h", badge: "Importante", badgeTone: "amber" },
    ],
  },
  cameras: {
    id: "cameras",
    name: "Câmeras",
    description: "Monitoramento de câmeras conectadas e alertas visuais.",
    layout: "cameras-grid-v1",
    permissions: ["CAMERA_READ"],
    commandPatterns: [/c[aâ]meras?|monitoramento|v[ií]deo|seguran[cç]a visual/i],
    aliases: ["cameras", "câmeras", "camera"],
    accentColor: "#f472b6",
    hero: { title: "Central de Câmeras", subtitle: "6 câmeras online", highlight: "6/6", highlightLabel: "Ativas" },
    metrics: [
      { label: "Online", value: "6", tone: "green" },
      { label: "Gravando", value: "4", tone: "cyan" },
      { label: "Alertas", value: "0", tone: "green" },
      { label: "Offline", value: "0", tone: "amber" },
    ],
    items: [
      { title: "Recepção — Matriz", subtitle: "Transmissão ao vivo", badge: "Online", badgeTone: "green" },
      { title: "Data Center", subtitle: "Gravação contínua", badge: "Online", badgeTone: "green" },
      { title: "Estacionamento", subtitle: "Detecção de movimento", badge: "Online", badgeTone: "cyan" },
      { title: "Sala de Comando", subtitle: "Visão panorâmica", badge: "Online", badgeTone: "green" },
    ],
  },
  academia: {
    id: "academia",
    name: "Academia",
    description: "Treinos, alunos ativos e performance das unidades fitness.",
    layout: "gym-dashboard-v1",
    permissions: [],
    commandPatterns: [/academia|treino|fitness|personal|muscula[cç][aã]o|alunos ativos/i],
    aliases: ["academia", "treino", "fitness"],
    accentColor: "#ef4444",
    hero: { title: "Nexus Academia", subtitle: "Rede FitLife · 12 unidades", highlight: "847", highlightLabel: "Alunos ativos" },
    metrics: [
      { label: "Check-ins hoje", value: "312", tone: "green" },
      { label: "Treinos IA", value: "156", tone: "cyan" },
      { label: "Novos alunos", value: "18", tone: "purple" },
      { label: "Ocupação", value: "78%", tone: "amber" },
    ],
    items: [
      { title: "Unidade Paulista", subtitle: "92 check-ins · pico 18h", badge: "Alta", badgeTone: "red" },
      { title: "Unidade Moema", subtitle: "64 check-ins · estável", badge: "Normal", badgeTone: "green" },
      { title: "Plano Premium", subtitle: "+12 matrículas esta semana", badge: "Crescendo", badgeTone: "cyan" },
    ],
  },
  financial: {
    id: "financial",
    name: "Financeiro",
    description: "Receita, despesas, fluxo de caixa e indicadores financeiros.",
    layout: "finance-dashboard-v1",
    permissions: ["FINANCE_READ"],
    commandPatterns: [/financeiro|finan[cç]as|receita|fluxo de caixa|faturamento/i],
    aliases: ["financeiro", "financas", "receita"],
    accentColor: "#10b981",
    hero: { title: "Painel Financeiro", subtitle: "Consolidado · Junho 2025", highlight: "R$ 284K", highlightLabel: "Receita MTD" },
    metrics: [
      { label: "MRR", value: "R$ 892K", tone: "green" },
      { label: "Despesas", value: "R$ 412K", tone: "amber" },
      { label: "Margem", value: "54%", tone: "cyan" },
      { label: "Inadimpl.", value: "2,1%", tone: "red" },
    ],
    items: [
      { title: "Assinaturas SaaS", subtitle: "R$ 156K · +8% vs mês anterior", badge: "Recorrente", badgeTone: "green" },
      { title: "Serviços enterprise", subtitle: "R$ 98K · 3 contratos novos", badge: "Projeto", badgeTone: "purple" },
      { title: "Infraestrutura cloud", subtitle: "R$ 42K · dentro do budget", badge: "Despesa", badgeTone: "amber" },
    ],
  },
  sales: {
    id: "sales",
    name: "Vendas",
    description: "Pipeline comercial, leads e conversões do time de vendas.",
    layout: "sales-pipeline-v1",
    permissions: ["CRM_READ"],
    commandPatterns: [/vendas|comercial|pipeline|leads?|crm|propostas?/i],
    aliases: ["vendas", "comercial", "leads"],
    accentColor: "#f59e0b",
    hero: { title: "Pipeline Comercial", subtitle: "32 oportunidades ativas", highlight: "R$ 1,2M", highlightLabel: "Em negociação" },
    metrics: [
      { label: "Leads novos", value: "47", tone: "cyan" },
      { label: "Propostas", value: "12", tone: "purple" },
      { label: "Fechados", value: "8", tone: "green" },
      { label: "Taxa conv.", value: "24%", tone: "amber" },
    ],
    items: [
      { title: "Grupo FitLife — Enterprise", subtitle: "R$ 480K · proposta enviada", badge: "Quente", badgeTone: "red" },
      { title: "Clínica Saúde+ — Pro", subtitle: "R$ 89K · demo agendada", badge: "Morno", badgeTone: "amber" },
      { title: "Rede Jurídica ABC", subtitle: "R$ 210K · negociação", badge: "Ativo", badgeTone: "cyan" },
    ],
  },
  reports: {
    id: "reports",
    name: "Relatórios",
    description: "Relatórios gerenciais, exportações e dashboards executivos.",
    layout: "reports-hub-v1",
    permissions: ["REPORTS_READ"],
    commandPatterns: [/relat[oó]rios?|dashboards?|exporta[cç][aã]o|an[aá]lise gerencial/i],
    aliases: ["relatorios", "relatórios", "reports"],
    accentColor: "#6366f1",
    hero: { title: "Central de Relatórios", subtitle: "24 modelos disponíveis", highlight: "6", highlightLabel: "Gerados hoje" },
    metrics: [
      { label: "Executivos", value: "8", tone: "purple" },
      { label: "Operacionais", value: "10", tone: "cyan" },
      { label: "Financeiros", value: "4", tone: "green" },
      { label: "Agendados", value: "3", tone: "amber" },
    ],
    items: [
      { title: "Performance IAs Filhas — Semanal", subtitle: "Gerado às 06:00 · PDF", badge: "Pronto", badgeTone: "green" },
      { title: "Uso da Plataforma — Mensal", subtitle: "Analytics · 42 páginas", badge: "Pronto", badgeTone: "green" },
      { title: "Churn Risk — Clientes Enterprise", subtitle: "Atualizado há 2 h", badge: "Novo", badgeTone: "cyan" },
      { title: "Auditoria de Segurança", subtitle: "Agendado · domingo 03:00", badge: "Agendado", badgeTone: "amber" },
    ],
  },
};

export const MOTHER_SCREEN_LIST = Object.values(MOTHER_SCREENS);

export function getMotherScreen(id: string): MotherScreenDefinition | undefined {
  return MOTHER_SCREENS[id];
}
