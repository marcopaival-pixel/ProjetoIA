import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import { runKnowledgeCenterPipeline } from "@/lib/knowledge/validation-pipeline";
import { logGlobalKnowledgeAudit, type AuditActor } from "./audit";
import { DEFAULT_GLOBAL_PACKAGES } from "./defaults";
import type {
  GlobalMemoryStatus,
  KnowledgeVersionStatus,
  PackageAccessLevel,
  Prisma,
} from "@prisma/client";

export class GlobalKnowledgeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GlobalKnowledgeError";
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function assertDraftVersion(versionId: string) {
  const version = await getNexusCoreDb().knowledgeVersion.findUnique({ where: { id: versionId } });
  if (!version) throw new GlobalKnowledgeError("Versão não encontrada.");
  if (version.status !== "DRAFT") {
    throw new GlobalKnowledgeError("Somente versões em rascunho podem ser editadas.");
  }
  return version;
}

export async function listGlobalKnowledgeTree() {
  return getNexusCoreDb().knowledgePackage.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: {
      categories: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
      versions: {
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { globalMemories: true, backups: true } },
        },
      },
    },
  });
}

export async function seedDefaultGlobalPackages(actor: AuditActor) {
  const created: string[] = [];

  for (const seed of DEFAULT_GLOBAL_PACKAGES) {
    const existing = await getNexusCoreDb().knowledgePackage.findUnique({ where: { name: seed.name } });
    if (existing) continue;

    const pkg = await getNexusCoreDb().knowledgePackage.create({
      data: {
        name: seed.name,
        segment: seed.segment,
        description: seed.description,
        accessLevel: seed.accessLevel,
        categories: {
          create: seed.categories.map((cat, index) => ({
            name: cat.name,
            slug: cat.slug,
            sortOrder: index,
          })),
        },
        versions: {
          create: {
            versionTag: "v1.0.0",
            releaseNotes: "Versão inicial estrutural.",
            status: "DRAFT",
          },
        },
      },
    });

    created.push(pkg.name);
    await logGlobalKnowledgeAudit({
      action: "SEED_PACKAGE",
      summary: `Pacote global "${pkg.name}" criado.`,
      actor,
      packageId: pkg.id,
      after: { name: pkg.name, segment: seed.segment },
    });
  }

  return { created, total: created.length };
}

export async function createPackage(
  input: {
    name: string;
    segment?: string;
    description?: string;
    accessLevel?: PackageAccessLevel;
    categories?: { name: string; slug?: string }[];
  },
  actor: AuditActor
) {
  const pkg = await getNexusCoreDb().knowledgePackage.create({
    data: {
      name: input.name.trim(),
      segment: input.segment?.trim(),
      description: input.description,
      accessLevel: input.accessLevel ?? "INTERNAL",
      categories: {
        create: (input.categories ?? []).map((cat, index) => ({
          name: cat.name.trim(),
          slug: cat.slug?.trim() || slugify(cat.name),
          sortOrder: index,
        })),
      },
      versions: {
        create: {
          versionTag: "v1.0.0",
          releaseNotes: "Versão inicial.",
          status: "DRAFT",
        },
      },
    },
    include: { categories: true, versions: true },
  });

  await logGlobalKnowledgeAudit({
    action: "CREATE_PACKAGE",
    summary: `Pacote "${pkg.name}" criado.`,
    actor,
    packageId: pkg.id,
    after: { id: pkg.id, name: pkg.name },
  });

  return pkg;
}

export async function createVersion(
  packageId: string,
  input: { versionTag: string; releaseNotes?: string; cloneFromVersionId?: string },
  actor: AuditActor
) {
  const pkg = await getNexusCoreDb().knowledgePackage.findUnique({ where: { id: packageId } });
  if (!pkg) throw new GlobalKnowledgeError("Pacote não encontrado.");

  let cloneCreates: Prisma.GlobalMemoryCreateWithoutVersionInput[] = [];
  if (input.cloneFromVersionId) {
    const source = await getNexusCoreDb().knowledgeVersion.findFirst({
      where: { id: input.cloneFromVersionId, knowledgePackageId: packageId },
      include: { globalMemories: true },
    });
    if (!source) throw new GlobalKnowledgeError("Versão origem não encontrada.");
    cloneCreates = source.globalMemories.map((m) => ({
      categoryId: m.categoryId,
      title: m.title,
      content: m.content,
      status: "PENDING" as GlobalMemoryStatus,
      sortOrder: m.sortOrder,
      metadata: m.metadata ?? undefined,
    }));
  }

  const version = await getNexusCoreDb().knowledgeVersion.create({
    data: {
      knowledgePackageId: packageId,
      versionTag: input.versionTag.trim(),
      releaseNotes: input.releaseNotes,
      status: "DRAFT",
      globalMemories: cloneCreates.length ? { create: cloneCreates } : undefined,
    },
    include: { _count: { select: { globalMemories: true } } },
  });

  await logGlobalKnowledgeAudit({
    action: "CREATE_VERSION",
    summary: `Versão ${version.versionTag} criada no pacote "${pkg.name}".`,
    actor,
    packageId,
    knowledgeVersionId: version.id,
    after: { versionTag: version.versionTag },
  });

  return version;
}

