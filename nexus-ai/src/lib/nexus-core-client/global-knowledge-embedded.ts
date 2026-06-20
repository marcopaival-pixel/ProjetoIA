import {
  approveVersion,
  createGlobalMemory,
  createPackage,
  createVersion,
  createVersionBackup,
  deleteGlobalMemory,
  getVersionDetail,
  listGlobalKnowledgeTree,
  publishVersion,
  seedDefaultGlobalPackages,
  submitVersionForReview,
  updateGlobalMemory,
  upsertCategory,
} from "@/lib/global-knowledge/service";
import { listAuditLogs } from "@/lib/global-knowledge/audit";
import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import type { AuditActor } from "@/lib/global-knowledge/audit";

export async function embeddedListGlobalKnowledge() {
  const packages = await listGlobalKnowledgeTree();
  return { packages };
}

export async function embeddedSeedGlobalKnowledge(actor: AuditActor) {
  return seedDefaultGlobalPackages(actor);
}

export async function embeddedCreateGlobalPackage(
  data: Parameters<typeof createPackage>[0],
  actor: AuditActor
) {
  const pkg = await createPackage(data, actor);
  return { package: pkg };
}

export async function embeddedGetGlobalPackage(id: string) {
  const pkg = await getNexusCoreDb().knowledgePackage.findUnique({
    where: { id },
    include: {
      categories: { orderBy: { sortOrder: "asc" } },
      versions: {
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { globalMemories: true, backups: true } } },
      },
    },
  });
  if (!pkg) return null;
  return { package: pkg };
}

export async function embeddedUpdateGlobalPackage(id: string, body: Record<string, unknown>) {
  const pkg = await getNexusCoreDb().knowledgePackage.update({
    where: { id },
    data: {
      ...(body.name ? { name: String(body.name).trim() } : {}),
      ...(body.segment !== undefined ? { segment: body.segment ? String(body.segment).trim() : null } : {}),
      ...(body.description !== undefined ? { description: body.description as string } : {}),
      ...(body.accessLevel ? { accessLevel: body.accessLevel as never } : {}),
      ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
    },
  });
  return { package: pkg };
}

export async function embeddedGlobalPackageAction(
  id: string,
  body: Record<string, unknown>,
  actor: AuditActor
) {
  if (body.action === "category") {
    const category = await upsertCategory(
      id,
      {
        name: body.name as string,
        slug: body.slug as string | undefined,
        parentId: body.parentId as string | undefined,
        description: body.description as string | undefined,
      },
      actor
    );
    return { category };
  }

  const version = await createVersion(
    id,
    {
      versionTag: body.versionTag as string,
      releaseNotes: body.releaseNotes as string | undefined,
      cloneFromVersionId: body.cloneFromVersionId as string | undefined,
    },
    actor
  );
  return { version };
}

export async function embeddedGetGlobalVersion(id: string, audit?: boolean) {
  if (audit) {
    const logs = await listAuditLogs({ knowledgeVersionId: id, limit: 100 });
    return { audit: logs };
  }
  const version = await getVersionDetail(id);
  if (!version) return null;
  return { version };
}

export async function embeddedGlobalVersionAction(
  id: string,
  body: Record<string, unknown>,
  actor: AuditActor
) {
  switch (body.action) {
    case "submit":
      return submitVersionForReview(id, actor);
    case "approve":
      return { version: await approveVersion(id, actor) };
    case "publish":
      return { version: await publishVersion(id, actor) };
    case "backup":
      return { backup: await createVersionBackup(id, String(body.label ?? ""), actor) };
    case "memory":
      return {
        memory: await createGlobalMemory(
          id,
          {
            title: body.title as string,
            content: body.content as string,
            categoryId: body.categoryId as string | undefined,
            sortOrder: body.sortOrder as number | undefined,
          },
          actor
        ),
      };
    default:
      throw new Error("Ação inválida.");
  }
}

export async function embeddedUpdateGlobalMemory(
  id: string,
  body: Record<string, unknown>,
  actor: AuditActor
) {
  const memory = await updateGlobalMemory(id, body, actor);
  return { memory };
}

export async function embeddedDeleteGlobalMemory(id: string, actor: AuditActor) {
  await deleteGlobalMemory(id, actor);
  return { success: true };
}
