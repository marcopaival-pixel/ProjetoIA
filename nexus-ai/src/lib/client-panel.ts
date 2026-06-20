/** Helpers for the tenant/client dashboard — no Mother AI surface. */

export function buildClientWakeWords(aiName: string, slug?: string): string[] {
  const words = new Set<string>();
  const name = aiName.trim().toLowerCase();
  if (name) {
    words.add(name);
    name.split(/\s+/).forEach((part) => {
      if (part.length >= 3) words.add(part);
    });
  }
  if (slug) {
    const slugPart = slug.split("-")[0];
    if (slugPart.length >= 3) words.add(slugPart);
  }
  words.add("assistente");
  words.add("hey");
  return [...words];
}

export function isClientChildMode(childAIId?: string): boolean {
  return Boolean(childAIId);
}
