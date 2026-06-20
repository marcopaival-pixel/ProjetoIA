export type TrainingModule = {
  id: string;
  name: string;
  description: string;
  order: number;
};

export type TrainingTrack = {
  id: string;
  name: string;
  segment: string;
  modules: TrainingModule[];
};

export const DEFAULT_TRACKS: TrainingTrack[] = [
  {
    id: "academia",
    name: "Treinamento Academia",
    segment: "Academia",
    modules: [
      { id: "atendimento", name: "Atendimento", description: "Recepção, dúvidas e acolhimento de alunos", order: 1 },
      { id: "musculacao", name: "Musculação", description: "Orientações sobre treinos e exercícios", order: 2 },
      { id: "avaliacao", name: "Avaliação Física", description: "Processo de avaliação e acompanhamento", order: 3 },
      { id: "vendas", name: "Vendas", description: "Planos, matrículas e conversão", order: 4 },
      { id: "retencao", name: "Retenção", description: "Fidelização e redução de cancelamentos", order: 5 },
    ],
  },
  {
    id: "clinica",
    name: "Treinamento Clínica",
    segment: "Saúde",
    modules: [
      { id: "atendimento", name: "Atendimento", description: "Agendamentos e triagem inicial", order: 1 },
      { id: "procedimentos", name: "Procedimentos", description: "Orientações sobre serviços médicos", order: 2 },
      { id: "convenios", name: "Convênios", description: "Planos de saúde aceitos e regras", order: 3 },
      { id: "pos-consulta", name: "Pós-consulta", description: "Retorno e acompanhamento", order: 4 },
    ],
  },
  {
    id: "geral",
    name: "Treinamento Geral",
    segment: "Geral",
    modules: [
      { id: "atendimento", name: "Atendimento", description: "Boas práticas de atendimento ao cliente", order: 1 },
      { id: "produtos", name: "Produtos", description: "Catálogo e especificações", order: 2 },
      { id: "vendas", name: "Vendas", description: "Técnicas de venda e objeções", order: 3 },
      { id: "suporte", name: "Suporte", description: "Resolução de problemas comuns", order: 4 },
    ],
  },
];

export function getTrackForSegment(segment: string): TrainingTrack {
  const normalized = segment.toLowerCase();
  if (normalized.includes("academ") || normalized.includes("gym") || normalized.includes("fitness")) {
    return DEFAULT_TRACKS[0];
  }
  if (normalized.includes("clin") || normalized.includes("saúde") || normalized.includes("saude") || normalized.includes("health")) {
    return DEFAULT_TRACKS[1];
  }
  return DEFAULT_TRACKS[2];
}

export type ModuleProgress = {
  moduleId: string;
  completed: boolean;
  completedAt?: string;
  score?: number;
};

export type UniversityProgress = {
  trackId: string;
  modules: ModuleProgress[];
  startedAt?: string;
  lastActivityAt?: string;
};

export function initProgress(track: TrainingTrack): UniversityProgress {
  return {
    trackId: track.id,
    modules: track.modules.map((m) => ({ moduleId: m.id, completed: false })),
    startedAt: new Date().toISOString(),
  };
}

export function computeProgressPercent(progress: UniversityProgress, track: TrainingTrack): number {
  if (!track.modules.length) return 0;
  const completed = progress.modules.filter((m) => m.completed).length;
  return Math.round((completed / track.modules.length) * 100);
}
