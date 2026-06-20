import { PrismaClient } from '@prisma/client';
import Link from 'next/link';

import { db as prisma } from "@/lib/db";

export const dynamic = 'force-dynamic'; // Ensures fresh data

export default async function GovernancePage() {
  const requests = await prisma.approvalRequest.findMany({
    orderBy: { requestedAt: 'desc' },
    include: {
      source: { include: { childAI: true } },
      reviews: true
    }
  });

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Universidade Athenas
            </h1>
            <p className="text-neutral-400 mt-1">Governança de Conhecimento e Submissões de IAs Filhas</p>
          </div>
          
          <div className="flex gap-4">
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-4 flex flex-col items-center justify-center backdrop-blur-md">
              <span className="text-2xl font-black text-indigo-400">{requests.filter(r => r.status === 'IN_ANALYSIS' || r.status === 'PENDING').length}</span>
              <span className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">Aguardando Revisão</span>
            </div>
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-4 flex flex-col items-center justify-center backdrop-blur-md">
              <span className="text-2xl font-black text-emerald-400">{requests.filter(r => r.status === 'APPROVED').length}</span>
              <span className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">Aprovados</span>
            </div>
          </div>
        </div>

        {/* Table/List */}
        <div className="bg-neutral-900/40 border border-neutral-800 rounded-2xl overflow-hidden backdrop-blur-xl shadow-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-800 bg-neutral-900/80">
                <th className="p-4 text-xs uppercase tracking-wider text-neutral-400 font-semibold">Status</th>
                <th className="p-4 text-xs uppercase tracking-wider text-neutral-400 font-semibold">Origem</th>
                <th className="p-4 text-xs uppercase tracking-wider text-neutral-400 font-semibold">Resumo</th>
                <th className="p-4 text-xs uppercase tracking-wider text-neutral-400 font-semibold">Especialistas</th>
                <th className="p-4 text-xs uppercase tracking-wider text-neutral-400 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/50">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-neutral-800/20 transition-colors">
                  <td className="p-4">
                    {req.status === 'PENDING' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-800 text-neutral-300 border border-neutral-700">Pendente</span>}
                    {req.status === 'IN_ANALYSIS' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-900/30 text-yellow-400 border border-yellow-800/50">Em Análise</span>}
                    {req.status === 'APPROVED' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-900/30 text-emerald-400 border border-emerald-800/50">Aprovado</span>}
                    {req.status === 'REJECTED' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-900/30 text-red-400 border border-red-800/50">Rejeitado</span>}
                  </td>
                  <td className="p-4 text-sm text-neutral-300">
                    <div className="font-medium">{req.source.childAI?.name || 'Sistema Central'}</div>
                    <div className="text-xs text-neutral-500 mt-1">{new Date(req.requestedAt).toLocaleDateString('pt-BR')}</div>
                  </td>
                  <td className="p-4 text-sm text-neutral-400">
                    <div className="line-clamp-2 max-w-md">
                      {req.sanitizedContent || req.originalContent}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex -space-x-2">
                      {req.reviews.map((rev) => (
                        <div key={rev.id} className={`w-8 h-8 rounded-full border-2 border-neutral-900 flex items-center justify-center text-[10px] font-bold ${rev.recommendation === 'APPROVE' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' : rev.recommendation === 'REJECT' ? 'bg-red-500/20 text-red-400 border-red-500/50' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50'}`} title={`${rev.specialistRole}: ${rev.recommendation}`}>
                          {rev.specialistRole.charAt(0)}
                        </div>
                      ))}
                      {req.reviews.length === 0 && <span className="text-xs text-neutral-600">Aguardando</span>}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <Link href={`/admin/governance/${req.id}`} className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium transition-all rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10 hover:border-white/20 shadow-sm">
                      Revisar
                    </Link>
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-neutral-500">
                    Nenhuma submissão de conhecimento encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
