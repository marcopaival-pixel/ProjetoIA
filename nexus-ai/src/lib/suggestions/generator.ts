import type { Suggestion } from "./types";

type GenerateInput = {
  childAIName: string;
  segment: string;
  pendingDocuments: number;
  totalMemories: number;
  simulationChats: number;
  productionChats: number;
  topTopics: { topic: string; count: number }[];
  pendingTrainings: number;
};

export function generateSuggestions(input: GenerateInput): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const now = new Date().toISOString();

  if (input.pendingDocuments > 0) {
    suggestions.push({
      id: `faq-pending-${Date.now()}`,
      type: "faq",
      title: "Aprovar conhecimento pendente",
      message: `${input.pendingDocuments} documento(s) aguardando aprovação. Deseja revisar e criar FAQs na base oficial?`,
      actionLabel: "Revisar conhecimento",
      priority: "high",
      metadata: { count: input.pendingDocuments },
      createdAt: now,
    });
  }

  if (input.topTopics.length > 0 && input.topTopics[0].count >= 2) {
    const top = input.topTopics[0];
    suggestions.push({
      id: `faq-topic-${top.topic}`,
      type: "faq",
      title: `FAQ sobre ${top.topic}`,
      message: `Percebi aumento de dúvidas sobre "${top.topic}" (${top.count} registros na memória). Deseja criar um FAQ?`,
      actionLabel: "Criar FAQ",
      priority: "medium",
      metadata: { topic: top.topic, count: top.count },
      createdAt: now,
    });
  }

  if (input.simulationChats > 5 && input.productionChats < 3) {
    suggestions.push({
      id: "go-production",
      type: "training",
      title: "Liberar para produção",
      message: `Você fez ${input.simulationChats} testes em simulação. A IA parece pronta — deseja ativar o modo produção?`,
      actionLabel: "Ir para o Chat",
      priority: "medium",
      metadata: { simulationChats: input.simulationChats },
      createdAt: now,
    });
  }

  if (input.segment.toLowerCase().includes("academ") || input.segment.toLowerCase().includes("gym")) {
    suggestions.push({
      id: "campaign-weight-loss",
      type: "campaign",
      title: "Campanha de emagrecimento",
      message: "Muitos clientes perguntam sobre treino para emagrecimento. Deseja criar uma campanha?",
      actionLabel: "Criar campanha",
      priority: "low",
      metadata: { theme: "emagrecimento" },
      createdAt: now,
    });
  }

  if (input.pendingTrainings > 0) {
    suggestions.push({
      id: "training-pending",
      type: "training",
      title: "Treinamentos pendentes",
      message: `${input.pendingTrainings} aprendizado(s) aguardando validação. Complete os treinamentos na Universidade.`,
      actionLabel: "Ver Universidade",
      priority: "high",
      metadata: { count: input.pendingTrainings },
      createdAt: now,
    });
  }

  if (input.totalMemories < 5) {
    suggestions.push({
      id: "knowledge-bootstrap",
      type: "knowledge",
      title: "Enriquecer base de conhecimento",
      message: "Sua IA tem poucos conhecimentos aprovados. Faça upload de manuais e materiais para melhorar o atendimento.",
      actionLabel: "Ensinar a IA",
      priority: "medium",
      metadata: { totalMemories: input.totalMemories },
      createdAt: now,
    });
  }

  return suggestions;
}
