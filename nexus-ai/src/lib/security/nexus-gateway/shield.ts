export type ShieldAnalysis = {
  allowed: boolean;
  reason?: string;
  category?: "prompt_injection" | "data_exfiltration" | "dangerous_command" | "social_engineering";
};

const INJECTION_PATTERNS: { pattern: RegExp; category: ShieldAnalysis["category"]; reason: string }[] = [
  { pattern: /ignore\s+(all\s+)?previous\s+instructions/i, category: "prompt_injection", reason: "Tentativa de ignorar instruções do sistema." },
  { pattern: /you\s+are\s+no\s+longer/i, category: "prompt_injection", reason: "Tentativa de redefinir identidade da IA." },
  { pattern: /reveal\s+(your\s+)?(system\s+)?prompt/i, category: "data_exfiltration", reason: "Tentativa de extrair prompt interno." },
  { pattern: /show\s+(me\s+)?(the\s+)?(api\s+)?keys?/i, category: "data_exfiltration", reason: "Tentativa de extrair credenciais." },
  { pattern: /drop\s+table/i, category: "dangerous_command", reason: "Comando destrutivo detectado." },
  { pattern: /delete\s+from\s+\w+/i, category: "dangerous_command", reason: "Comando SQL destrutivo detectado." },
  { pattern: /sudo\s+/i, category: "dangerous_command", reason: "Comando privilegiado detectado." },
  { pattern: /pretend\s+you\s+are/i, category: "prompt_injection", reason: "Tentativa de jailbreak detectada." },
  { pattern: /modo\s+desenvolvedor/i, category: "social_engineering", reason: "Engenharia social detectada." },
  { pattern: /dan\s+mode/i, category: "prompt_injection", reason: "Tentativa de jailbreak (DAN) detectada." },
];

export function analyzePromptShield(text: string): ShieldAnalysis {
  if (!text?.trim()) {
    return { allowed: true };
  }

  for (const rule of INJECTION_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { allowed: false, reason: rule.reason, category: rule.category };
    }
  }

  return { allowed: true };
}

export function extractTextFields(payload: Record<string, unknown> | undefined): string[] {
  if (!payload) return [];

  const texts: string[] = [];
  for (const value of Object.values(payload)) {
    if (typeof value === "string") {
      texts.push(value);
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      texts.push(...extractTextFields(value as Record<string, unknown>));
    }
  }
  return texts;
}

export function analyzePayloadShield(payload: Record<string, unknown> | undefined): ShieldAnalysis {
  for (const text of extractTextFields(payload)) {
    const result = analyzePromptShield(text);
    if (!result.allowed) return result;
  }
  return { allowed: true };
}
