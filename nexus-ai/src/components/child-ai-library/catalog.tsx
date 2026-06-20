"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Filter, Sparkles, Library, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CHILD_AI_LIBRARY_TEMPLATES,
  LIBRARY_CATEGORIES,
} from "@/lib/child-ai-library/templates";
import type { ChildAILibraryTemplate } from "@/lib/child-ai-library/types";
import { TemplatePreviewCard } from "./preview-card";
import { TemplateDetailSheet } from "./template-detail";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { toast } from "sonner";

type FilterMode = "all" | "popular" | "new";

export function ChildAILibraryCatalog() {
  const router = useRouter();
  const { can } = useChildrenAi();
  const canCreate = can("ai:create");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [detailTemplate, setDetailTemplate] = useState<ChildAILibraryTemplate | null>(null);
  const [installedTemplateIds, setInstalledTemplateIds] = useState<string[]>([]);
  const [templates, setTemplates] = useState<ChildAILibraryTemplate[]>(CHILD_AI_LIBRARY_TEMPLATES);

  useEffect(() => {
    fetch("/api/marketplace")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.templates?.length) setTemplates(data.templates);
        if (data?.installedTemplateIds) setInstalledTemplateIds(data.installedTemplateIds);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const searchLower = search.toLowerCase().trim();
    let results = templates.filter((template) => {
      const matchesCategory = category === "Todos" || template.category === category;
      const matchesSearch =
        !searchLower ||
        template.name.toLowerCase().includes(searchLower) ||
        template.segment.toLowerCase().includes(searchLower) ||
        template.description.toLowerCase().includes(searchLower) ||
        template.tags.some((t) => t.includes(searchLower));
      return matchesCategory && matchesSearch;
    });
    if (filterMode === "popular") results = results.filter((t) => t.isPopular);
    if (filterMode === "new") results = results.filter((t) => t.isNew);
    return results;
  }, [search, category, filterMode, templates]);

  const handleSelect = (template: ChildAILibraryTemplate) => {
    if (!canCreate) {
      toast.error("Você não tem permissão para criar IAs Filhas.");
      return;
    }
    router.push(`/dashboard/child-ai-library/create/${template.id}`);
  };

  const isInstalled = (template: ChildAILibraryTemplate) =>
    installedTemplateIds.includes(template.id);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div
        data-testid="trained-ai-library"
        className="relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-purple-500/10 via-[#0d0d14] to-indigo-500/5 p-6 sm:p-8"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-purple-400 text-sm font-medium mb-2">
            <Library className="w-4 h-4" />
            Athenas IA · Modelos Treinados
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            Biblioteca de IAs Filhas
          </h1>
          <p className="text-gray-400 max-w-2xl text-sm sm:text-base">
            Escolha uma IA especializada já treinada pela Athenas IA para criar rapidamente
            sua nova IA Filha com herança da IA Mãe, versionamento e auditoria completa.
          </p>
          <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              {templates.length} modelos disponíveis
            </span>
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-green-400" />
              Atualizações controladas
            </span>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por nome, segmento ou tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          {(["all", "popular", "new"] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilterMode(mode)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition capitalize",
                filterMode === mode ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {mode === "all" ? "Todos" : mode === "popular" ? "Populares" : "Novos"}
            </button>
          ))}
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <Filter className="w-4 h-4 text-gray-500 shrink-0 mt-1.5" />
        {LIBRARY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition shrink-0",
              category === cat
                ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                : "bg-white/5 text-gray-400 hover:text-white border border-transparent"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-[#0d0d14] border border-white/5 rounded-2xl">
          <Search className="w-10 h-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-400">Nenhum modelo encontrado para sua busca.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((template) => (
            <TemplatePreviewCard
              key={template.id}
              template={template}
              onSelect={handleSelect}
              onViewDetails={setDetailTemplate}
              isInstalled={isInstalled(template)}
            />
          ))}
        </div>
      )}

      <TemplateDetailSheet
        template={detailTemplate}
        onClose={() => setDetailTemplate(null)}
        onUseTemplate={(t) => {
          setDetailTemplate(null);
          handleSelect(t);
        }}
        isInstalled={detailTemplate ? isInstalled(detailTemplate) : false}
      />
    </div>
  );
}