export async function upsertCategory(
  packageId: string,
  input: { name: string; slug?: string; parentId?: string | null; description?: string },
  actor: AuditActor
) {
  const slug = input.slug?.trim() || slugify(input.name);
  const category = await getNexusCoreDb().knowledgeCategory.upsert({
    where: { packageId_slug: { packageId, slug } },
    create: {
      packageId,
      name: input.name.trim(),
      slug,
      parentId: input.parentId ?? null,
      description: input.description,
    },
    update: {
      name: input.name.trim(),
      parentId: input.parentId ?? null,
      description: input.description,
    },
  });

  await logGlobalKnowledgeAudit({
    action: "UPSERT_CATEGORY",
    summary: `Categoria "${category.name}" atualizada.`,
    actor,
    packageId,
    after: { id: category.id, slug: category.slug },
  });

  return category;
}

export async function createGlobalMemory(
  versionId: string,
  input: {
    title: string;
    content: string;
    categoryId?: string | null;
    sortOrder?: number;
  },
  actor: AuditActor
) {
  const version = await assertDraftVersion(versionId);

  const memory = await getNexusCoreDb().globalMemory.create({
    data: {
      knowledgeVersionId: versionId,
      title: input.title.trim(),
      content: input.content.trim(),
      categoryId: input.categoryId ?? null,
      sortOrder: input.sortOrder ?? 0,
      status: "PENDING",
    },
    include: { category: true },
  });

  await logGlobalKnowledgeAudit({
    action: "CREATE_MEMORY",
    summary: `Memória "${memory.title}" criada.`,
    actor,
    packageId: version.knowledgePackageId,
    knowledgeVersionId: versionId,
    globalMemoryId: memory.id,
    after: { title: memory.title, categoryId: memory.categoryId },
  });

  return memory;
}

