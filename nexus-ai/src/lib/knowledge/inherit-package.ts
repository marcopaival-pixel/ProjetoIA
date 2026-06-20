import { db } from "@/lib/db";
import { KnowledgeSyncService } from "@/lib/governance/KnowledgeSyncService";
import { getKnowledgePackageNameForTemplate } from "./package-map";
import { getKnowledgePackageIdForTemplate } from "@/lib/specializations/template-bridge.server";

export async function inheritKnowledgePackageForChildAI(
  childAIId: string,
  templateId: string
): Promise<{ synced: boolean; versionId?: string; error?: string }> {
  const packageIdOverride = await getKnowledgePackageIdForTemplate(templateId);

  let knowledgePackage = packageIdOverride
    ? await db.knowledgePackage.findUnique({
        where: { id: packageIdOverride },
        include: {
          versions: {
            where: { isPublished: true, status: "PUBLISHED" },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      })
    : null;

  if (!knowledgePackage) {
    const packageName = getKnowledgePackageNameForTemplate(templateId);
    if (!packageName) {
      return { synced: false, error: "Template sem pacote de conhecimento global." };
    }

    knowledgePackage = await db.knowledgePackage.findUnique({
      where: { name: packageName },
      include: {
        versions: {
          where: { isPublished: true, status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
  }

  if (!knowledgePackage || knowledgePackage.versions.length === 0) {
    return { synced: false, error: "Pacote de conhecimento global não publicado." };
  }

  if (knowledgePackage.accessLevel === "RESTRICTED") {
    return { synced: false, error: `Pacote "${knowledgePackage.name}" é restrito.` };
  }

  const version = knowledgePackage.versions[0];
  const syncService = new KnowledgeSyncService();
  const success = await syncService.syncPackageToChildAI(childAIId, version.id);

  return success
    ? { synced: true, versionId: version.id }
    : { synced: false, error: "Falha ao sincronizar pacote de conhecimento." };
}
