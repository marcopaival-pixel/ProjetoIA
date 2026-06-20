import { db } from "@/lib/db";

export class NexusModelRegistry {
  /**
   * Registra uma nova versão de modelo no ecossistema
   */
  static async registerModelVersion(registryName: string, versionTag: string, provider: "local" | "premium") {
    let registry = await db.aiModelRegistry.findUnique({
      where: { name: registryName }
    });

    if (!registry) {
      registry = await db.aiModelRegistry.create({
        data: {
          name: registryName,
          provider: provider,
        }
      });
    }

    const version = await db.aiModelVersion.create({
      data: {
        modelRegistryId: registry.id,
        versionTag,
      }
    });

    console.log(`[ModelRegistry] Registered ${registryName} version ${versionTag}`);
    return version;
  }

  /**
   * Vincula uma IA Filha a uma versão específica de modelo (ex: Teste A/B ou Rollout Gradual)
   */
  static async assignModelToChildAI(childAIId: string, versionId: string) {
    const childAI = await db.childAI.update({
      where: { id: childAIId },
      data: { modelVersionId: versionId }
    });
    
    console.log(`[ModelRegistry] Assigned version ${versionId} to Child AI ${childAI.name}`);
    return childAI;
  }

  /**
   * Obtém a versão do modelo recomendada ou atribuída para uma IA Filha.
   * Usado pelo Orquestrador antes de invocar o provedor.
   */
  static async getModelForChildAI(childAIId: string) {
    const childAI = await db.childAI.findUnique({
      where: { id: childAIId },
      include: {
        modelVersion: {
          include: { registry: true }
        }
      }
    });

    if (childAI?.modelVersion) {
      return {
        provider: childAI.modelVersion.registry.provider,
        modelName: childAI.modelVersion.registry.name,
        version: childAI.modelVersion.versionTag
      };
    }

    // Fallback padrão se não houver vinculação
    return {
      provider: "local",
      modelName: "llama3",
      version: "latest"
    };
  }
}
