"use client";

import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Bot,
  BrainCircuit,
  LineChart,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NexusMotherChat } from "@/components/mother-ai/nexus-mother-chat";

const QUICK_ACTIONS = [
  { id: "revenue", label: "Analisar receita e uso da plataforma", icon: LineChart },
  { id: "churn", label: "Identificar risco de churn nos clientes", icon: Activity },
  { id: "new_ai", label: "Sugerir nova IA Filha para um segmento", icon: Bot },
  { id: "opportunities", label: "Oportunidades de crescimento e upsell", icon: TrendingUp },
];

const COMMAND_PERSONA = `Você está na Sala de Comando Nexus (modo COO da plataforma Athenas).
Responda com foco executivo: métricas, estratégia, operação, IAs Filhas, retenção e crescimento.
Use o conhecimento e memórias disponíveis. Se faltar dado, diga o que precisa e sugira próximos passos acionáveis.
Responda em português do Brasil.`;

export default function NexusCommandRoomPage() {
  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] bg-slate-950">
      <div className="h-14 border-b border-indigo-500/20 bg-slate-900/50 flex items-center px-6 backdrop-blur-md gap-4 shrink-0">
        <Link href="/admin/nexus">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex items-center">
          <BrainCircuit className="h-5 w-5 text-indigo-400 mr-3" />
          <h1 className="text-lg font-semibold text-slate-100">Sala de Comando</h1>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-xs text-slate-400">IA Mãe conectada</span>
        </div>
      </div>

      <NexusMotherChat
        motherPersona={COMMAND_PERSONA}
        quickActions={QUICK_ACTIONS}
        emptyTitle="Bom dia, Superadministrador."
        emptySubtitle="Converse com a IA Mãe usando dados reais da organização e da plataforma."
      />
    </div>
  );
}
