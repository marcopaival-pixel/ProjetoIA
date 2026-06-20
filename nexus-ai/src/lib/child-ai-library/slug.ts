export function childAISlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function suggestUniqueChildAIName(baseName: string, existingSlugs: Set<string>): string {
  const trimmed = baseName.trim();
  if (!trimmed) return trimmed;

  if (!existingSlugs.has(childAISlug(trimmed))) return trimmed;

  for (let i = 2; i <= 99; i++) {
    const candidate = `${trimmed} ${i}`;
    if (!existingSlugs.has(childAISlug(candidate))) return candidate;
  }

  return `${trimmed} ${Date.now().toString().slice(-4)}`;
}
