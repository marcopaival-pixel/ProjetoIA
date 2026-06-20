"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function approveAgent(agentId: string) {
  try {
    const updated = await prisma.childAI.update({
      where: { id: agentId },
      data: {
        status: "ACTIVE",
        isActive: true,
      }
    });

    await prisma.corporateMemory.create({
      data: {
        organizationId: updated.organizationId,
        decisionType: "AGENTE_ATIVADO",
        description: `A IA Especialista ${updated.name} foi formalmente aprovada pelo gestor humano e ativada no ecossistema.`
      }
    });

    revalidatePath("/innovation-lab");
    return { success: true };
  } catch (error: any) {
    console.error("[GENESIS_ACTION] Error approving:", error);
    return { success: false, error: error.message };
  }
}

export async function editAndApproveAgent(agentId: string, allowedTools: string[], newName?: string) {
  try {
    const existing = await prisma.childAI.findUnique({ where: { id: agentId } });
    if (!existing) throw new Error("Agent not found");

    const currentConfig = existing.config ? JSON.parse(existing.config as string) : {};
    const updatedConfig = { ...currentConfig, assignedTools: allowedTools };

    const updated = await prisma.childAI.update({
      where: { id: agentId },
      data: {
        status: "ACTIVE",
        isActive: true,
        name: newName || existing.name,
        config: JSON.stringify(updatedConfig)
      }
    });

    await prisma.corporateMemory.create({
      data: {
        organizationId: updated.organizationId,
        decisionType: "AGENTE_ATIVADO_COM_EDICAO",
        description: `A IA Especialista ${updated.name} foi aprovada com ferramentas editadas (${allowedTools.length} ativas).`
      }
    });

    revalidatePath("/innovation-lab");
    return { success: true };
  } catch (error: any) {
    console.error("[GENESIS_ACTION] Error edit/approving:", error);
    return { success: false, error: error.message };
  }
}

export async function rejectAgent(agentId: string) {
  try {
    const existing = await prisma.childAI.findUnique({ where: { id: agentId } });
    if (existing) {
      await prisma.corporateMemory.create({
        data: {
          organizationId: existing.organizationId,
          decisionType: "AGENTE_REJEITADO",
          description: `A proposta da IA Especialista ${existing.name} foi rejeitada pelo gestor humano.`,
          lessonsLearned: "A IA Mãe não deve sugerir este modelo novamente no curto prazo."
        }
      });
      await prisma.childAI.delete({ where: { id: agentId } });
    }

    revalidatePath("/innovation-lab");
    return { success: true };
  } catch (error: any) {
    console.error("[GENESIS_ACTION] Error rejecting:", error);
    return { success: false, error: error.message };
  }
}
