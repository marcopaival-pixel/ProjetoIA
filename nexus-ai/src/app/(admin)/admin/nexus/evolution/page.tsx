import React from "react";
import { SuggestionCard } from "@/components/nexus/evolution/SuggestionCard";
import { processSuggestionAction } from "./actions";

async function getSuggestions() {
  try {
    const GATEWAY_URL = process.env.GATEWAY_URL || "http://gateway:8000";
    const res = await fetch(`${GATEWAY_URL}/api/evolution/suggestions`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch (e) {
    console.error("Failed to fetch suggestions from Gateway", e);
    return [];
  }
}

export default async function GlobalEvolutionPage() {
  const suggestions = await getSuggestions();

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10">
          <div className="flex items-center gap-3 text-indigo-400 mb-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            <span className="font-semibold tracking-wider text-sm uppercase">Central Nexus</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Evolução Global</h1>
          <p className="text-slate-400">
            Aprove, teste ou rejeite os aprendizados gerados pelas IAs Filhas. As aprovações atualizarão a Memória Mestre Universal.
          </p>
        </header>

        <div className="flex flex-col gap-6">
          {suggestions.length === 0 ? (
            <div className="text-center py-12 bg-slate-900/50 rounded-2xl border border-slate-800">
              <p className="text-slate-400">Nenhuma sugestão pendente no momento.</p>
            </div>
          ) : (
            suggestions.map((suggestion: any) => (
              <SuggestionCard 
                key={suggestion.id}
                suggestion={suggestion}
                onApprove={async (id) => {
                  "use server";
                  await processSuggestionAction(id, "approve");
                }}
                onReject={async (id) => {
                  "use server";
                  await processSuggestionAction(id, "reject");
                }}
                onTest={async (id) => {
                  "use server";
                  await processSuggestionAction(id, "test");
                }}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

