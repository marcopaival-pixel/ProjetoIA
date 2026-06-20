"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search, Plus, MoreVertical, CheckCircle, Clock,
  Ban, Eye, Settings, Trash2, Download,
  Building2, ChevronUp, ChevronDown, Loader2, Shield,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { toast } from "sonner";

type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  members: number;
  childAIs: number;
  status: string;
  createdAt: string;
  owner: string;
};

const planBadge: Record<string, string> = {
  ENTERPRISE: "bg-purple-500/20 text-purple-400",
  PROFESSIONAL: "bg-blue-500/20 text-blue-400",
  STARTER: "bg-gray-500/20 text-gray-400",
  UNLIMITED: "bg-yellow-500/20 text-yellow-400",
};

const statusBadge: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  active: { cls: "text-green-400", icon: <CheckCircle className="w-3.5 h-3.5" />, label: "Ativo" },
  trial: { cls: "text-yellow-400", icon: <Clock className="w-3.5 h-3.5" />, label: "Trial" },
  inactive: { cls: "text-gray-500", icon: <Ban className="w-3.5 h-3.5" />, label: "Inativo" },
};

export function OrganizationsTable() {
  const [organizations, setOrganizations] = useState<OrganizationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [sortField, setSortField] = useState<string>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    const load = async () => {
      try {
        const params = new URLSearchParams();
        if (planFilter !== "ALL") params.set("plan", planFilter);
        if (search) params.set("search", search);

        const res = await fetch(`/api/admin/organizations?${params.toString()}`);
        if (!res.ok) throw new Error("Falha ao carregar empresas");
        const data = await res.json();
        setOrganizations(data.organizations ?? []);
      } catch {
        toast.error("Erro ao carregar empresas");
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [search, planFilter]);

  const filtered = [...organizations].sort((a, b) => {
    const v = sortDir === "asc" ? 1 : -1;
    if (sortField === "members") return (a.members - b.members) * v;
    if (sortField === "childAIs") return (a.childAIs - b.childAIs) * v;
    if (sortField === "name") return a.name.localeCompare(b.name) * v;
    if (sortField === "createdAt") {
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * v;
    }
    return 0;
  });

  const handleSort = (field: string) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: string }) =>
    sortField === field
      ? sortDir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
      : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Empresas</h2>
          <p className="text-gray-400 mt-1">
            {loading ? "Carregando..." : `${filtered.length} organizações`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/admin-access"
            className="flex items-center gap-2 bg-red-500/15 hover:bg-red-500/25 text-red-300 px-3 py-2 rounded-xl text-sm transition"
          >
            <Shield className="w-4 h-4" />
            Acesso Administrativo
          </Link>
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <Download className="w-4 h-4" />
            Exportar
          </button>
          <button className="flex items-center gap-2 nexus-gradient text-white px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition">
            <Plus className="w-4 h-4" />
            Nova Empresa
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa ou responsável..."
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <div className="flex gap-1">
          {["ALL", "STARTER", "PROFESSIONAL", "ENTERPRISE"].map((p) => (
            <button
              key={p}
              onClick={() => setPlanFilter(p)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                planFilter === p ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {p === "ALL" ? "Todos" : p}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Carregando empresas...
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                {[
                  { key: "name", label: "Empresa" },
                  { key: "plan", label: "Plano" },
                  { key: "members", label: "Membros" },
                  { key: "childAIs", label: "IAs" },
                  { key: "status", label: "Status" },
                  { key: "createdAt", label: "Criação" },
                  { key: "actions", label: "" },
                ].map((col) => (
                  <th
                    key={col.key}
                    onClick={() => col.key !== "actions" && handleSort(col.key)}
                    className={cn(
                      "text-left text-xs text-gray-500 font-medium px-5 py-3",
                      col.key !== "actions" && "cursor-pointer hover:text-white select-none"
                    )}
                  >
                    <span className="flex items-center gap-1">
                      {col.label}
                      <SortIcon field={col.key} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((org) => {
                const status = statusBadge[org.status] ?? statusBadge.active;
                return (
                  <tr key={org.id} className="hover:bg-white/2 transition group">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                          <Building2 className="w-4 h-4 text-purple-400" />
                        </div>
                        <div>
                          <div className="text-white text-sm font-medium">{org.name}</div>
                          <div className="text-gray-600 text-xs">{org.owner} · /{org.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", planBadge[org.plan] ?? planBadge.STARTER)}>
                        {org.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-300 text-sm">{org.members}</td>
                    <td className="px-5 py-3.5 text-gray-300 text-sm">{org.childAIs}</td>
                    <td className="px-5 py-3.5">
                      <span className={cn("flex items-center gap-1.5 text-xs", status.cls)}>
                        {status.icon}
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-sm">{formatDate(org.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="relative flex justify-end">
                        <button
                          onClick={() => setOpenMenu(openMenu === org.id ? null : org.id)}
                          className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {openMenu === org.id && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
                            <div className="absolute right-0 top-8 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1 w-52">
                              <Link
                                href="/admin/admin-access"
                                className="flex items-center gap-2 w-full px-4 py-2.5 text-amber-300 hover:bg-white/5 transition text-sm"
                                onClick={() => setOpenMenu(null)}
                              >
                                <Shield className="w-4 h-4" /> Acessar Painel
                              </Link>
                              <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                                <Eye className="w-4 h-4" /> Ver Detalhes
                              </button>
                              <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                                <Settings className="w-4 h-4" /> Editar
                              </button>
                              <button className="flex items-center gap-2 w-full px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm">
                                <Ban className="w-4 h-4" /> Suspender
                              </button>
                              <div className="border-t border-white/10 my-1" />
                              <button className="flex items-center gap-2 w-full px-4 py-2.5 text-red-400 hover:bg-red-500/5 transition text-sm">
                                <Trash2 className="w-4 h-4" /> Excluir
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {!loading && filtered.length === 0 && (
          <div className="py-12 text-center text-gray-500 text-sm">
            Nenhuma empresa encontrada.
          </div>
        )}
      </div>
    </div>
  );
}
