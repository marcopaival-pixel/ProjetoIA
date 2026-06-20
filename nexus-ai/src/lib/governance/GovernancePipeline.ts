import { SanitizationService } from './SanitizationService';
import { SpecialistCouncilService } from './SpecialistCouncilService';
import { VersioningService } from './VersioningService';
import { KnowledgeSubmission } from './types';
import { db as prisma } from '../db';

export class GovernancePipeline {
  private sanitization: SanitizationService;
  private council: SpecialistCouncilService;
  private versioning: VersioningService;

  constructor() {
    this.sanitization = new SanitizationService();
    this.council = new SpecialistCouncilService();
    this.versioning = new VersioningService();
  }

  /**
   * Executa o fluxo completo de submissão: Sanitização -> Avaliação do Conselho.
   * Não aprova automaticamente, apenas deixa no estado IN_ANALYSIS com o parecer técnico.
   */
  public async processNewSubmission(submission: KnowledgeSubmission) {
    console.log(`[1] Nova submissão recebida da IA Filha: ${submission.sourceDaughterId}`);
    
    // 1. Sanitização (Remoção de PII)
    const sanitizedSubmission = this.sanitization.processSubmission(submission);
    console.log(`[2] Sanitização concluída. Conteúdo limpo gerado.`);

    // 2. Conselho de Especialistas (Agentes)
    console.log(`[3] Acionando conselho de especialistas...`);
    let finalRecommendation: 'APPROVE' | 'REJECT' | 'NEEDS_REVISION' = 'APPROVE';
    let reportText = '';

    try {
      // Verificar se a ChildAI existe no banco de dados para evitar erro de chave estrangeira
      let childAIId: string | null = null;
      if (submission.sourceDaughterId) {
        const childAI = await prisma.childAI.findUnique({
          where: { id: submission.sourceDaughterId }
        });
        if (childAI) {
          childAIId = childAI.id;
        }
      }

      // Buscar ou criar a fonte de conhecimento no banco
      let source = await prisma.knowledgeSource.findFirst({
        where: { childAIId: childAIId }
      });

      if (!source) {
        source = await prisma.knowledgeSource.create({
          data: {
            childAIId: childAIId,
            description: `Submissão de ${submission.category}`
          }
        });
      }

      // Criar a requisição de aprovação no banco
      const request = await prisma.approvalRequest.create({
        data: {
          knowledgeSourceId: source.id,
          originalContent: submission.originalContent,
          sanitizedContent: sanitizedSubmission.sanitizedContent || submission.originalContent,
          status: 'PENDING'
        }
      });

      // Avaliar com os especialistas
      const reviews = await this.council.evaluateApprovalRequest(request.id, ['VENDAS', 'FINANCEIRO', 'JURIDICO']);

      // Consolidar resultados
      if (reviews.length > 0) {
        const recommendations = reviews.map(r => r.recommendation);
        if (recommendations.includes('REJECT')) {
          finalRecommendation = 'REJECT';
        } else if (recommendations.includes('NEEDS_REVISION')) {
          finalRecommendation = 'NEEDS_REVISION';
        } else {
          finalRecommendation = 'APPROVE';
        }

        reportText = reviews.map(r => `[${r.specialistRole}] Decisão: ${r.recommendation}\nComentários: ${r.comments}`).join('\n\n');
      } else {
        finalRecommendation = 'NEEDS_REVISION';
        reportText = 'Nenhum parecer emitido pelos especialistas.';
      }
    } catch (err) {
      console.error("Erro no processamento do Conselho de Especialistas:", err);
      finalRecommendation = 'NEEDS_REVISION';
      reportText = `Erro ao acionar especialistas: ${err instanceof Error ? err.message : String(err)}`;
    }

    console.log(`[3] Parecer Técnico gerado. Recomendação: ${finalRecommendation}`);

    // Atualiza status para aguardar aprovação humana
    sanitizedSubmission.status = 'IN_ANALYSIS';

    return {
      submission: sanitizedSubmission,
      report: {
        finalRecommendation,
        report: reportText
      }
    };
  }

  /**
   * Chamado pelo Administrador via Painel após revisar o Parecer Técnico.
   */
  public approveSubmission(submission: KnowledgeSubmission, adminId: string, changeLog: string, isMajor: boolean = false) {
    const newVersion = this.versioning.approveAndPublish(submission, adminId, changeLog, isMajor);
    submission.status = 'APPROVED';
    console.log(`[4] Submissão aprovada. Nova versão publicada: ${newVersion.targetPackage} v${newVersion.version}`);
    
    return newVersion;
  }
}
