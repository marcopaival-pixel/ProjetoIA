export type ToolRisk = "LOW" | "MEDIUM" | "HIGH";
export type ToolPermission = "READ_ONLY" | "READ_WRITE" | "EXECUTE";

export interface ToolMetadata {
  id: string;
  name: string;
  description: string;
  category: string;
  risk: ToolRisk;
  permission: ToolPermission;
  recommendedSegments: string[];
}

export const TOOL_REGISTRY: ToolMetadata[] = [
  {
    id: "consultarBancoConhecimento",
    name: "Consultar Banco de Conhecimento",
    description: "Permite à IA ler manuais, documentações e processos da organização.",
    category: "CONHECIMENTO",
    risk: "LOW",
    permission: "READ_ONLY",
    recommendedSegments: ["TODOS"]
  },
  {
    id: "consultarDadosCliente",
    name: "Consultar Dados do Cliente",
    description: "Acessa informações de CRM, leads e uso geral.",
    category: "CRM",
    risk: "MEDIUM",
    permission: "READ_ONLY",
    recommendedSegments: ["VENDAS", "SUPORTE", "MARKETING"]
  },
  {
    id: "consultarMemoriaGlobal",
    name: "Consultar Memória Global",
    description: "Acessa as memórias de longo prazo da organização.",
    category: "MEMORIA",
    risk: "LOW",
    permission: "READ_ONLY",
    recommendedSegments: ["TODOS"]
  },
  {
    id: "registrarAprendizado",
    name: "Registrar Aprendizado",
    description: "Grava um novo insight ou regra na memória corporativa.",
    category: "MEMORIA",
    risk: "HIGH", // Modifica estado
    permission: "READ_WRITE",
    recommendedSegments: ["GESTAO", "ANALISE"]
  },
  {
    id: "consultarFaturas",
    name: "Consultar Faturas",
    description: "Verifica status de pagamentos e fluxo de caixa.",
    category: "FINANCEIRO",
    risk: "MEDIUM",
    permission: "READ_ONLY",
    recommendedSegments: ["FINANCEIRO", "COBRANCA"]
  },
  {
    id: "dispararCobranca",
    name: "Disparar Cobrança Automática",
    description: "Envia um link de pagamento ou aviso via WhatsApp/Email.",
    category: "FINANCEIRO",
    risk: "HIGH",
    permission: "EXECUTE",
    recommendedSegments: ["COBRANCA"]
  },
  {
    id: "consultarClimaClimatico",
    name: "Consultar Informações Climáticas",
    description: "Consulta o clima atual, previsão de 7 dias e recomendações de saúde para qualquer cidade.",
    category: "UTILITARIOS",
    risk: "LOW",
    permission: "READ_ONLY",
    recommendedSegments: ["TODOS"]
  }
];

export function getSafeToolsForSegment(segment: string, maxRiskAllowed: ToolRisk = "MEDIUM"): ToolMetadata[] {
  const riskLevels = { "LOW": 1, "MEDIUM": 2, "HIGH": 3 };
  const maxRiskValue = riskLevels[maxRiskAllowed];

  return TOOL_REGISTRY.filter(tool => {
    const isSegmentMatch = tool.recommendedSegments.includes("TODOS") || tool.recommendedSegments.includes(segment.toUpperCase());
    const isRiskAcceptable = riskLevels[tool.risk] <= maxRiskValue;
    return isSegmentMatch && isRiskAcceptable;
  });
}
