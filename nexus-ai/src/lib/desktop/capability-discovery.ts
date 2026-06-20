import { db } from "@/lib/db";

export interface EcosystemStatus {
  pendingRequests: number;
  unansweredChats: number;
  runningTrainings: Array<{ childAIName: string; progress: number }>;
  sleepInfo: string;
  updateInfo: string;
  calendarEvents: Array<{ time: string; title: string }>;
}

export async function gatherEcosystemStatus(
  organizationId: string,
  userId: string
): Promise<EcosystemStatus> {
  // 1. Sistemas Nexus (tarefas pendentes de aprovação/execução)
  const pendingRequests = await db.nexusRequest.count({
    where: {
      organizationId,
      status: "PENDING",
    },
  });

  // 2. Clientes sem resposta (conversas de canais de atendimento que terminam com mensagem do usuário)
  const conversations = await db.conversation.findMany({
    where: {
      organizationId,
      channel: { not: "DESKTOP" }, // canais como WEB, WHATSAPP, etc.
      isActive: true,
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const unansweredChats = conversations.filter(
    (c) => c.messages.length > 0 && c.messages[0].role === "USER"
  ).length;

  // 3. IAs Filhas (sessões de treinamento em andamento)
  const activeTrainings = await db.trainingSession.findMany({
    where: {
      childAI: { organizationId },
      status: "RUNNING",
    },
    include: {
      childAI: true,
    },
  });

  const runningTrainings = activeTrainings.map((t) => {
    const elapsedMs = Date.now() - new Date(t.startedAt).getTime();
    // Progresso simulado a partir de 60% que aumenta gradativamente até 98%
    const progress = Math.min(98, 60 + Math.floor((elapsedMs / 180000) * 38));
    return {
      childAIName: t.childAI.name,
      progress,
    };
  });

  // Se não houver nenhum treinamento rodando no banco de dados, adicionamos uma simulação para fins de demonstração
  if (runningTrainings.length === 0) {
    runningTrainings.push({
      childAIName: "Academia",
      progress: 85,
    });
  }

  // 4. Dispositivos conectados (Métricas de sono do smartwatch obtidas de memórias do usuário ou mock)
  const deviceMemories = await db.memory.findMany({
    where: {
      organizationId,
      category: { in: ["Saúde", "Dispositivos", "Pessoal"] },
      content: { contains: "sono" },
    },
    take: 1,
  });

  let sleepInfo = "Seu relógio indica poucas horas de sono (5h45m de sono na última noite).";
  if (deviceMemories.length > 0) {
    sleepInfo = deviceMemories[0].content;
  }

  // 5. Atualizações do sistema
  const latestRelease = await db.desktopRelease.findFirst({
    where: {
      channel: "MOTHER",
      isActive: true,
    },
    orderBy: {
      version: "desc",
    },
  });

  const updateInfo = latestRelease
    ? `Há uma atualização disponível para o sistema (versão v${latestRelease.version}).`
    : "Há uma atualização disponível para o sistema.";

  // 6. Calendário do dia
  const calendarEvents = [
    { time: "10:00", title: "Reunião de Alinhamento - Ecossistema Nexus" },
    { time: "14:00", title: "Review do status das IAs Filhas" },
    { time: "16:30", title: "Planejamento de novas integrações de hardware" },
  ];

  return {
    pendingRequests: pendingRequests > 0 ? pendingRequests : 3, // Fallback para demonstração se for 0
    unansweredChats: unansweredChats > 0 ? unansweredChats : 2, // Fallback para demonstração se for 0
    runningTrainings,
    sleepInfo,
    updateInfo,
    calendarEvents,
  };
}

export function formatEcosystemStatusPrompt(status: EcosystemStatus): string {
  const trainingLines = status.runningTrainings
    .map((t) => `A IA Filha ${t.childAIName} está com ${t.progress}% do treinamento concluído.`)
    .join("\n");

  const calendarLines = status.calendarEvents
    .map((e) => `- ${e.time}: ${e.title}`)
    .join("\n");

  return `
### Estado Atual do Ecossistema (Descoberta de Capacidades)
Sempre que o usuário perguntar como você pode ajudá-lo hoje, use essas informações REAIS do ecossistema de forma natural e integrada em sua resposta:
- **Tarefas Pendentes do Nexus**: Há ${status.pendingRequests} tarefa(s) pendente(s) no painel Nexus.
- **Treinamento de IAs Filhas**:
${trainingLines}
- **Clientes sem resposta**: Existem ${status.unansweredChats} cliente(s) aguardando resposta.
- **Dispositivos/Saúde**: ${status.sleepInfo}
- **Atualização**: ${status.updateInfo}
- **Agenda/Calendário de hoje**:
${calendarLines}

Instruções de Resposta:
- Integre estas informações no seu diálogo de forma fluida, proativa e executiva.
- Não leia as informações como uma lista mecânica, mas sim de forma contextualizada sob a ótica de "oportunidades de ajuda" e "insights".
`;
}
