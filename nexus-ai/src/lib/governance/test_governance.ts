import 'dotenv/config';
import { GovernancePipeline } from './GovernancePipeline';
import { KnowledgeSubmission } from './types';

async function runTest() {
  const pipeline = new GovernancePipeline();

  // 1. Simular uma submissão de uma IA Filha
  const mockSubmission: KnowledgeSubmission = {
    id: `sub-${Date.now()}`,
    sourceDaughterId: 'tenant-456',
    originalContent: `
      O cliente Sr. João Silva reclamou do processo financeiro.
      Sugerimos a seguinte técnica de vendas: 
      "Oferecer desconto de 10% no plano anual usando a tese de retenção Y."
      Email: joao.silva@email.com. CPF: 123.456.789-00.
    `,
    category: 'SALES_TECHNIQUE',
    targetPackage: 'ACADEMY_MASTER',
    status: 'PENDING',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  console.log("=== INICIANDO PIPELINE DE GOVERNANÇA ===\n");
  
  // 2. Processar a submissão (Sanitização + Conselho)
  const result = await pipeline.processNewSubmission(mockSubmission);
  
  console.log("\n--- Conteúdo Original ---");
  console.log(mockSubmission.originalContent.trim());
  
  console.log("\n--- Conteúdo Sanitizado ---");
  console.log(result.submission.sanitizedContent?.trim());
  
  console.log("\n--- Parecer do Conselho ---");
  console.log(JSON.stringify(result.report, null, 2));

  // 3. Simular Aprovação Humana se o conselho aprovou
  if (result.report.finalRecommendation === 'APPROVE') {
    console.log("\n--- Etapa Administrativa ---");
    const newVersion = pipeline.approveSubmission(
      result.submission, 
      'admin-nexus-01', 
      'Adicionada nova técnica de vendas baseada em retenção (anonimizada).'
    );
    
    console.log("\n--- Versão Publicada ---");
    console.log(JSON.stringify(newVersion, null, 2));
  } else {
    console.log("\n--- Etapa Administrativa ---");
    console.log("A submissão requer revisão antes de ser aprovada e distribuída.");
  }
}

runTest().catch(console.error);
