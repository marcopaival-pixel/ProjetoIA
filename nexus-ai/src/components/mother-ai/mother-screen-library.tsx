"use client";

import { useState } from "react";
import {
  LayoutTemplate,
  Search,
  CloudSun,
  Newspaper,
  Calendar,
  TrendingUp,
  Car,
  ListTodo,
  Mail,
  Camera,
  Dumbbell,
  Wallet,
  ShoppingCart,
  FileBarChart,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MOTHER_SCREEN_LIST, getMotherScreen } from "@/lib/mother-screens/registry";
import { dispatchMotherScreen } from "@/lib/mother-screens/commands";
import { WidgetContainer } from "@/components/widgets/WidgetContainer";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  weather: CloudSun,
  news: Newspaper,
  calendar: Calendar,
  stocks: TrendingUp,
  traffic: Car,
  agenda: ListTodo,
  emails: Mail,
  cameras: Camera,
  academia: Dumbbell,
  financial: Wallet,
  sales: ShoppingCart,
  reports: FileBarChart,
};

export function MotherScreenLibrary() {
  const [query, setQuery] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const filtered = MOTHER_SCREEN_LIST.filter((screen) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      screen.name.toLowerCase().includes(q) ||
      screen.description.toLowerCase().includes(q) ||
      screen.aliases.some((alias) => alias.includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-[#0d0d14] to-indigo-500/5 p-6 sm:p-8">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-cyan-400 text-sm font-medium mb-2">
            <LayoutTemplate className="w-4 h-4" />
            Athenas IA Mãe · Telas Inteligentes
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            Biblioteca de Telas da IA Mãe
          </h1>
          <p className="text-gray-400 max-w-2xl text-sm sm:text-base">
            Catálogo de painéis disponíveis para a IA Mãe exibir por voz ou comando de texto.
            Digite o nome da tela no assistente ou clique em &quot;Abrir tela&quot; para visualizar.
          </p>
          <p className="text-xs text-cyan-400/70 mt-3">
            {MOTHER_SCREEN_LIST.length} telas registradas · Ex.: &quot;clima&quot;, &quot;notícias&quot;, &quot;agenda&quot;, &quot;vendas&quot;
          </p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar tela..."
          className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        />
      </div>

      {previewId ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setPreviewId(null)}
            className="inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200 transition-colors px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para a biblioteca
          </button>
          <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#050b14] min-h-[70vh]">
            <WidgetContainer
              widgetId={previewId}
              data={{ screenId: previewId }}
              fullScreen
              onClose={() => setPreviewId(null)}
            />
          </div>
          <p className="text-center text-xs text-gray-500">
            Pré-visualizando: <span className="text-gray-300">{getMotherScreen(previewId)?.name ?? previewId}</span>
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((screen) => {
            const Icon = ICONS[screen.id] ?? LayoutTemplate;
            return (
              <div
                key={screen.id}
                className="group rounded-2xl border border-white/5 bg-[#0d0d14] p-5 hover:border-cyan-500/30 transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center border border-white/10"
                    style={{ background: `${screen.accentColor}20`, color: screen.accentColor }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-gray-500">
                    {screen.layout}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">{screen.name}</h3>
                <p className="text-sm text-gray-400 mt-1 mb-4 line-clamp-2">{screen.description}</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {screen.aliases.slice(0, 3).map((alias) => (
                    <span
                      key={alias}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-gray-400 border border-white/5"
                    >
                      {alias}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewId(screen.id)}
                    className="flex-1 text-sm py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 transition"
                  >
                    Pré-visualizar
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatchMotherScreen(screen.id, { screenId: screen.id, title: screen.name })}
                    className={cn(
                      "flex-1 text-sm py-2 rounded-lg font-medium transition",
                      "bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/30"
                    )}
                  >
                    Abrir tela
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
