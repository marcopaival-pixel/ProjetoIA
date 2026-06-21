import { db } from "@/lib/db";
import { SpecializedAgent } from "@prisma/client";

export class NexusOrchestrator {
  private static readonly INTERNAL_API_SECRET = process.env.NEXUS_INTERNAL_SECRET || "nexus-internal-secret-dev";

  /**
   * Retrieves the global Nexus singleton.
   * If it doesn't exist, it creates one.
   */
  static async getGlobalNexus() {
    const { nexusCoreClient } = await import("@/lib/nexus-core-client");
    return nexusCoreClient.getMotherAI();
  }

  /**
   * Invokes an internal API request to the Nexus from a Child AI context.
   */
  static async delegateToNexus(childAIId: string, taskDescription: string, category?: string) {
    const { NexusAIRouter } = await import('@/lib/ai/router');
    const { ProviderManager } = await import('@/lib/ai/providerManager');

    // O Roteador Inteligente decide o modelo apropriado.
    const recommendedModel = await NexusAIRouter.routeRequest(taskDescription, category);

    if (recommendedModel === "local") {
      console.log("[Orchestrator] Dispatching to Local Model (Priority 1)");
      return ProviderManager.generate({
        provider: "local",
        prompt: taskDescription
      });
    } else {
      console.log("[Orchestrator] Dispatching to Premium Model (Priority 2)");
      return ProviderManager.generate({
        provider: "premium",
        prompt: taskDescription
      });
    }
  }

  /**
   * Fetches the available specialized agents attached to Nexus.
   */
  static async getSpecializedAgents(): Promise<SpecializedAgent[]> {
    const { getNexusCoreDb } = await import("@/lib/db/nexus-core-db");
    const nexus = await this.getGlobalNexus();
    if (!nexus || !("id" in nexus)) return [];
    return getNexusCoreDb().specializedAgent.findMany({
      where: { motherAIId: (nexus as any).id, isActive: true },
    });
  }
}
