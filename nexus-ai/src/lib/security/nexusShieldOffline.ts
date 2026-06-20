import { analyzePromptShield } from "./nexus-gateway/shield";
import { syncManager } from "../offline/syncManager";

export class NexusShieldOffline {
  static analyzePrompt(prompt: string): { allowed: boolean; reason?: string } {
    const result = analyzePromptShield(prompt);
    if (!result.allowed) {
      this.logViolation(prompt, result.reason ?? "Violação detectada");
    }
    return result;
  }

  private static logViolation(prompt: string, reason: string) {
    console.error(`[NexusShield Edge] Violation: ${reason}`);
    syncManager.enqueue({
      type: "USAGE_LOG",
      payload: { event: "SECURITY_VIOLATION", prompt, reason },
    });
  }
}
