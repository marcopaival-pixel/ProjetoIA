"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Search,
  Building2,
  Eye,
  Wrench,
  Loader2,
  Shield,
  Clock,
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

export function AdminAccessPanel() {
  const router = useRouter();
  const { update } = useSession();
  const [organizations, setOrganizations] = useState<OrganizationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [startingId, setStartingId] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<"VIEW" | "MAINTENANCE">("VIEW");
  const [maintenanceReason, setMaintenanceReason] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/admin/organizations");
        if (!res.ok) throw new Error("Falha ao carregar clientes");
        const data = await res.json();
        setOrganizations(data.organizations ?? []);
      } catch {
        toast.error("Erro ao carregar lista de clientes");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = organizations.filter(
    (org) =>
      org.name.toLowerCase().includes(search.toLowerCase()) ||
      org.owner.toLowerCase().includes(search.toLowerCase()) ||
      org.slug.toLowerCase().includes(search.toLowerCase())
  );

  const startAccess = async (organizationId: string, mode: "VIEW" | "MAINTENANCE") => {
    if (mode === "MAINTENANCE" && maintenanceReason.trim().length < 10) {
      toast.error("Informe o motivo da manutenção (mínimo 10 caracteres)");
      return;
    }

    setStartingId(organizationId);
    try {
      const res = await fetch("/api/admin/access/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          mode,
          ...(mode === "MAINTENANCE" ? { reason: maintenanceReason.trim() } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao iniciar acesso");

      await update({ adminAccessSessionId: data.sessionId });
      toast.success(
        mode === "VIEW"
          ? `Visualizando ${data.organizationName}`
          : `Modo manutenção: ${data.organizationName}`
      );
      router.push("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao acessar cliente");
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-red-500/15">
            <Shield className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Acesso Administrativo</h2>
            <p className="text-gray-400 mt-1">
              Entre no ambiente de um cliente com auditoria completa. O Super Administrador nunca
              utiliza o painel de cliente como usuário comum.
            </p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <button
          data-testid="admin-access-mode-view"
          onClick={() => setSelectedMode("VIEW")}
          className={cn(
            "text-left p-4 rounded-xl border transition",
            selectedMode === "VIEW"
              ? "border-amber-500/40 bg-amber-500/10"
              : "border-white/5 bg-[#0d0d14] hover:border-white/10"
          )}
        >
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-4 h-4 text-amber-400" />
            <span className="text-white font-medium">Visualizar como Cliente</span>
          </div>
          <p className="text-sm text-gray-400">
            Ver configurações, permissões, dashboards, IAs Filhas e integrações sem alterar nada.
          </p>
        </button>
        <button
          data-testid="admin-access-mode-maintenance"
          onClick={() => setSelectedMode("MAINTENANCE")}
          className={cn(
            "text-left p-4 rounded-xl border transition",
            selectedMode === "MAINTENANCE"
              ? "border-orange-500/40 bg-orange-500/10"
              : "border-white/5 bg-[#0d0d14] hover:border-white/10"
          )}
        >
          <div className="flex items-center gap-2 mb-2">
            <Wrench className="w-4 h-4 text-orange-400" />
            <span className="text-white font-medium">Modo Manutenção</span>
          </div>
          <p className="text-sm text-gray-400">
            Corrigir erros, ajustar configurações, permissões, integrações e restaurar dados.
          </p>
        </button>
      </div>

      {selectedMode === "MAINTENANCE" && (
        <div className="max-w-xl">
          <label className="block text-sm text-gray-400 mb-2">
            Motivo da manutenção <span className="text-orange-400">*</span>
          </label>
          <textarea
            data-testid="maintenance-reason"
            value={maintenanceReason}
            onChange={(e) => setMaintenanceReason(e.target.value)}
            placeholder="Ex.: Corrigir integração WhatsApp desconectada após atualização..."
            rows={3}
            className="w-full bg-[#0d0d14] border border-orange-500/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm resize-none"
          />
          <p className="text-xs text-gray-600 mt-1">Mínimo 10 caracteres. Fica registrado na auditoria.</p>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar cliente..."
          className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Carregando clientes...
        </div>
      ) : (
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                {["Cliente", "Plano", "Responsável", "IAs", "Criação", "Ação"].map((label) => (
                  <th
                    key={label}
                    className="text-left text-xs text-gray-500 font-medium px-5 py-3"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((org) => (
                <tr key={org.id} className="hover:bg-white/2 transition">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <div className="text-white text-sm font-medium">{org.name}</div>
                        <div className="text-gray-600 text-xs">/{org.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-full font-medium",
                        planBadge[org.plan] ?? planBadge.STARTER
                      )}
                    >
                      {org.plan}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-300 text-sm">{org.owner}</td>
                  <td className="px-5 py-3.5 text-gray-300 text-sm">{org.childAIs}</td>
                  <td className="px-5 py-3.5 text-gray-500 text-sm">
                    {formatDate(org.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => startAccess(org.id, selectedMode)}
                      disabled={startingId === org.id || org.status === "inactive"}
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50",
                        selectedMode === "VIEW"
                          ? "bg-amber-500/20 text-amber-300 hover:bg-amber-500/30"
                          : "bg-orange-500/20 text-orange-300 hover:bg-orange-500/30"
                      )}
                    >
                      {startingId === org.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : selectedMode === "VIEW" ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <Wrench className="w-4 h-4" />
                      )}
                      Acessar Painel
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-gray-500 text-sm">
              Nenhum cliente encontrado.
            </div>
          )}
        </div>
      )}

      <div className="flex items-start gap-2 text-xs text-gray-500 bg-white/3 border border-white/5 rounded-xl p-4">
        <Clock className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          Todas as sessões registram administrador, cliente, data/hora, IP, duração e alterações
          realizadas no histórico de acessos e na auditoria.
        </p>
      </div>
    </div>
  );
}
