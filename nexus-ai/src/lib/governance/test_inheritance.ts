import { PrismaClient } from '@prisma/client';
import { KnowledgeSyncService } from './KnowledgeSyncService';

const prisma = new PrismaClient();

async function main() {
  console.log("=== TESTANDO HERANÇA E SINCRONIZAÇÃO DE CONHECIMENTO ===\n");

  // 1. Criar IA Filha mock para receber o conhecimento
  const org = await prisma.organization.upsert({
    where: { slug: 'test-org-inheritance' },
    update: {},
    create: {
      name: 'Org Teste Herança',
      slug: 'test-org-inheritance',
      domain: 'heranca.test.com'
    }
  });

  const childAI = await prisma.childAI.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'academia-alpha-test' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'Academia Alpha Teste',
      slug: 'academia-alpha-test',
      systemPrompt: 'Você é um bot de academia.',
    }
  });

  console.log(`[setup] IA Filha garantida: ${childAI.name} (ID: ${childAI.id})`);

  // 2. Buscar versão 2.0 do pacote "Academia Master" (criada pelo seed da Fase 1)
  const masterPackage = await prisma.knowledgePackage.findUnique({
    where: { name: 'Academia Master' }
  });

  if (!masterPackage) throw new Error("Pacote 'Academia Master' não encontrado. Rodou o seed da Fase 1?");

  const version2 = await prisma.knowledgeVersion.findUnique({
    where: { knowledgePackageId_versionTag: { knowledgePackageId: masterPackage.id, versionTag: 'v2.0.0' } }
  });

  if (!version2) throw new Error("Versão v2.0.0 não encontrada.");

  console.log(`[setup] Versão Master a sincronizar: ${masterPackage.name} v2.0.0 (ID: ${version2.id})\n`);

  // 3. Acionar o serviço de sincronização
  const syncService = new KnowledgeSyncService();
  console.log("Iniciando injeção de conhecimento...");
  const success = await syncService.syncPackageToChildAI(childAI.id, version2.id);

  console.log(`\nResultado da sincronização: ${success ? 'SUCESSO' : 'FALHOU'}`);

  if (success) {
    // 4. Validar o resultado da injeção
    const kb = await prisma.knowledgeBase.findUnique({
      where: { childAIId: childAI.id },
      include: {
        documents: {
          include: { chunks: true }
        }
      }
    });

    console.log(`\n--- DADOS INJETADOS NO TENANT DA IA FILHA ---`);
    console.log(`KnowledgeBase criada: ${kb?.name}`);
    console.log(`Documentos pai gerados: ${kb?.documents.length}`);
    for (const doc of kb?.documents || []) {
      console.log(` -> Documento: ${doc.name} (Chunks: ${doc.chunks.length})`);
      for (const chunk of doc.chunks) {
        console.log(`    - Chunk ${chunk.chunkIndex}: "${chunk.content.substring(0, 50)}..."`);
      }
    }

    const sessions = await prisma.trainingSession.findMany({
      where: { childAIId: childAI.id },
      orderBy: { startedAt: 'desc' },
      take: 1
    });

    console.log(`\n--- LOGS DA SESSÃO DE TREINAMENTO ---`);
    console.log(sessions[0]?.logs);
  }

  await prisma.$disconnect();
}

main().catch(console.error);
