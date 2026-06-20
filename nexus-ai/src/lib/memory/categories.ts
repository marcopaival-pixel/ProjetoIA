export const MEMORY_CATEGORIES = [
  "Projeto",
  "Funcionalidade",
  "Decisão",
  "Regra de Negócio",
  "Cliente",
  "Ideia",
  "Processo",
  "Roadmap",
  "Meta",
  "Conversa",
  "Produto",
  "Documentação",
  "Contrato",
  "Financeiro",
  "Marketing",
  "Geral",
] as const;

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export function normalizeCategory(value?: string): string {
  if (!value?.trim()) return "Geral";
  const match = MEMORY_CATEGORIES.find(
    (c) => c.toLowerCase() === value.trim().toLowerCase()
  );
  return match ?? value.trim();
}
