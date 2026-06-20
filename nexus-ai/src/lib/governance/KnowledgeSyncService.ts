import { db as saasDb } from "@/lib/db";
import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import { generateEmbeddingsBatch } from "@/lib/rag/embeddings";
import { buildProtectedDocumentMetadata } from "@/lib/knowledge/protection";
import { KNOWLEDGE_LAYER } from "@/lib/knowledge/layers";

export class KnowledgeSyncService {
  /**
   * Sincroniza uma versão de um pacote de conhecimento global para o VectorDB (KnowledgeBase) de uma IA Filha.
   */
  public async syncPackageToChildAI(childAIId: string, knowledgeVersionId: string): Promise<boolean> {
    const session = await saasDb.trainingSession.create({
      data: {
        childAIId,
        status: "RUNNING",
        logs: "Iniciando sincronização de pacote...",
      },
    });

    try {
      const version = await getNexusCoreDb().knowledgeVersion.findUnique({
        where: { id: knowledgeVersionId },
        include: {
          package: true,
          globalMemories: {
            where: { status: "ACTIVE" },
            include: { category: true },
          },
        },
      });

      if (!version) throw new Error("KnowledgeVersion não encontrada.");
      if (version.globalMemories.length === 0) {
        await this.logSession(session.id, "Nenhuma memória global encontrada nesta versão.");
        throw new Error("Versão vazia.");
      }

      const childAI = await saasDb.childAI.findUnique({
        where: { id: childAIId },
        include: { knowledgeBase: true },
      });

      if (!childAI) throw new Error("IA Filha não encontrada.");

      let kbId = childAI.knowledgeBase?.id;
      if (!kbId) {
        await this.logSession(session.id, "KnowledgeBase não existia. Criando...");
        const newKb = await saasDb.knowledgeBase.create({
          data: {
            organizationId: childAI.organizationId,
            childAIId: childAI.id,
            name: `Base de Conhecimento — ${childAI.name}`,
            category: KNOWLEDGE_LAYER.BASE,
          },
        });
        kbId = newKb.id;
      }

      // Remove documentos herdados anteriores desta versão
      const existingInherited = await saasDb.document.findMany({
        where: {
          knowledgeBaseId: kbId,
          OR: [
            { metadata: { path: ["versionId"], equals: version.id } },
            { metadata: { path: ["isInherited"], equals: true } },
          ],
        },
        select: { id: true },
      });

      if (existingInherited.length > 0) {
        await saasDb.document.deleteMany({
          where: { id: { in: existingInherited.map((d) => d.id) } },
        });
        await this.logSession(session.id, `Removidos ${existingInherited.length} documentos herdados anteriores.`);
      }

      const documentName = `Herança: ${version.package.name} (${version.versionTag})`;
      await this.logSession(session.id, `Criando documento protegido: ${documentName}`);

      const document = await saasDb.document.create({
        data: {
          knowledgeBaseId: kbId,
          name: documentName,
          type: "API",
          status: "PROCESSING",
          metadata: buildProtectedDocumentMetadata({
            versionId: version.id,
            packageName: version.package.name,
            packageId: version.package.id,
          }),
        },
      });

      const contents = version.globalMemories.map((memory) => memory.content);
      await this.logSession(session.id, `Gerando embeddings para ${contents.length} chunks...`);
      // Base protegida Athenas — embeddings via chave da plataforma (conteúdo global compartilhado)
      const embeddings = await generateEmbeddingsBatch(contents);

      await saasDb.documentChunk.createMany({
        data: version.globalMemories.map((memory, index) => ({
          documentId: document.id,
          content: memory.content,
          embedding: embeddings[index] as never,
          chunkIndex: index,
          metadata: {
            globalMemoryId: memory.id,
            category: memory.category?.name || "GERAL",
            knowledgeLayer: KNOWLEDGE_LAYER.BASE,
          },
        })),
      });

      await saasDb.document.update({
        where: { id: document.id },
        data: {
          status: "INDEXED",
          approvedAt: new Date(),
          metadata: buildProtectedDocumentMetadata({
            versionId: version.id,
            packageName: version.package.name,
            packageId: version.package.id,
            chunks: contents.length,
            model: "text-embedding-3-small",
          }),
        },
      });

      await saasDb.childAiPackageVersion.upsert({
        where: {
          childAIId_knowledgeVersionId: {
            childAIId,
            knowledgeVersionId,
          },
        },
        create: {
          childAIId,
          knowledgeVersionId,
        },
        update: {
          assignedAt: new Date(),
        },
      });

      await saasDb.trainingSession.update({
        where: { id: session.id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          logs: session.logs + "\nSincronização concluída com sucesso!",
        },
      });

      return true;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      await saasDb.trainingSession.update({
        where: { id: session.id },
        data: {
          status: "FAILED",
          completedAt: new Date(),
          logs: session.logs + "\nERRO: " + message,
        },
      });
      console.error(error);
      return false;
    }
  }

  private async logSession(sessionId: string, message: string) {
    console.log(`[Sync] ${message}`);
    const session = await saasDb.trainingSession.findUnique({ where: { id: sessionId } });
    if (session) {
      await saasDb.trainingSession.update({
        where: { id: sessionId },
        data: { logs: session.logs + "\n" + message },
      });
    }
  }
}
