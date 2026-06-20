"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles, Loader2, CheckCircle, Brain, MessageSquare,
  Settings, Palette, ChevronRight, ArrowRight, Zap,
  Eye, Edit3, RefreshCw, Globe, Users, Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";

type Phase = "analyzing" | "proposal" | "refining" | "creating" | "done";

const mockProject = {
  name: "Clinic Manager",
  description: "Sistema para clínicas médicas — prontuários, agendamentos e telemedicina.",
  stack: ["Next.js", "FastAPI", "PostgreSQL"],
  segment: "Saúde",
};

const generationSteps = [
  { id: 1, label: "Analisando contexto do projeto...", duration: 1200 },
  { id: 2, label: "Identificando segmento e objetivos...", duration: 900 },
  { id: 3, label: "Gerando prompt base otimizado...", duration: 1500 },
  { id: 4, label: "Criando FAQ inicial...", duration: 800 },
  { id: 5, label: "Definindo personalidade e tom de voz...", duration: 600 },
  { id: 6, label: "Sugerindo integrações relevantes...", duration: 500 },
];

const creationSteps = [
  { id: 1, label: "Criando IA Filha no banco de dados...", duration: 800 },
  { id: 2, label: "Transferindo conhecimento da sua IA...", duration: 1200 },
  { id: 3, label: "Indexando documentos do projeto...", duration: 1500 },
  { id: 4, label: "Configurando integrações...", duration: 700 },
  { id: 5, label: "Testando respostas iniciais...", duration: 1000 },
];

type AIProposal = {
  name: string;
  segment: string;
  description: string;
  tone: string;
  language: string;
  systemPrompt: string;
  faq: { q: string; a: string }[];
  integrations: string[];
  color: string;
  capabilities: string[];
};

const generatedProposal: AIProposal = {
  name: "Clinic AI",
  segment: "Saúde / Clínicas",
  description: "Assistente inteligente para clínicas médicas. Auxilia pacientes com agendamentos, dúvidas sobre procedimentos e informações gerais, com linguagem acolhedora e profissional.",
  tone: "Profissional e acolhedor",
  language: "Português (BR)",
  systemPrompt: `Você é o Clinic AI, assistente virtual especializado para clínicas médicas.

Suas responsabilidades:
- Auxiliar pacientes a agendar e reagendar consultas
- Responder dúvidas sobre procedimentos médicos em linguagem acessível
- Fornecer informações sobre convênios aceitos e valores
- Encaminhar casos urgentes para atendimento humano imediato
- Manter sigilo e privacidade conforme LGPD e CFM

Tom de voz: Profissional, empático e acolhedor.
Nunca forneça diagnósticos médicos.
Sempre indique ao paciente que procure um médico para orientações clínicas.`,
  faq: [
    { q: "Como faço para agendar uma consulta?", a: "Para agendar, me informe a especialidade e sua disponibilidade. Vou verificar os horários disponíveis." },
    { q: "A clínica aceita convênio?", a: "Aceitamos os principais convênios. Me informe o nome do seu plano para verificar a cobertura." },
    { q: "Posso fazer teleconsulta?", a: "Sim! Oferecemos telemedicina para consultas de retorno e algumas especialidades." },
    { q: "O resultado do exame está disponível?", a: "Para verificar resultados de exames, informe seu nome e data de nascimento para acesso seguro." },
  ],
  integrations: ["WhatsApp", "Site Widget", "Telegram", "Sistema de Agendamento"],
  color: "#06b6d4",
  capabilities: [
    "Agendamento de consultas",
    "Verificação de convênios",
    "Informações sobre procedimentos",
    "Envio de resultados de exames",
    "Teleconsulta",
    "Triagem básica de sintomas",
  ],
};

