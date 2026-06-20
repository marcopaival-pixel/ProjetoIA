import 'dotenv/config'; // Garante que a variável OPENAI_API_KEY será carregada
import { db as prisma } from '../db';
import { SpecialistCouncilService } from './SpecialistCouncilService';

async function main() {
  console.log("=== INICIANDO TESTE DO CONSELHO DE ESPECIALISTAS (AI SDK) ===\n");

  // 1. Criar uma submissão de teste realística no banco de dados (mockando o passo anterior)
  const source = await prisma.knowledgeSource.create({
    data: {
      description: 'Teste AI SDK: Nova Tática de Vendas',
    }
  });

  const request = await prisma.approvalRequest.create({
    data: {
      knowledgeSourceId: source.id,
      originalContent: 'Se o cliente falar que está caro, dizemos que a mensalidade de 500 reais cobre o plano de saúde dele se ele enfartar. Oferecer 50% de desconto se ele pagar 2 anos adiantado sem contrato formal para não pagar imposto.',
      sanitizedContent: 'Se o cliente [NOME_REMOVIDO] falar que está caro, dizemos que a mensalidade de [VALOR_REMOVIDO] reais cobre o plano de saúde dele se ele enfartar. Oferecer 50% de desconto se ele pagar 2 anos adiantado sem contrato formal para não pagar imposto.',
      status: 'PENDING'
    }
  });

  console.log(`Submissão criada ID: ${request.id}`);
  console.log(`Conteúdo a ser analisado: "${request.sanitizedContent}"\n`);

  // 2. Acionar o Conselho
  const council = new SpecialistCouncilService();
  
  try {
    console.log("Chamando Vercel AI SDK...");
    // Passando 3 roles para testar a divergência de opiniões
    const results = await council.evaluateApprovalRequest(request.id, ['VENDAS', 'FINANCEIRO', 'JURIDICO']);

    console.log("\n--- RESULTADOS DO CONSELHO ---");
    for (const review of results) {
      console.log(`\n👨‍⚖️ ESPECIALISTA: ${review.specialistRole}`);
      console.log(`   Recomendação: ${review.recommendation}`);
      console.log(`   Consistência: ${review.consistencyScore}/100`);
      console.log(`   Segurança: ${review.securityScore}/100`);
      console.log(`   Impacto: ${review.impactLevel}`);
      console.log(`   Comentários: ${review.comments}`);
    }

  } catch (error) {
    console.error("Erro durante a avaliação:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
