import { db } from "@/lib/db";
import { SpecializedAgent } from "@prisma/client";

export class NexusOrchestrator {
  private static readonly INTERNAL_API_SECRET = process.env.NEXUS_INTERNAL_SECRET || "nexus-internal-secret-dev";

  /**
   * Retrieves the global Nexus singleton.
   * If it doesn't exist, it creates one.
   */
  static async getGlobalNexus() {
    let nexus = await db.motherAI.findFirst();
    if (!nexus) {
      nexus = await db.motherAI.create({
        data: {
          name: "Nexus Core",
          description: "A Inteligência Mãe Global",
          systemPrompt: "Você é a Nexus, a inteligência central da plataforma.",
        },
      });
    }
    return nexus;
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
    const nexus = await this.getGlobalNexus();
    return db.specializedAgent.findMany({
      where: { motherAIId: nexus.id, isActive: true },
    });
  }
}
