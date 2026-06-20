export function resolveExpiresAtFromDays(expiresInDays?: number | null): Date | null {
  if (expiresInDays == null || expiresInDays <= 0) return null;
  return new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
}

/** Mapeia expiresAt existente para a opção mais próxima do seletor de TTL. */
export function expiresInDaysOptionFromDate(expiresAt?: string | Date | null): string {
  if (!expiresAt) return "0";

  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "0";

  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  if (days <= 7) return "7";
  if (days <= 30) return "30";
  return "90";
}

export function formatRemainingTtl(expiresAt?: string | Date | null): string | null {
  if (!expiresAt) return null;

  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expirada";

  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  if (days === 1) return "1 dia restante";
  if (days < 30) return `${days} dias restantes`;
  return `${days} dias restantes`;
}
