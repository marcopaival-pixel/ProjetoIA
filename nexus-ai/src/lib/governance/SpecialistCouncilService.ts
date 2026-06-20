import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';
import { SPECIALIST_PROMPTS, ATHENAS_MOTHER_IDENTITY } from './prompts';
import { PrismaClient } from '@prisma/client';

import { db as prisma } from "@/lib/db";

// Schema for the Specialist Review output
const ReviewSchema = z.object({
  recommendation: z.enum(['APPROVE', 'REJECT', 'NEEDS_REVISION']).describe('Decisão final do especialista baseada nas regras de sua disciplina.'),
  consistencyScore: z.number().min(0).max(100).describe('Score de consistência de 0 a 100.'),
  securityScore: z.number().min(0).max(100).describe('Score de segurança/compliance de 0 a 100.'),
  impactLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']).describe('Impacto potencial na organização.'),
  comments: z.string().describe('Explicação detalhada sobre a decisão e os pontos fortes/fracos da submissão.'),
});

export type SpecialistRole = 'VENDAS' | 'MARKETING' | 'FINANCEIRO' | 'JURIDICO';

export class SpecialistCouncilService {
  
  /**
   * Avalia um ApprovalRequest usando o Vercel AI SDK e gera os pareceres persistindo-os no banco de dados.
   */
  public async evaluateApprovalRequest(approvalRequestId: string, rolesToEvaluate: SpecialistRole[] = ['VENDAS', 'JURIDICO']): Promise<any[]> {
    // 1. Buscar a requisição no Prisma
    const request = await prisma.approvalRequest.findUnique({
      where: { id: approvalRequestId }
    });

    if (!request) {
      throw new Error(`ApprovalRequest ${approvalRequestId} não encontrado.`);
    }

    if (request.status !== 'PENDING' && request.status !== 'IN_ANALYSIS') {
      throw new Error(`ApprovalRequest deve estar em PENDING ou IN_ANALYSIS, atual: ${request.status}`);
    }

    const contentToReview = request.sanitizedContent || request.originalContent;

    // Atualiza status para IN_ANALYSIS
    if (request.status === 'PENDING') {
      await prisma.approvalRequest.update({
        where: { id: approvalRequestId },
        data: { status: 'IN_ANALYSIS' }
      });
    }

    // 2. Acionar especialistas em paralelo
    const reviewPromises = rolesToEvaluate.map(async (role) => {
      const systemPrompt = SPECIALIST_PROMPTS[role];
      if (!systemPrompt) throw new Error(`Role ${role} não possui um prompt definido.`);

      console.log(`[SpecialistCouncil] Acionando especialista: ${role}...`);

      const { object: reviewResult } = await generateObject({
        model: openai('gpt-4o'),
        schema: ReviewSchema,
        system: `${ATHENAS_MOTHER_IDENTITY}\n\n${systemPrompt}`,
        prompt: `Analise a seguinte submissão de conhecimento e gere seu parecer técnico:\n\nCONTEÚDO:\n"""\n${contentToReview}\n"""`
      });

      console.log(`[SpecialistCouncil] Especialista ${role} concluiu a análise. Result: ${reviewResult.recommendation}`);

      // 3. Persistir o resultado no Prisma
      const specialistReview = await prisma.specialistReview.create({
        data: {
          approvalRequestId: approvalRequestId,
          specialistRole: role,
          recommendation: reviewResult.recommendation,
          consistencyScore: reviewResult.consistencyScore,
          securityScore: reviewResult.securityScore,
          impactLevel: reviewResult.impactLevel,
          comments: reviewResult.comments,
        }
      });

      return specialistReview;
    });

    const results = await Promise.all(reviewPromises);
    return results;
  }
}
