'use server';

import { PrismaClient } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { KnowledgeSyncService } from '@/lib/governance/KnowledgeSyncService';

import { db as prisma } from "@/lib/db";

export async function approveSubmissionAction(requestId: string, adminId: string = 'admin-nexus-01') {
  try {
    // 1. Pega a requisição
    const request = await prisma.approvalRequest.findUnique({
      where: { id: requestId },
      include: { source: true }
    });

    if (!request || request.status !== 'IN_ANALYSIS') {
      throw new Error('Requisição inválida ou já processada.');
    }

    // 2. Aprova no banco
    await prisma.approvalRequest.update({
      where: { id: requestId },
      data: {
        status: 'APPROVED',
        reviewedAt: new Date(),
        reviewedByAdminId: adminId
      }
    });

    // 3. Vamos considerar que estamos injetando no Academia Master v2 (Apenas como demonstração, idealmente isso viria de um input do Admin)
    const masterPackage = await prisma.knowledgePackage.findUnique({ where: { name: 'Academia Master' } });
    if (!masterPackage) throw new Error("Pacote 'Academia Master' não encontrado");

    let version2 = await prisma.knowledgeVersion.findUnique({
      where: { knowledgePackageId_versionTag: { knowledgePackageId: masterPackage.id, versionTag: 'v2.0.0' } }
    });

    if (!version2) {
      // Cria a versão se não existe
      version2 = await prisma.knowledgeVersion.create({
        data: {
          knowledgePackageId: masterPackage.id,
          versionTag: 'v2.0.0',
          isPublished: true,
          releaseNotes: 'Atualização gerada via Admin Dashboard.'
        }
      });
    }

    // 4. Injeta na Memória Global
    const catGeral = await prisma.knowledgeCategory.upsert({
      where: {
        packageId_slug: { packageId: masterPackage.id, slug: "geral" },
      },
      update: {},
      create: {
        packageId: masterPackage.id,
        name: "GERAL",
        slug: "geral",
        description: "Geral",
      },
    });

    await prisma.globalMemory.create({
      data: {
        knowledgeVersionId: version2.id,
        categoryId: catGeral.id,
        content: request.sanitizedContent || request.originalContent,
        status: 'ACTIVE'
      }
    });

    // 5. Aciona o SyncService Assincronamente (Background Job style)
    // Em Next.js sem um Worker de fila, disparamos a Promise sem await para não travar a UI (Fire and Forget)
    (async () => {
      console.log("[Background] Iniciando sync massivo...");
      const childAIs = await prisma.childAI.findMany();
      const syncService = new KnowledgeSyncService();
      
      for (const child of childAIs) {
        await syncService.syncPackageToChildAI(child.id, version2.id);
      }
    })();

    revalidatePath('/admin/governance');
    revalidatePath(`/admin/governance/${requestId}`);

    return { success: true, message: 'Submissão aprovada. Sincronização em background iniciada.' };

  } catch (error: any) {
    console.error(error);
    return { success: false, message: error.message || 'Erro ao aprovar.' };
  }
}

export async function rejectSubmissionAction(requestId: string, adminId: string = 'admin-nexus-01') {
  try {
    await prisma.approvalRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        reviewedAt: new Date(),
        reviewedByAdminId: adminId
      }
    });

    revalidatePath('/admin/governance');
    revalidatePath(`/admin/governance/${requestId}`);

    return { success: true, message: 'Submissão rejeitada.' };
  } catch (error: any) {
    console.error(error);
    return { success: false, message: 'Erro ao rejeitar.' };
  }
}
