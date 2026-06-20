"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight, ChevronLeft, CheckCircle, Sparkles,
  Loader2, Upload, Globe, Code2, Package, FileText,
  Plus, X, Brain, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Step = 1 | 2 | 3 | 4 | 5;

const steps = [
  { id: 1, label: "Identidade", desc: "Nome e tipo" },
  { id: 2, label: "Contexto", desc: "Descreva o sistema" },
  { id: 3, label: "Stack técnica", desc: "Tecnologias" },
  { id: 4, label: "Conhecimento", desc: "Docs e código" },
  { id: 5, label: "IA Filha", desc: "Gerar ou não" },
];

const projectTypes = [
  { id: "saas", label: "SaaS", desc: "Plataforma para clientes externos", icon: Package },
  { id: "internal", label: "Interno", desc: "Sistema para uso próprio", icon: Code2 },
  { id: "api", label: "API / Backend", desc: "Serviço ou microsserviço", icon: Globe },
  { id: "mobile", label: "App Mobile", desc: "iOS ou Android", icon: FileText },
];

const commonStacks = [
  "Next.js", "React", "Vue.js", "Angular", "Node.js", "FastAPI", "Django",
  "Laravel", "Spring Boot", "PostgreSQL", "MySQL", "MongoDB", "Redis",
  "React Native", "Flutter", "Docker", "Kubernetes", "AWS", "Vercel",
];

const knowledgeSources = [
  { id: "docs", label: "Documentação (PDF, Word, TXT)", icon: FileText },
  { id: "code", label: "Código-fonte (pasta do projeto)", icon: Code2 },
  { id: "url", label: "Site / URL do projeto", icon: Globe },
  { id: "description", label: "Descrever manualmente", icon: Brain },
];

