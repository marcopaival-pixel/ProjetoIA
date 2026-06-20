const DEFAULT_PLATFORM_WAKE_WORDS = [
  "atenas",
  "athenas",
  "antenas",
  "ia mae",
  "nexus",
  "nexos",
  "nexo",
  "nesus",
  "central",
];

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/h/g, "");
}

export function buildWakeWordList(wakeWord: string, extraWords: string[] = []): string[] {
  const normalized = normalizeForMatch(wakeWord);
  const words = [normalized, ...extraWords.map(normalizeForMatch), ...DEFAULT_PLATFORM_WAKE_WORDS];
  return [...new Set(words.filter(Boolean))];
}

export function containsWakeWord(text: string, wakeWords: string[]): boolean {
  const normalized = normalizeForMatch(text);
  return wakeWords.some((word) => normalized.includes(word));
}

/** Remove palavras de ativação do início/meio do comando transcrito. */
export function stripWakeWords(text: string, wakeWords: string[]): string {
  let result = text.trim();
  const sorted = [...wakeWords].sort((a, b) => b.length - a.length);

  for (const word of sorted) {
    const pattern = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(`\\b${pattern}\\b[,\\s:.-]*`, "gi"), " ");
  }

  result = result.replace(/^[,.\s:-]+/, "").replace(/\s+/g, " ").trim();
  return result || text.trim();
}