export function GenerateChildAI({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { activeChildAI } = useChildrenAi();
  const [phase, setPhase] = useState<Phase>("analyzing");
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [proposal, setProposal] = useState<AIProposal | null>(null);
  const accentColor = activeChildAI?.primaryColor ?? proposal?.color ?? "#6366f1";
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [editedPrompt, setEditedPrompt] = useState("");

  // Run analysis animation
  useEffect(() => {
    if (phase !== "analyzing") return;

    const runSteps = async () => {
      for (let i = 0; i < generationSteps.length; i++) {
        setCurrentStep(i);
        await new Promise((r) => setTimeout(r, generationSteps[i].duration));
        setCompletedSteps((prev) => [...prev, i]);
      }
      setProposal(generatedProposal);
      setEditedPrompt(generatedProposal.systemPrompt);
      setPhase("proposal");
    };

    runSteps();
  }, [phase]);

  const handleCreate = async () => {
    setPhase("creating");
    setCompletedSteps([]);
    setCurrentStep(0);

    for (let i = 0; i < creationSteps.length; i++) {
      setCurrentStep(i);
      await new Promise((r) => setTimeout(r, creationSteps[i].duration));
      setCompletedSteps((prev) => [...prev, i]);
    }

    setPhase("done");
  };

  if (phase === "analyzing") {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-8">
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto"
          style={{ background: accentColor }}
        >
          <Brain className="w-10 h-10 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Sua IA analisando o projeto...</h2>
          <p className="text-gray-400">Ela está lendo todo o contexto de <strong className="text-white">{mockProject.name}</strong> para criar a IA Filha ideal</p>
        </div>

        <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-6 text-left space-y-3">
          {generationSteps.map((step, i) => (
            <div key={step.id} className={cn(
              "flex items-center gap-3 transition-opacity",
              i > currentStep + 1 ? "opacity-20" : "opacity-100"
            )}>
              <div className="w-6 h-6 flex-shrink-0">
                {completedSteps.includes(i) ? (
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : i === currentStep ? (
                  <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                ) : (
                  <div className="w-5 h-5 rounded-full border border-white/10" />
                )}
              </div>
              <span className={cn(
                "text-sm",
                completedSteps.includes(i) ? "text-green-400" :
                i === currentStep ? "text-white" : "text-gray-600"
              )}>
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (phase === "creating") {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-8">
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto"
          style={{ background: accentColor }}
        >
          <Zap className="w-10 h-10 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Criando {proposal?.name}...</h2>
          <p className="text-gray-400">Aguarde enquanto a sua IA configura tudo</p>
        </div>

        <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-6 text-left space-y-3">
          {creationSteps.map((step, i) => (
            <div key={step.id} className="flex items-center gap-3">
              <div className="w-6 h-6 flex-shrink-0">
                {completedSteps.includes(i) ? (
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : i === currentStep ? (
                  <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                ) : (
                  <div className="w-5 h-5 rounded-full border border-white/10" />
                )}
              </div>
              <span className={cn(
                "text-sm",
                completedSteps.includes(i) ? "text-green-400" :
                i === currentStep ? "text-white" : "text-gray-600"
              )}>
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="max-w-xl mx-auto text-center py-16 space-y-6">
        <div className="relative">
          <div
            className="w-24 h-24 rounded-2xl flex items-center justify-center mx-auto text-3xl font-bold text-white shadow-2xl"
            style={{ background: proposal?.color }}
          >
            {proposal?.name[0]}
          </div>
          <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl nexus-gradient flex items-center justify-center mx-auto" style={{ left: "calc(50% + 20px)" }}>
            <CheckCircle className="w-5 h-5 text-white" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">{proposal?.name} criada com sucesso!</h2>
          <p className="text-gray-400">
            Sua IA Filha está pronta, treinada e configurada.
            Ela já conhece tudo sobre o <strong className="text-white">{mockProject.name}</strong>.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => router.push("/dashboard/children-ai")}
            className="flex items-center gap-2 nexus-gradient text-white px-6 py-3 rounded-xl font-medium transition hover:opacity-90"
          >
            <Brain className="w-5 h-5" />
            Ver IAs Filhas
          </button>
          <button
            onClick={() => router.push(`/dashboard/chat?ai=${proposal?.name}`)}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-medium transition"
          >
            <MessageSquare className="w-5 h-5" />
            Testar agora
          </button>
        </div>
      </div>
    );
  }

  // Proposal phase
  if (!proposal) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div
          className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
          style={{ background: proposal.color }}
        >
          {proposal.name[0]}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-white">{proposal.name}</h2>
            <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full">
              Gerada pela sua IA
            </span>
          </div>
          <p className="text-gray-400 mt-1">{proposal.description}</p>
        </div>
        <button
          onClick={() => { setPhase("analyzing"); setCompletedSteps([]); setCurrentStep(0); }}
          className="flex items-center gap-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl text-sm transition"
        >
          <RefreshCw className="w-4 h-4" /> Regerar
        </button>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: Globe, label: "Idioma", value: proposal.language },
          { icon: MessageSquare, label: "Tom", value: proposal.tone },
          { icon: Target, label: "Segmento", value: proposal.segment },
        ].map((c) => (
          <div key={c.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4 flex items-center gap-3">
            <c.icon className="w-5 h-5 text-purple-400 flex-shrink-0" />
            <div>
              <div className="text-gray-500 text-xs">{c.label}</div>
              <div className="text-white text-sm font-medium">{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Capabilities */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" /> Capacidades geradas
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {proposal.capabilities.map((cap) => (
            <div key={cap} className="flex items-center gap-2 text-sm text-gray-300">
              <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
              {cap}
            </div>
          ))}
        </div>
      </div>

      {/* System Prompt */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-semibold flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-400" /> Prompt base gerado
          </h3>
          <button
            onClick={() => setEditingPrompt(!editingPrompt)}
            className="flex items-center gap-1.5 text-gray-400 hover:text-white text-xs bg-white/5 px-3 py-1.5 rounded-lg transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {editingPrompt ? "Salvar" : "Editar"}
          </button>
        </div>
        {editingPrompt ? (
          <textarea
            value={editedPrompt}
            onChange={(e) => setEditedPrompt(e.target.value)}
            rows={10}
            className="w-full bg-black/30 border border-purple-500/30 rounded-xl px-4 py-3 text-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm font-mono"
          />
        ) : (
          <pre className="text-gray-400 text-sm font-mono whitespace-pre-wrap bg-black/20 rounded-xl p-4 leading-relaxed">
            {editedPrompt}
          </pre>
        )}
      </div>

      {/* FAQ */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-400" /> FAQ gerado automaticamente
        </h3>
        <div className="space-y-3">
          {proposal.faq.map((item, i) => (
            <div key={i} className="border border-white/5 rounded-xl p-4">
              <p className="text-white text-sm font-medium mb-1">❓ {item.q}</p>
              <p className="text-gray-400 text-sm">✅ {item.a}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Integrations */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <Settings className="w-4 h-4 text-green-400" /> Integrações sugeridas
        </h3>
        <div className="flex flex-wrap gap-2">
          {proposal.integrations.map((int) => (
            <span key={int} className="flex items-center gap-1.5 text-sm bg-green-500/10 text-green-400 border border-green-500/20 px-3 py-1.5 rounded-full">
              <CheckCircle className="w-3.5 h-3.5" />
              {int}
            </span>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="flex gap-3 pb-6">
        <button
          onClick={handleCreate}
          className="flex-1 flex items-center justify-center gap-2 nexus-gradient text-white py-4 rounded-xl font-semibold text-lg hover:opacity-90 transition"
        >
          <Zap className="w-5 h-5" />
          Criar {proposal.name} agora
        </button>
        <button
          onClick={() => router.push("/dashboard/projects")}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-6 py-4 rounded-xl font-medium transition"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