export function NewProjectWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);

  const [form, setForm] = useState({
    name: "",
    type: "saas",
    description: "",
    objective: "",
    targetAudience: "",
    mainFeatures: "",
    stack: [] as string[],
    customStack: "",
    knowledgeSources: [] as string[],
    files: [] as File[],
    urls: [""],
    manualContext: "",
    generateChildAI: true,
    childAIName: "",
    childAISegment: "",
  });

  const update = (key: string, value: unknown) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleStack = (tech: string) => {
    setForm((f) => ({
      ...f,
      stack: f.stack.includes(tech)
        ? f.stack.filter((t) => t !== tech)
        : [...f.stack, tech],
    }));
  };

  const canProceed = () => {
    if (step === 1) return form.name.trim().length >= 2 && form.type;
    if (step === 2) return form.description.trim().length >= 50;
    if (step === 3) return form.stack.length > 0;
    if (step === 4) return true;
    return true;
  };

  const handleFinish = async () => {
    setIsProcessing(true);
    await new Promise((r) => setTimeout(r, 1000));

    if (form.generateChildAI) {
      setGeneratingAI(true);
      await new Promise((r) => setTimeout(r, 3000));
    }

    setIsProcessing(false);
    setGeneratingAI(false);
    toast.success("Projeto cadastrado! A sua IA já está aprendendo.");
    router.push("/dashboard/projects");
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Steps */}
      <div className="flex items-center justify-between mb-8 overflow-x-auto pb-2">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center flex-shrink-0">
            <div className="flex flex-col items-center">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center transition-all text-sm font-bold",
                step > s.id ? "bg-green-500 text-white" :
                step === s.id ? "nexus-gradient text-white" :
                "bg-white/5 text-gray-600"
              )}>
                {step > s.id ? <CheckCircle className="w-5 h-5" /> : s.id}
              </div>
              <div className="text-center mt-1.5">
                <div className={cn("text-xs font-medium", step === s.id ? "text-purple-400" : "text-gray-600")}>
                  {s.label}
                </div>
              </div>
            </div>
            {i < steps.length - 1 && (
              <div className={cn("h-px w-8 mx-2 mt-[-18px] transition-all", step > s.id ? "bg-green-500" : "bg-white/10")} />
            )}
          </div>
        ))}
      </div>

      <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-8">

        {/* Step 1 — Identity */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Qual é o seu projeto?</h2>
              <p className="text-gray-400 text-sm">Dê um nome e defina o tipo de sistema</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Nome do projeto *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Ex: Academia FitLife SaaS, Clinic Manager, ERP Interno..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tipo de projeto *</label>
              <div className="grid grid-cols-2 gap-3">
                {projectTypes.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => update("type", t.id)}
                    className={cn(
                      "p-4 rounded-xl border text-left transition flex items-center gap-3",
                      form.type === t.id
                        ? "border-purple-500 bg-purple-500/10"
                        : "border-white/5 hover:border-white/20"
                    )}
                  >
                    <t.icon className={cn("w-5 h-5", form.type === t.id ? "text-purple-400" : "text-gray-500")} />
                    <div>
                      <div className="text-white text-sm font-medium">{t.label}</div>
                      <div className="text-gray-500 text-xs">{t.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2 — Context */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Descreva o sistema</h2>
              <p className="text-gray-400 text-sm">Quanto mais detalhes, mais inteligente ficará a sua IA sobre este projeto</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                O que é o {form.name || "projeto"}? *
              </label>
              <textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                rows={4}
                placeholder="Ex: É uma plataforma SaaS para academias de ginástica. Permite cadastrar alunos, gerenciar planos de treino, controlar mensalidades, fazer check-in via QR code e acompanhar evolução física..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
              />
              <p className="text-gray-600 text-xs mt-1">{form.description.length} chars (mínimo 50)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Objetivo principal</label>
              <input
                type="text"
                value={form.objective}
                onChange={(e) => update("objective", e.target.value)}
                placeholder="Ex: Reduzir churn de academias, aumentar engajamento de alunos..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Público-alvo</label>
              <input
                type="text"
                value={form.targetAudience}
                onChange={(e) => update("targetAudience", e.target.value)}
                placeholder="Ex: Donos de academias de pequeno e médio porte, gestores fitness..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Funcionalidades principais</label>
              <textarea
                value={form.mainFeatures}
                onChange={(e) => update("mainFeatures", e.target.value)}
                rows={3}
                placeholder="Ex: Cadastro de alunos, planos de treino, financeiro (mensalidades), check-in QR, relatórios, app mobile..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 3 — Stack */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Stack tecnológica</h2>
              <p className="text-gray-400 text-sm">A sua IA vai entender e auxiliar com o código deste projeto</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Selecione as tecnologias *
              </label>
              <div className="flex flex-wrap gap-2">
                {commonStacks.map((tech) => (
                  <button
                    key={tech}
                    onClick={() => toggleStack(tech)}
                    className={cn(
                      "text-sm px-3 py-1.5 rounded-lg border transition",
                      form.stack.includes(tech)
                        ? "border-purple-500 bg-purple-500/20 text-purple-300"
                        : "border-white/5 text-gray-400 hover:border-white/20 hover:text-white"
                    )}
                  >
                    {form.stack.includes(tech) ? "✓ " : ""}{tech}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Outras tecnologias (separadas por vírgula)
              </label>
              <input
                type="text"
                value={form.customStack}
                onChange={(e) => update("customStack", e.target.value)}
                placeholder="Ex: Stripe, Twilio, SendGrid, OpenAI..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
              />
            </div>
            {form.stack.length > 0 && (
              <div className="bg-white/3 rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-2">Stack selecionada:</p>
                <div className="flex flex-wrap gap-1.5">
                  {form.stack.map((t) => (
                    <span key={t} className="bg-purple-500/20 text-purple-300 text-xs px-2 py-0.5 rounded-full">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4 — Knowledge */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Ensinar a sua IA</h2>
              <p className="text-gray-400 text-sm">Adicione documentos, código ou URLs para ela aprender sobre este projeto</p>
            </div>

            {/* Source toggles */}
            <div className="grid grid-cols-2 gap-2">
              {knowledgeSources.map((src) => (
                <button
                  key={src.id}
                  onClick={() => {
                    const curr = form.knowledgeSources;
                    update("knowledgeSources", curr.includes(src.id) ? curr.filter((s) => s !== src.id) : [...curr, src.id]);
                  }}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border transition text-left",
                    form.knowledgeSources.includes(src.id)
                      ? "border-purple-500 bg-purple-500/10"
                      : "border-white/5 hover:border-white/20"
                  )}
                >
                  <src.icon className={cn("w-4 h-4 flex-shrink-0", form.knowledgeSources.includes(src.id) ? "text-purple-400" : "text-gray-500")} />
                  <span className={cn("text-sm", form.knowledgeSources.includes(src.id) ? "text-white" : "text-gray-400")}>
                    {src.label}
                  </span>
                </button>
              ))}
            </div>

            {/* File upload */}
            {form.knowledgeSources.includes("docs") && (
              <div className="border-2 border-dashed border-white/10 rounded-xl p-5 text-center hover:border-purple-500/40 transition">
                <Upload className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                <p className="text-white text-sm font-medium mb-1">Arraste arquivos ou clique para selecionar</p>
                <p className="text-gray-500 text-xs">PDF, Word, Excel, TXT — máx. 50MB cada</p>
                <button className="mt-3 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium px-4 py-2 rounded-lg transition">
                  Selecionar arquivos
                </button>
              </div>
            )}

            {/* URLs */}
            {form.knowledgeSources.includes("url") && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300">URLs do projeto</label>
                {form.urls.map((url, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => {
                        const newUrls = [...form.urls];
                        newUrls[i] = e.target.value;
                        update("urls", newUrls);
                      }}
                      placeholder="https://seusite.com.br"
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    />
                    {form.urls.length > 1 && (
                      <button
                        onClick={() => update("urls", form.urls.filter((_, idx) => idx !== i))}
                        className="p-2.5 text-gray-500 hover:text-red-400 rounded-xl hover:bg-red-500/10 transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => update("urls", [...form.urls, ""])}
                  className="flex items-center gap-1.5 text-purple-400 hover:text-purple-300 text-sm transition"
                >
                  <Plus className="w-4 h-4" /> Adicionar URL
                </button>
              </div>
            )}

            {/* Manual context */}
            {form.knowledgeSources.includes("description") && (
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">
                  Contexto adicional (cole qualquer texto relevante)
                </label>
                <textarea
                  value={form.manualContext}
                  onChange={(e) => update("manualContext", e.target.value)}
                  rows={6}
                  placeholder="Cole documentação, changelogs, regras de negócio, especificações técnicas, FAQ existente, ou qualquer texto sobre o projeto..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
                />
              </div>
            )}

            {form.knowledgeSources.length === 0 && (
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 text-sm text-yellow-300">
                Selecione ao menos uma fonte de conhecimento para a sua IA aprender sobre o projeto.
                Você pode adicionar mais depois.
              </div>
            )}
          </div>
        )}

        {/* Step 5 — Generate Child AI */}
        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Gerar IA Filha?</h2>
              <p className="text-gray-400 text-sm">
                A sua IA pode criar automaticamente uma IA especializada para <strong className="text-white">{form.name}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => update("generateChildAI", true)}
                className={cn(
                  "w-full p-5 rounded-xl border text-left transition",
                  form.generateChildAI
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-white/5 hover:border-white/20"
                )}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl nexus-gradient flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-white font-semibold mb-1">
                      Sim — gerar IA Filha automaticamente
                    </div>
                    <p className="text-gray-400 text-sm">
                      A sua IA analisa o contexto e cria uma IA especializada com
                      prompt otimizado, FAQ, personalidade e configurações para este sistema.
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {["Prompt base gerado", "FAQ automático", "Personalidade definida", "Integrações sugeridas"].map((f) => (
                        <span key={f} className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {form.generateChildAI && (
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/5 pt-4">
                    <div>
                      <label className="text-gray-400 text-xs block mb-1">Nome da IA Filha</label>
                      <input
                        type="text"
                        value={form.childAIName}
                        onChange={(e) => update("childAIName", e.target.value)}
                        placeholder={`Ex: ${form.name.split(" ")[0]} AI`}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div>
                      <label className="text-gray-400 text-xs block mb-1">Segmento</label>
                      <input
                        type="text"
                        value={form.childAISegment}
                        onChange={(e) => update("childAISegment", e.target.value)}
                        placeholder="Ex: Academia, Saúde..."
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                )}
              </button>

              <button
                onClick={() => update("generateChildAI", false)}
                className={cn(
                  "w-full p-4 rounded-xl border text-left transition",
                  !form.generateChildAI
                    ? "border-gray-500 bg-gray-500/10"
                    : "border-white/5 hover:border-white/20"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
                    <Brain className="w-5 h-5 text-gray-400" />
                  </div>
                  <div>
                    <div className="text-white font-medium">Não agora — só cadastrar o projeto</div>
                    <p className="text-gray-500 text-sm">A sua IA aprende, mas a IA Filha é criada depois</p>
                  </div>
                </div>
              </button>
            </div>

            {/* Processing state */}
            {(isProcessing || generatingAI) && (
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-purple-400 animate-spin flex-shrink-0" />
                  <div>
                    <div className="text-white text-sm font-medium">
                      {generatingAI ? "Configurando assistente especializado..." : "Indexando conhecimento..."}
                    </div>
                    <div className="text-gray-400 text-xs mt-0.5">
                      {generatingAI
                        ? "Analisando contexto, gerando prompt base e FAQ..."
                        : "Processando documentos e criando embeddings..."}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/5">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1) as Step)}
            disabled={step === 1}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          <div className="flex gap-1.5">
            {steps.map((s) => (
              <div key={s.id} className={cn(
                "h-1.5 rounded-full transition-all",
                step === s.id ? "w-6 bg-purple-500" :
                step > s.id ? "w-1.5 bg-green-500" : "w-1.5 bg-white/10"
              )} />
            ))}
          </div>

          {step < 5 ? (
            <button
              onClick={() => setStep((s) => Math.min(5, s + 1) as Step)}
              disabled={!canProceed()}
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-40"
            >
              Próximo <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={isProcessing || generatingAI}
              className="flex items-center gap-2 nexus-gradient text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition disabled:opacity-70"
            >
              {isProcessing || generatingAI ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Processando...</>
              ) : (
                <><Zap className="w-4 h-4" /> Concluir e Ativar</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