export async function updateGlobalMemory(
  memoryId: string,
  input: Partial<{ title: string; content: string; categoryId: string | null; sortOrder: number; status: GlobalMemoryStatus }>,
  actor: AuditActor
) {
  const existing = await getNexusCoreDb().globalMemory.findUnique({
    where: { id: memoryId },
    include: { version: true },
  });
  if (!existing) throw new GlobalKnowledgeError("Memória não encontrada.");
  await assertDraftVersion(existing.knowledgeVersionId);

  const updated = await getNexusCoreDb().globalMemory.update({
    where: { id: memoryId },
    data: {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.content !== undefined ? { content: input.content.trim() } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: { category: true },
  });

  await logGlobalKnowledgeAudit({
    action: "UPDATE_MEMORY",
    summary: `Memória "${updated.title}" atualizada.`,
    actor,
    packageId: existing.version.knowledgePackageId,
    knowledgeVersionId: existing.knowledgeVersionId,
    globalMemoryId: memoryId,
    before: { title: existing.title, content: existing.content.slice(0, 200) },
    after: { title: updated.title, content: updated.content.slice(0, 200) },
  });

  return updated;
}

export async function deleteGlobalMemory(memoryId: string, actor: AuditActor) {
  const existing = await getNexusCoreDb().globalMemory.findUnique({
    where: { id: memoryId },
    include: { version: true },
  });
  if (!existing) throw new GlobalKnowledgeError("Memória não encontrada.");
  await assertDraftVersion(existing.knowledgeVersionId);

  await getNexusCoreDb().globalMemory.delete({ where: { id: memoryId } });

  await logGlobalKnowledgeAudit({
    action: "DELETE_MEMORY",
    summary: `Memória "${existing.title ?? existing.id}" removida.`,
    actor,
    packageId: existing.version.knowledgePackageId,
    knowledgeVersionId: existing.knowledgeVersionId,
    globalMemoryId: memoryId,
    before: { title: existing.title },
  });
}

export async function submitVersionForReview(versionId: string, actor: AuditActor) {
  const version = await getNexusCoreDb().knowledgeVersion.findUnique({
    where: { id: versionId },
    include: {
      package: true,
      globalMemories: { include: { category: true } },
    },
  });
  if (!version) throw new GlobalKnowledgeError("Versão não encontrada.");
  if (version.status !== "DRAFT") {
    throw new GlobalKnowledgeError("Somente rascunhos podem ser enviados para revisão.");
  }
  if (version.globalMemories.length === 0) {
    throw new GlobalKnowledgeError("Adicione memórias globais antes de submeter.");
  }

  const combined = version.globalMemories
    .map((m) => `[${m.category?.name ?? "Geral"}] ${m.title ?? "Memória"}\n${m.content}`)
    .join("\n\n---\n\n");

  const validation = await runKnowledgeCenterPipeline(
    combined,
    `${version.package.name} ${version.versionTag}`,
    version.package.segment ?? undefined
  );

  const updated = await getNexusCoreDb().knowledgeVersion.update({
    where: { id: versionId },
    data: {
      status: validation.recommendation === "REJECT" ? "DRAFT" : "PENDING_REVIEW",
      motherVerdict: validation as unknown as Prisma.InputJsonValue,
    },
  });

  await logGlobalKnowledgeAudit({
    action: "SUBMIT_REVIEW",
    summary: `Versão ${version.versionTag} submetida — parecer: ${validation.recommendation}.`,
    actor,
    packageId: version.knowledgePackageId,
    knowledgeVersionId: versionId,
    after: validation,
  });

  return { version: updated, validation };
}

export async function approveVersion(versionId: string, actor: AuditActor) {
  const version = await getNexusCoreDb().knowledgeVersion.findUnique({ where: { id: versionId } });
  if (!version) throw new GlobalKnowledgeError("Versão não encontrada.");
  if (version.status !== "PENDING_REVIEW") {
    throw new GlobalKnowledgeError("Versão não está pendente de aprovação.");
  }

  const updated = await getNexusCoreDb().knowledgeVersion.update({
    where: { id: versionId },
    data: {
      status: "APPROVED",
      approvedAt: new Date(),
      approvedById: actor.userId,
    },
  });

  await getNexusCoreDb().globalMemory.updateMany({
    where: { knowledgeVersionId: versionId, status: "PENDING" },
    data: { status: "ACTIVE" },
  });

  await logGlobalKnowledgeAudit({
    action: "APPROVE_VERSION",
    summary: `Versão ${version.versionTag} aprovada pela IA Mãe / admin.`,
    actor,
    packageId: version.knowledgePackageId,
    knowledgeVersionId: versionId,
  });

  return updated;
}

export async function publishVersion(versionId: string, actor: AuditActor) {
  const version = await getNexusCoreDb().knowledgeVersion.findUnique({ where: { id: versionId } });
  if (!version) throw new GlobalKnowledgeError("Versão não encontrada.");
  if (!["APPROVED", "PUBLISHED"].includes(version.status)) {
    throw new GlobalKnowledgeError("Versão precisa estar aprovada antes de publicar.");
  }

  await getNexusCoreDb().knowledgeVersion.updateMany({
    where: {
      knowledgePackageId: version.knowledgePackageId,
      isPublished: true,
      id: { not: versionId },
    },
    data: { isPublished: false, status: "ARCHIVED" },
  });

  const updated = await getNexusCoreDb().knowledgeVersion.update({
    where: { id: versionId },
    data: {
      isPublished: true,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  await logGlobalKnowledgeAudit({
    action: "PUBLISH_VERSION",
    summary: `Versão ${version.versionTag} publicada.`,
    actor,
    packageId: version.knowledgePackageId,
    knowledgeVersionId: versionId,
  });

  return updated;
}

export async function createVersionBackup(versionId: string, label: string, actor: AuditActor) {
  const version = await getNexusCoreDb().knowledgeVersion.findUnique({
    where: { id: versionId },
    include: {
      package: { include: { categories: true } },
      globalMemories: { include: { category: true } },
    },
  });
  if (!version) throw new GlobalKnowledgeError("Versão não encontrada.");

  const snapshot = {
    version: {
      id: version.id,
      versionTag: version.versionTag,
      status: version.status,
      releaseNotes: version.releaseNotes,
      motherVerdict: version.motherVerdict,
    },
    package: {
      id: version.package.id,
      name: version.package.name,
      segment: version.package.segment,
    },
    categories: version.package.categories,
    memories: version.globalMemories,
    exportedAt: new Date().toISOString(),
  };

  const backup = await getNexusCoreDb().globalKnowledgeBackup.create({
    data: {
      knowledgeVersionId: versionId,
      label: label.trim() || `Backup ${version.versionTag}`,
      snapshot: snapshot as unknown as Prisma.InputJsonValue,
      createdById: actor.userId,
    },
  });

  await logGlobalKnowledgeAudit({
    action: "BACKUP",
    summary: `Backup "${backup.label}" criado.`,
    actor,
    packageId: version.knowledgePackageId,
    knowledgeVersionId: versionId,
    after: { backupId: backup.id, label: backup.label },
  });

  return backup;
}

export async function getVersionDetail(versionId: string) {
  return getNexusCoreDb().knowledgeVersion.findUnique({
    where: { id: versionId },
    include: {
      package: { include: { categories: { orderBy: { sortOrder: "asc" } } } },
      globalMemories: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { category: true },
      },
      backups: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
}
