import { PrismaClient } from '@prisma/client';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { approveSubmissionAction, rejectSubmissionAction } from '../actions';
import { CheckCircle, XCircle, ArrowLeft, ShieldAlert, Target, ShieldCheck, Activity } from 'lucide-react';

import { db as prisma } from "@/lib/db";

export default async function GovernanceDetailPage({ params }: { params: { id: string } }) {
  let request = await prisma.approvalRequest.findUnique({
    where: { id: params.id },
    include: {
      source: { include: { childAI: true } },
      reviews: true
    }
  });

  if (!request) return notFound();

  // Se a requisição está pendente e não tem avaliações, aciona o conselho de especialistas automaticamente
  if (request.status === 'PENDING' && request.reviews.length === 0) {
    try {
      const { SpecialistCouncilService } = await import('@/lib/governance/SpecialistCouncilService');
      const council = new SpecialistCouncilService();
      await council.evaluateApprovalRequest(request.id, ['VENDAS', 'FINANCEIRO', 'JURIDICO']);
      
      // Re-busca a requisição atualizada
      const updatedRequest = await prisma.approvalRequest.findUnique({
        where: { id: params.id },
        include: {
          source: { include: { childAI: true } },
          reviews: true
        }
      });
      if (updatedRequest) {
        request = updatedRequest;
      }
    } catch (err) {
      console.error("Erro ao chamar conselho de especialistas:", err);
    }
  }

  // Em Next.js 14+ Server Actions em formulários devem receber FormData
  const approveAction = async (formData: FormData) => {
    'use server';
    await approveSubmissionAction(request.id, 'admin-123');
  };
  
  const rejectAction = async (formData: FormData) => {
    'use server';
    await rejectSubmissionAction(request.id, 'admin-123');
  };
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <Link href="/admin/governance" className="inline-flex items-center text-sm text-neutral-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Voltar para lista
        </Link>

        {/* Header */}
        <div className="bg-neutral-900/40 border border-neutral-800 rounded-2xl p-8 backdrop-blur-xl">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Revisão de Conhecimento</h1>
              <p className="text-neutral-400">Origem: <span className="text-indigo-400 font-medium">{request.source.childAI?.name || 'Sistema'}</span></p>
            </div>
            
            <div className="flex space-x-3">
              {request.status === 'IN_ANALYSIS' && (
                <>
                  <form action={rejectAction}>
                    <button type="submit" className="inline-flex items-center px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 rounded-lg transition-all font-medium text-sm">
                      <XCircle className="w-4 h-4 mr-2" /> Rejeitar
                    </button>
                  </form>
                  <form action={approveAction}>
                    <button type="submit" className="inline-flex items-center px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all font-medium text-sm shadow-lg shadow-emerald-500/20">
                      <CheckCircle className="w-4 h-4 mr-2" /> Aprovar e Sincronizar
                    </button>
                  </form>
                </>
              )}
              {request.status === 'APPROVED' && <span className="px-4 py-2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg font-medium text-sm">Aprovado</span>}
              {request.status === 'REJECTED' && <span className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg font-medium text-sm">Rejeitado</span>}
            </div>
          </div>
        </div>

        {/* Diff Section */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-neutral-900/30 border border-neutral-800/50 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-4 flex items-center">
              <ShieldAlert className="w-4 h-4 mr-2" /> Texto Original (Contém PII)
            </h3>
            <div className="bg-black/50 p-4 rounded-xl border border-neutral-800 text-neutral-400 text-sm leading-relaxed whitespace-pre-wrap font-mono">
              {request.originalContent}
            </div>
          </div>
          
          <div className="bg-neutral-900/30 border border-neutral-800/50 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl" />
            <h3 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-4 flex items-center">
              <ShieldCheck className="w-4 h-4 mr-2" /> Texto Sanitizado (Seguro)
            </h3>
            <div className="bg-indigo-950/20 p-4 rounded-xl border border-indigo-500/20 text-neutral-200 text-sm leading-relaxed whitespace-pre-wrap">
              {request.sanitizedContent || request.originalContent}
            </div>
          </div>
        </div>

        {/* Conselho de Especialistas */}
        <div>
          <h2 className="text-xl font-bold text-white mb-6 flex items-center">
            <Activity className="w-5 h-5 mr-2 text-purple-400" /> Pareceres do Conselho de IA
          </h2>
          
          {request.reviews.length === 0 ? (
            <div className="bg-neutral-900/40 border border-neutral-800 rounded-xl p-8 text-center text-neutral-500">
              Nenhum especialista emitiu parecer ainda. O status atual é {request.status}.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {request.reviews.map(review => (
                <div key={review.id} className={`bg-neutral-900/50 border rounded-2xl p-6 backdrop-blur-md ${review.recommendation === 'APPROVE' ? 'border-emerald-500/20' : review.recommendation === 'REJECT' ? 'border-red-500/20' : 'border-yellow-500/20'}`}>
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-neutral-200">{review.specialistRole}</h3>
                    <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${review.recommendation === 'APPROVE' ? 'bg-emerald-500/10 text-emerald-400' : review.recommendation === 'REJECT' ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
                      {review.recommendation}
                    </span>
                  </div>
                  
                  <div className="space-y-3 mb-6">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-neutral-500">Consistência</span>
                        <span className="font-mono text-neutral-300">{review.consistencyScore}%</span>
                      </div>
                      <div className="w-full bg-black/50 rounded-full h-1.5">
                        <div className="bg-blue-400 h-1.5 rounded-full" style={{ width: `${review.consistencyScore}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-neutral-500">Segurança</span>
                        <span className="font-mono text-neutral-300">{review.securityScore}%</span>
                      </div>
                      <div className="w-full bg-black/50 rounded-full h-1.5">
                        <div className={`h-1.5 rounded-full ${review.securityScore > 80 ? 'bg-emerald-400' : 'bg-red-400'}`} style={{ width: `${review.securityScore}%` }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-black/30 p-4 rounded-xl border border-neutral-800/50">
                    <p className="text-xs text-neutral-400 leading-relaxed italic">&quot;{review.comments}&quot;</p>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-neutral-800/50 flex items-center justify-between">
                    <span className="text-xs text-neutral-500">Impacto</span>
                    <span className="text-xs font-bold text-neutral-300 flex items-center">
                      <Target className="w-3 h-3 mr-1" /> {review.impactLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
