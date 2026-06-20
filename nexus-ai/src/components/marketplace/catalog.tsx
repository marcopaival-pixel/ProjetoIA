"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Download,
  Loader2,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import type { ChildAILibraryTemplate } from "@/lib/child-ai-library/types";

type MarketplaceTemplate = ChildAILibraryTemplate & { isFromLab?: boolean };

type CatalogData = {
  templates: MarketplaceTemplate[];
  categories: string[];
  installedTemplateIds: string[];
  summary: { total: number; featured: number; fromLab: number; free: number };
  plan: { maxChildAIs: number; currentChildAIs: number; canInstall: boolean };
};

type FilterMode = "all" | "popular" | "new" | "lab";

export function MarketplaceCatalog() {
  const router = useRouter();
  const { refreshAIs, can } = useChildrenAi();
  const canCreate = can("ai:create");
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [installing, setInstalling] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (category !== "Todos") params.set("category", category);
      const res = await fetch(`/api/marketplace?${params}`);
      if (!res.ok) throw new Error("Falha ao carregar marketplace.");
      setCatalog(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const filtered = useMemo(() => {
    if (!catalog) return [];
    let results = catalog.templates;
    if (filterMode === "popular") results = results.filter((t) => t.isPopular);
    if (filterMode === "new") results = results.filter((t) => t.isNew);
    if (filterMode === "lab") results = results.filter((t) => t.isFromLab);
    return results;
  }, [catalog, filterMode]);

  const handleInstall = async (template: MarketplaceTemplate) => {
    if (!canCreate) {
      toast.error("Sem permissão para instalar IAs Filhas.");
      return;
    }
    if (!catalog?.plan.canInstall) {
      toast.error("Limite de IAs Filhas do plano atingido.");
      return;
    }

    setInstalling(template.id);
    try {
      const res = await fetch("/api/marketplace/install", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: template.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao instalar");

      toast.success(`${template.name} instalada com sucesso!`);
      await refreshAIs();
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao instalar.");
    } finally {
      setInstalling(null);
    }
  };

  const isInstalled = (templateId: string) =>
    catalog?.installedTemplateIds.includes(templateId) ?? false;

  return (
    <div className="space-y-6" data-testid="trained-ai-library">
      <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-indigo-500/10 via-[#0d0d14] to-purple-500/5 p-6 sm:p-8">
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-indigo-400 text-sm font-medium mb-2">
            <ShoppingBag className="w-4 h-4" />
            Marketplace Athenas
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Loja de IAs Filhas</h1>
          <p className="text-gray-400 max-w-2xl text-sm sm:text-base">
            Instale especializações oficiais treinadas pela ATHENAS — incluindo modelos do Laboratório
            vinculados ao Global Memory.
          </p>
          {catalog && (
            <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
              <span>{catalog.summary.total} modelos</span>
              <span>{catalog.summary.fromLab} do Laboratório</span>
              <span>
                Plano: {catalog.plan.currentChildAIs}/{catalog.plan.maxChildAIs} IAs
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar especializações..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(
            [
              ["all", "Todos"],
              ["popular", "Populares"],
              ["new", "Novos"],
              ["lab", "Laboratório"],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              onClick={() => setFilterMode(mode)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                filterMode === mode ? "bg-indigo-600 text-white" : "bg-white/5 text-gray-400"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {catalog && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {catalog.categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition shrink-0",
                category === cat
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                  : "bg-white/5 text-gray-400 border border-transparent"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading && !catalog ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-[#0d0d14] border border-white/5 rounded-2xl text-gray-400">
          Nenhum modelo encontrado.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((template) => {
            const installed = isInstalled(template.id);
            const busy = installing === template.id;

            return (
              <div
                key={template.id}
                data-testid={`marketplace-template-${template.id}`}
                className="bg-[#0d0d14] border border-white/5 rounded-2xl overflow-hidden hover:border-indigo-500/30 transition"
              >
                <div
                  className="h-28 flex items-center justify-center text-4xl relative"
                  style={{ background: `linear-gradient(135deg, ${template.color}30, ${template.accentColor}15)` }}
                >
                  {template.icon}
                  {template.isFromLab && (
                    <span className="absolute top-2 left-2 text-[10px] bg-violet-500 text-white font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" /> Lab
                    </span>
                  )}
                  {template.isPopular && (
                    <span className="absolute top-2 right-2 text-[10px] bg-yellow-500 text-black font-bold px-2 py-0.5 rounded-full">
                      Popular
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-white font-semibold">{template.name}</h3>
                      <p className="text-xs text-gray-500">{template.segment}</p>
                    </div>
                    <div className="flex items-center gap-1 text-yellow-400 text-xs shrink-0">
                      <Star className="w-3 h-3 fill-current" />
                      {template.rating.toFixed(1)}
                    </div>
                  </div>

                  <p className="text-sm text-gray-400 line-clamp-2">{template.description}</p>

                  <div className="flex flex-wrap gap-1">
                    {template.features.slice(0, 3).map((f) => (
                      <span key={f} className="text-[10px] bg-white/5 text-gray-500 px-2 py-0.5 rounded-full">
                        {f}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <TrendingUp className="w-3 h-3" />
                    {template.installs.toLocaleString("pt-BR")} instalações
                    {template.isFree !== false && (
                      <span className="text-emerald-400 ml-auto">Grátis</span>
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => !installed && handleInstall(template)}
                      disabled={busy || installed || !canCreate}
                      className={cn(
                        "flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition",
                        installed
                          ? "bg-green-500/20 text-green-400 cursor-default"
                          : "nexus-gradient text-white hover:opacity-90 disabled:opacity-60"
                      )}
                    >
                      {installed ? (
                        <>
                          <CheckCircle className="w-4 h-4" /> Instalada
                        </>
                      ) : busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Download className="w-4 h-4" /> Instalar
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => router.push(`/dashboard/child-ai-library/create/${template.id}`)}
                      className="px-3 py-2 rounded-lg border border-white/10 text-gray-400 hover:text-white hover:border-indigo-500/30 transition"
                      title="Personalizar antes de instalar"
                    >
                      <Wand2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-xs text-gray-600">
        Prefere o fluxo guiado?{" "}
        <Link href="/dashboard/child-ai-library" className="text-indigo-400 hover:underline">
          Abrir biblioteca completa
        </Link>
      </p>
    </div>
  );
}
