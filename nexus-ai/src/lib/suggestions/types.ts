export type SuggestionType = "faq" | "campaign" | "training" | "knowledge";

export type Suggestion = {
  id: string;
  type: SuggestionType;
  title: string;
  message: string;
  actionLabel: string;
  priority: "high" | "medium" | "low";
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type SuggestionState = {
  dismissed: string[];
  completed: string[];
  drafts: Record<string, unknown>;
};

export function getSuggestionState(config: Record<string, unknown> | null): SuggestionState {
  const s = config?.suggestions as SuggestionState | undefined;
  return {
    dismissed: s?.dismissed ?? [],
    completed: s?.completed ?? [],
    drafts: s?.drafts ?? {},
  };
}
