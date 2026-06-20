"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Beaker,
  CheckCircle2,
  Loader2,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { AVATAR_PRESETS } from "@/lib/child-ai-library/avatars";
import { PERSONALITY_PRESETS } from "@/lib/child-ai-library/personalities";

type PackageOption = {
  id: string;
  name: string;
  segment: string | null;
  accessLevel: string;
  versions: { versionTag: string }[];
};

type Specialization = {
  id: string;
  name: string;
  slug: string;
  segment: string;
  description: string;
  status: "DRAFT" | "READY" | "PUBLISHED" | "ARCHIVED";
  avatarPresetId: string | null;
  personalityPresetId: string | null;
  knowledgePackageId: string | null;
  primaryColor: string;
  publishedAt: string | null;
  knowledgePackage: { id: string; name: string; segment: string | null } | null;
  publishedTemplate: { id: string; slug: string; installs: number } | null;
};

const STATUS_LABELS = {
  DRAFT: { label: "Rascunho", className: "bg-slate-500/10 text-slate-400 border-slate-600" },
  READY: { label: "Pronta para venda", className: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
  PUBLISHED: { label: "Publicada", className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  ARCHIVED: { label: "Arquivada", className: "bg-red-500/10 text-red-400 border-red-500/30" },
};

export default function SpecializationsLabPage() {
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    segment: "",
    description: "",
    avatarPresetId: "sphere-indigo",
    personalityPresetId: "professional",
    knowledgePackageId: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/specializations");
      if (!res.ok) throw new Error("Falha ao carregar laboratório.");
      const data = await res.json();
      setSpecializations(data.specializations ?? []);
      setPackages(data.packages ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    if (!form.name || !form.segment || !form.description) {
      toast.error("Preencha nome, segmento e descrição.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/specializations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          knowledgePackageId: form.knowledgePackageId || null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Erro ao criar.");
      toast.success("Especialização criada!");
      setShowForm(false);
      setForm({
        name: "",
        segment: "",
        description: "",
        avatarPresetId: "sphere-indigo",
        personalityPresetId: "professional",
        knowledgePackageId: "",
      });
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao criar.");
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (id: string, action: "ready" | "publish" | "archive") => {
    setActionId(id);
    try {
      const res = await fetch(`/api/admin/specializations/${id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha na ação.");

      if (action === "publish") {
        toast.success("Publicada! Template disponível na loja de IAs Filhas.");
      } else if (action === "ready") {
        toast.success("Marcada como pronta para venda.");
      } else {
        toast.success("Especialização arquivada.");
      }
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro.");
    } finally {
      setActionId(null);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir esta especialização?")) return;
    try {
      const res = await fetch(`/api/admin/specializations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Erro ao excluir.");
      toast.success("Excluída.");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao excluir.");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6 bg-[#030712] min-h-screen">
      <Link href="/admin/nexus">
        <Button variant="ghost" size="sm" className="text-slate-400 hover:text-slate-200 -ml-3">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
      </Link>

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-100 flex items-center gap-3">
            <Beaker className="h-8 w-8 text-violet-500" />
            Laboratório de Especializações
          </h2>
          <p className="text-slate-400 mt-1">
            A ATHENAS cria templates oficiais de IA Filha vinculados ao Global Memory.
          </p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-violet-600 hover:bg-violet-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Nova Especialização
        </Button>
      </div>

      {showForm && (
        <Card className="bg-slate-900/50 border-violet-500/20">
          <CardHeader>
            <CardTitle className="text-slate-200">Nova Especialização</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <input
                placeholder="Nome (ex: Academia Premium)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200"
              />
              <input
                placeholder="Segmento (ex: Academia)"
                value={form.segment}
                onChange={(e) => setForm({ ...form, segment: e.target.value })}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200"
              />
            </div>
            <textarea
              placeholder="Descrição da especialização..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 resize-none"
            />
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-slate-500 block mb-1">Avatar</label>
                <select
                  value={form.avatarPresetId}
                  onChange={(e) => setForm({ ...form, avatarPresetId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200"
                >
                  {AVATAR_PRESETS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.icon} {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Personalidade</label>
                <select
                  value={form.personalityPresetId}
                  onChange={(e) => setForm({ ...form, personalityPresetId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200"
                >
                  {PERSONALITY_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Pacote Base (Global Memory)</label>
                <select
                  value={form.knowledgePackageId}
                  onChange={(e) => setForm({ ...form, knowledgePackageId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200"
                >
                  <option value="">Sem pacote</option>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name}
                      {pkg.versions[0] ? ` (${pkg.versions[0].versionTag})` : " (sem versão pub.)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button onClick={create} disabled={saving} className="bg-violet-600 hover:bg-violet-700">
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Criar rascunho
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-10 w-10 text-violet-400 animate-spin" />
        </div>
      ) : specializations.length === 0 ? (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="py-12 text-center text-slate-500">
            Nenhuma especialização criada. Comece com &quot;Nova Especialização&quot;.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {specializations.map((spec) => {
            const avatar = AVATAR_PRESETS.find((a) => a.id === spec.avatarPresetId);
            const personality = PERSONALITY_PRESETS.find((p) => p.id === spec.personalityPresetId);
            const status = STATUS_LABELS[spec.status];

            return (
              <Card key={spec.id} className="bg-slate-900/50 border-slate-800">
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex gap-4 min-w-0">
                      <div
                        className="h-14 w-14 rounded-xl flex items-center justify-center text-2xl shrink-0 border border-slate-700"
                        style={{ backgroundColor: `${spec.primaryColor}20` }}
                      >
                        {avatar?.icon ?? "✨"}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-bold text-slate-100">{spec.name}</h3>
                          <Badge variant="outline" className={cn("border", status.className)}>
                            {status.label}
                          </Badge>
                          {spec.status === "PUBLISHED" && (
                            <Badge className="bg-violet-500/10 text-violet-300 border-violet-500/30">
                              <Sparkles className="h-3 w-3 mr-1" />
                              Template oficial
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-400 mt-1">{spec.segment}</p>
                        <p className="text-sm text-slate-500 mt-2 line-clamp-2">{spec.description}</p>
                        <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-500">
                          <span>Avatar: {avatar?.label ?? "—"}</span>
                          <span>Personalidade: {personality?.label ?? "—"}</span>
                          <span>Pacote: {spec.knowledgePackage?.name ?? "Nenhum"}</span>
                          {spec.publishedTemplate && (
                            <span>{spec.publishedTemplate.installs} instalações</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {spec.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actionId === spec.id}
                          onClick={() => runAction(spec.id, "ready")}
                          className="border-amber-500/30 text-amber-400"
                        >
                          {actionId === spec.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                          )}
                          Marcar pronta
                        </Button>
                      )}
                      {(spec.status === "READY" || spec.status === "PUBLISHED") && (
                        <Button
                          size="sm"
                          disabled={actionId === spec.id}
                          onClick={() => runAction(spec.id, "publish")}
                          className="bg-emerald-600 hover:bg-emerald-700"
                        >
                          {actionId === spec.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Rocket className="h-3 w-3 mr-1" />
                          )}
                          {spec.status === "PUBLISHED" ? "Republicar" : "Publicar na loja"}
                        </Button>
                      )}
                      {spec.status !== "ARCHIVED" && spec.status !== "DRAFT" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={actionId === spec.id}
                          onClick={() => runAction(spec.id, "archive")}
                          className="text-slate-400"
                        >
                          Arquivar
                        </Button>
                      )}
                      {spec.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => remove(spec.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                      {spec.status === "PUBLISHED" && (
                        <Link href="/dashboard/child-ai-library">
                          <Button size="sm" variant="outline" className="border-slate-700 text-slate-300">
                            Ver loja
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
