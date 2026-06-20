"use client";

import { BrainCircuit } from "lucide-react";
import { NexusMotherChat } from "@/components/mother-ai/nexus-mother-chat";

const CONSULTING_PERSONA = `Você está no modo Consultora Estratégica da plataforma Athenas Nexus.
Foque em decisões de negócio: adoção de features, churn, monetização, roadmap, segmentos e priorização de produto.
Baseie-se no conhecimento e memórias disponíveis. Seja direta, estruturada e orientada a ação.
Responda em português do Brasil.`;

export default function ConsultingPage() {
  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto w-full p-4 md:p-8">
      <div className="flex items-center space-x-2 mb-6 shrink-0">
        <BrainCircuit className="h-8 w-8 text-primary" />
        <div>
          <h2 className="text-3xl font-bold tracking-tight">IA Consultora Estratégica</h2>
          <p className="text-muted-foreground">
            Converse com a IA Mãe sobre decisões de negócio usando dados reais da plataforma.
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-0 rounded-xl border border-border bg-card overflow-hidden">
        <NexusMotherChat
          motherPersona={CONSULTING_PERSONA}
          emptyTitle="Consultora Estratégica Athenas"
          emptySubtitle="Pergunte sobre funcionalidades, churn, monetização ou prioridades de produto."
          inputPlaceholder="Ex: Quais funcionalidades devo lançar primeiro?"
          footerNote="Respostas baseadas no conhecimento indexado e memórias da organização."
          className="h-full"
        />
      </div>
    </div>
  );
}
