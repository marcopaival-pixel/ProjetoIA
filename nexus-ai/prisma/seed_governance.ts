import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Knowledge Governance (Athenas University)...');

  // 1. Criar Categorias de Conhecimento
  const catVendas = await prisma.knowledgeCategory.upsert({
    where: { name: 'VENDAS' },
    update: {},
    create: { name: 'VENDAS', description: 'Técnicas e Objeções de Vendas' },
  });

  const catMarketing = await prisma.knowledgeCategory.upsert({
    where: { name: 'MARKETING' },
    update: {},
    create: { name: 'MARKETING', description: 'Estratégias de Atração' },
  });

  // 2. Criar Pacote de Conhecimento e Versões
  const packageMaster = await prisma.knowledgePackage.upsert({
    where: { name: 'Academia Master' },
    update: {},
    create: {
      name: 'Academia Master',
      description: 'Pacote oficial de governança para academias de alto padrão.',
    },
  });

  const version1 = await prisma.knowledgeVersion.upsert({
    where: {
      knowledgePackageId_versionTag: {
        knowledgePackageId: packageMaster.id,
        versionTag: 'v1.0.0',
      },
    },
    update: {},
    create: {
      knowledgePackageId: packageMaster.id,
      versionTag: 'v1.0.0',
      isPublished: true,
      releaseNotes: 'Lançamento inicial do pacote Academia Master.',
    },
  });

  const version2 = await prisma.knowledgeVersion.upsert({
    where: {
      knowledgePackageId_versionTag: {
        knowledgePackageId: packageMaster.id,
        versionTag: 'v2.0.0',
      },
    },
    update: {},
    create: {
      knowledgePackageId: packageMaster.id,
      versionTag: 'v2.0.0',
      isPublished: true,
      releaseNotes: 'Atualização massiva com retenção de alunos e novos scripts.',
    },
  });

  // 3. Inserir Memória Global (Conhecimento consolidado)
  await prisma.globalMemory.create({
    data: {
      knowledgeVersionId: version1.id,
      categoryId: catVendas.id,
      content: 'Script de contorno de objeção "Acho muito caro": Focar no valor da saúde a longo prazo e ROI pessoal.',
      status: 'ACTIVE',
    },
  });

  await prisma.globalMemory.create({
    data: {
      knowledgeVersionId: version2.id,
      categoryId: catMarketing.id,
      content: 'Estratégia de Indicação: Oferecer 1 mês grátis para o aluno que trouxer 2 amigos que fechem plano anual.',
      status: 'ACTIVE',
    },
  });

  // 4. Fluxo de Submissão (Mock)
  const source = await prisma.knowledgeSource.create({
    data: {
      description: 'Aprendizado orgânico gerado via conversa com lead difícil.',
    },
  });

  const approvalReq = await prisma.approvalRequest.create({
    data: {
      knowledgeSourceId: source.id,
      originalContent: 'O aluno Reinaldo (reinaldo@email.com) disse que só fecha se tiver avaliação física mensal inclusa. Isso virou regra de vendas pra nós.',
      sanitizedContent: 'O aluno [NOME_REMOVIDO] ([EMAIL_REMOVIDO]) indicou que a conversão aumenta se a avaliação física mensal for inclusa. Sugestão de nova regra de vendas.',
      status: 'APPROVED',
      reviewedAt: new Date(),
      reviewedByAdminId: 'admin-123',
    },
  });

  await prisma.specialistReview.create({
    data: {
      approvalRequestId: approvalReq.id,
      specialistRole: 'Especialista em Vendas',
      recommendation: 'APPROVE',
      consistencyScore: 90,
      securityScore: 100,
      impactLevel: 'HIGH',
      comments: 'Excelente gatilho de conversão. Adicionar ao GlobalMemory na próxima versão minor.',
    },
  });

  console.log('Seed completo com sucesso.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
