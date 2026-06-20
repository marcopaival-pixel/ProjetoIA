"use client";

import React, { useState } from "react";
import { ExpertCouncilPanel } from "./ExpertCouncilPanel";

interface Suggestion {
  id: string;
  origin: string;
  category: string;
  confidence: number;
  summary: string;
  evaluations: any[];
}

interface SuggestionCardProps {
  suggestion: Suggestion;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onTest: (id: string) => void;
}

export const SuggestionCard: React.FC<SuggestionCardProps> = ({
  suggestion,
  onApprove,
  onReject,
  onTest,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isActioning, setIsActioning] = useState<string | null>(null);

  const handleAction = (action: "approve" | "reject" | "test") => {
    setIsActioning(action);
    setTimeout(() => {
      if (action === "approve") onApprove(suggestion.id);
      if (action === "reject") onReject(suggestion.id);
      if (action === "test") onTest(suggestion.id);
      setIsActioning(null);
    }, 800); // Simulate network request for the UI showcase
  };

  // Circular progress color based on confidence
  const getConfidenceColor = (score: number) => {
    if (score >= 90) return "text-emerald-400";
    if (score >= 70) return "text-amber-400";
    return "text-rose-400";
  };

  const getConfidenceStroke = (score: number) => {
    if (score >= 90) return "stroke-emerald-400";
    if (score >= 70) return "stroke-amber-400";
    return "stroke-rose-400";
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl transition-all hover:border-slate-700">
      <div className="p-6">
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs px-2.5 py-1 rounded-md font-medium tracking-wide">
                {suggestion.category}
              </span>
              <span className="text-slate-400 text-sm flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                {suggestion.origin}
              </span>
            </div>
            
            <h3 className="text-xl font-semibold text-slate-100 leading-snug mb-2">
              {suggestion.summary}
            </h3>
            <p className="text-slate-400 text-sm line-clamp-2 mb-4">
              A IA Filha detectou um novo padrão ou necessidade recorrente que pode beneficiar a base de conhecimento global da Nexus.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center shrink-0 w-24">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="stroke-slate-800"
                  strokeWidth="3"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className={`${getConfidenceStroke(suggestion.confidence)} drop-shadow-[0_0_8px_rgba(52,211,153,0.5)] transition-all duration-1000 ease-out`}
                  strokeDasharray={`${suggestion.confidence}, 100`}
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className={`text-sm font-bold ${getConfidenceColor(suggestion.confidence)}`}>
                  {suggestion.confidence}%
                </span>
              </div>
            </div>
            <span className="text-[10px] text-slate-500 font-medium uppercase mt-2 text-center tracking-wider leading-tight">
              Nível de<br/>Confiança
            </span>
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl transition-colors border border-slate-700 hover:border-slate-600 flex justify-center items-center gap-2"
          >
            {isExpanded ? "Ocultar Análise" : "Ver Análise do Conselho"}
            <svg className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
          </button>
        </div>

        {isExpanded && <ExpertCouncilPanel evaluations={suggestion.evaluations} />}

      </div>
      
      <div className="bg-slate-950/50 p-4 border-t border-slate-800 flex justify-end gap-3">
        <button 
          onClick={() => handleAction("reject")}
          disabled={isActioning !== null}
          className="px-5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white bg-slate-800/50 hover:bg-rose-500/20 border border-transparent hover:border-rose-500/50 transition-all disabled:opacity-50"
        >
          {isActioning === "reject" ? "Rejeitando..." : "Rejeitar"}
        </button>
        
        <button 
          onClick={() => handleAction("test")}
          disabled={isActioning !== null}
          className="px-5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white bg-slate-800/50 hover:bg-amber-500/20 border border-transparent hover:border-amber-500/50 transition-all disabled:opacity-50"
        >
          {isActioning === "test" ? "Testando..." : "Testar (A/B)"}
        </button>
        
        <button 
          onClick={() => handleAction("approve")}
          disabled={isActioning !== null}
          className="px-6 py-2 rounded-lg text-sm font-medium text-slate-900 bg-emerald-400 hover:bg-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)] hover:shadow-[0_0_20px_rgba(52,211,153,0.5)] transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {isActioning === "approve" ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-slate-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              Aprovando...
            </>
          ) : "Aprovar Sugestão"}
        </button>
      </div>
    </div>
  );
};
