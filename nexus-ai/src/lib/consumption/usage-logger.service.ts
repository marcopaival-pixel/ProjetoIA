import { db } from "@/lib/db";
import { AiPricingService } from "./ai-pricing.service";
import { UsageType, Channel, CreditTransactionType } from "@prisma/client";

export class UsageLoggerService {
  static async logUsage({
    organizationId,
    childAIId,
    type,
    model,
    inputTokens,
    outputTokens,
    channel,
    conversationId,
    metadata
  }: {
    organizationId: string;
    childAIId?: string;
    type: UsageType;
    model: string;
    inputTokens: number;
    outputTokens: number;
    channel?: Channel;
    conversationId?: string;
    metadata?: any;
  }) {
    const { cost, revenue, profit } = await AiPricingService.calculateFinancials(model, inputTokens, outputTokens);
    const tokensUsed = inputTokens + outputTokens;

    // Run transaction: log usage and deduct credits
    await db.$transaction(async (tx) => {
      const log = await tx.usageLog.create({
        data: {
          organizationId,
          childAIId,
          type,
          model,
          tokensUsed,
          inputTokens,
          outputTokens,
          cost,
          revenue,
          profit,
          channel,
          conversationId,
          metadata
        }
      });

      // Deduct credits based on revenue (1 credit = 1 BRL/currency unit of revenue)
      const creditCost = revenue;
      
      await tx.organization.update({
        where: { id: organizationId },
        data: {
          aiCreditsBalance: {
            decrement: creditCost
          }
        }
      });

      await tx.aiCreditTransaction.create({
        data: {
          organizationId,
          amount: -creditCost,
          type: CreditTransactionType.CONSUMPTION,
          referenceId: log.id,
          description: `Consumo de ${tokensUsed} tokens no modelo ${model}`
        }
      });
    });
  }
}
