import { db } from "@/lib/db";

export const DEFAULT_PRICING = {
  "gpt-4o": { provider: "openai", inputCostPer1k: 0.025, outputCostPer1k: 0.075, inputPricePer1k: 0.05, outputPricePer1k: 0.15 },
  "gpt-4o-mini": { provider: "openai", inputCostPer1k: 0.00075, outputCostPer1k: 0.003, inputPricePer1k: 0.002, outputPricePer1k: 0.008 },
  "claude-3-5-sonnet": { provider: "anthropic", inputCostPer1k: 0.015, outputCostPer1k: 0.075, inputPricePer1k: 0.03, outputPricePer1k: 0.15 },
  "gemini-1.5-pro": { provider: "google", inputCostPer1k: 0.017, outputCostPer1k: 0.05, inputPricePer1k: 0.035, outputPricePer1k: 0.10 },
};

export class AiPricingService {
  static async getPricing(modelName: string) {
    const pricing = await db.aiPricing.findUnique({
      where: { modelName }
    });
    
    if (pricing) return pricing;
    
    // Fallback to default
    const fallback = DEFAULT_PRICING[modelName as keyof typeof DEFAULT_PRICING];
    if (fallback) {
      return fallback;
    }

    // Default catch-all
    return {
      inputCostPer1k: 0.01,
      outputCostPer1k: 0.03,
      inputPricePer1k: 0.02,
      outputPricePer1k: 0.06
    };
  }

  static async calculateFinancials(modelName: string, inputTokens: number, outputTokens: number) {
    const pricing = await this.getPricing(modelName);
    
    const cost = (inputTokens / 1000) * pricing.inputCostPer1k + (outputTokens / 1000) * pricing.outputCostPer1k;
    const revenue = (inputTokens / 1000) * pricing.inputPricePer1k + (outputTokens / 1000) * pricing.outputPricePer1k;
    const profit = revenue - cost;

    return { cost, revenue, profit };
  }
}
