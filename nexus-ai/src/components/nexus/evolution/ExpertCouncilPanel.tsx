"use client";

import React from "react";

interface ExpertEvaluation {
  role: string;
  verdict: "Aprovado" | "Rejeitado" | "Pendente";
  pros: string[];
  risks: string[];
}

interface ExpertCouncilPanelProps {
  evaluations: ExpertEvaluation[];
}

export const ExpertCouncilPanel: React.FC<ExpertCouncilPanelProps> = ({ evaluations }) => {
  return (
    <div className="mt-6 p-5 rounded-2xl bg-slate-900/50 border border-slate-800/80 backdrop-blur-md">
      <h4 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
        <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        Análise do Conselho de Especialistas
      </h4>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {evaluations.map((evalData, idx) => (
          <div key={idx} className="bg-slate-950/40 rounded-xl p-4 border border-slate-800/50 hover:border-slate-700 transition-colors">
            <div className="flex justify-between items-start mb-3">
              <h5 className="text-sm font-medium text-slate-200">{evalData.role}</h5>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                evalData.verdict === 'Aprovado' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                evalData.verdict === 'Rejeitado' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 
                'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}>
                {evalData.verdict}
              </span>
            </div>
            
            <div className="space-y-3">
              <div>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Prós</span>
                <ul className="mt-1 space-y-1">
                  {evalData.pros.map((pro, i) => (
                    <li key={i} className="text-xs text-slate-400 flex gap-2">
                      <span className="text-emerald-500">•</span> {pro}
                    </li>
                  ))}
                </ul>
              </div>
              
              {evalData.risks.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">Riscos</span>
                  <ul className="mt-1 space-y-1">
                    {evalData.risks.map((risk, i) => (
                      <li key={i} className="text-xs text-slate-400 flex gap-2">
                        <span className="text-rose-500">•</span> {risk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
