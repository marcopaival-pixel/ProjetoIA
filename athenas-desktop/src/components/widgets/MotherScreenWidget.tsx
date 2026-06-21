import React from "react";
import { getScreenName } from "../../lib/mother-screens";

type MotherScreenWidgetProps = {
  screenId: string;
  data?: Record<string, unknown>;
};

const MOCK: Record<string, { hero: string; subtitle: string; highlight: string; items: string[] }> = {
  news: { hero: "Central de Notícias", subtitle: "12 fontes monitoradas", highlight: "8 novas", items: ["IA generativa acelera automação", "B3 registra alta em saúde digital", "Nexus expande integrações"] },
  calendar: { hero: "Junho 2025", subtitle: "18 eventos este mês", highlight: "20 — Hoje", items: ["Review estratégico IA Mãe", "Release Athenas Desktop", "Demo clientes enterprise"] },
  stocks: { hero: "Ibovespa", subtitle: "Mercado aberto", highlight: "+1,24%", items: ["PETR4 +2,1%", "VALE3 +0,8%", "ITUB4 -0,4%"] },
  traffic: { hero: "São Paulo — Centro", subtitle: "Tráfego moderado", highlight: "28 min", items: ["Paulista → Faria Lima", "Marginal Tietê Leste", "Av. Brasil fluida"] },
  agenda: { hero: "Agenda de Hoje", subtitle: "5 compromissos", highlight: "09:00 Stand-up", items: ["Review IAs Filhas 11:00", "Alinhamento comercial 14:30", "Fechamento financeiro 17:00"] },
  emails: { hero: "Caixa de Entrada", subtitle: "12 não lidos", highlight: "4 prioritários", items: ["Proposta FitLife", "Relatório semanal", "Alerta MFA"] },
  cameras: { hero: "Central de Câmeras", subtitle: "6 câmeras online", highlight: "6/6 ativas", items: ["Recepção Matriz", "Data Center", "Estacionamento"] },
  academia: { hero: "Nexus Academia", subtitle: "847 alunos ativos", highlight: "312 check-ins", items: ["Unidade Paulista", "Unidade Moema", "Plano Premium +12"] },
  financial: { hero: "Painel Financeiro", subtitle: "Junho 2025", highlight: "R$ 284K MTD", items: ["Assinaturas SaaS R$ 156K", "Enterprise R$ 98K", "Cloud R$ 42K"] },
  sales: { hero: "Pipeline Comercial", subtitle: "32 oportunidades", highlight: "R$ 1,2M", items: ["Grupo FitLife", "Clínica Saúde+", "Rede Jurídica ABC"] },
  reports: { hero: "Central de Relatórios", subtitle: "24 modelos", highlight: "6 gerados hoje", items: ["Performance IAs Filhas", "Uso da Plataforma", "Churn Risk Enterprise"] },
};

export function MotherScreenWidget({ screenId, data }: MotherScreenWidgetProps) {
  const mock = MOCK[screenId];
  const title = (data?.title as string) || getScreenName(screenId);

  if (!mock) {
    return (
      <div style={{ padding: 24, color: "#94a3b8", textAlign: "center" }}>
        Tela <strong>{title}</strong> não encontrada.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 8, color: "#f1f5f9", minHeight: "60vh" }}>
      <div style={{ borderRadius: 16, padding: 24, background: "linear-gradient(135deg, rgba(0,240,255,0.12), rgba(15,23,42,0.95))", border: "1px solid rgba(255,255,255,0.08)" }}>
        <p style={{ fontSize: 11, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase" }}>{title}</p>
        <h2 style={{ fontSize: 28, margin: "8px 0" }}>{mock.hero}</h2>
        <p style={{ color: "#cbd5e1" }}>{mock.subtitle}</p>
        <p style={{ fontSize: 32, marginTop: 16, color: "#00f0ff" }}>{mock.highlight}</p>
      </div>
      <div style={{ borderRadius: 16, padding: 16, background: "rgba(17,24,39,0.7)", border: "1px solid rgba(255,255,255,0.05)" }}>
        {mock.items.map((item) => (
          <div key={item} style={{ padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
