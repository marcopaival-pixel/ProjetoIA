"use client";

import { useState } from "react";
import {
  Search, Plus, MoreVertical, CheckCircle, Clock,
  Ban, Eye, Settings, Trash2, Filter, Download,
  User, ChevronUp, ChevronDown, Shield, UserCircle
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

const mockUsers = [
  { id: "1", name: "João Silva", email: "joao@fitlife.com", role: "ADMIN", status: "active", createdAt: "2024-01-10", isSuperAdmin: false },
  { id: "2", name: "Maria Santos", email: "maria@saudeplus.com", role: "OWNER", status: "active", createdAt: "2024-01-22", isSuperAdmin: false },
  { id: "3", name: "Admin Global", email: "admin@nexus.ai", role: "OWNER", status: "active", createdAt: "2023-12-01", isSuperAdmin: true },
  { id: "4", name: "Ana Oliveira", email: "ana@imoveisprime.com", role: "MEMBER", status: "active", createdAt: "2024-02-14", isSuperAdmin: false },
  { id: "5", name: "Pedro Costa", email: "pedro@support.com", role: "VIEWER", status: "inactive", createdAt: "2024-06-01", isSuperAdmin: false },
  { id: "6", name: "Lucia Mendes", email: "lucia@demo.com", role: "MEMBER", status: "pending", createdAt: "2024-03-12", isSuperAdmin: false },
];

const roleBadge: Record<string, string> = {
  OWNER: "bg-purple-500/20 text-purple-400",
  ADMIN: "bg-blue-500/20 text-blue-400",
  MEMBER: "bg-gray-500/20 text-gray-400",
  VIEWER: "bg-yellow-500/20 text-yellow-400",
};

const statusBadge: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
  active: { cls: "text-green-400", icon: <CheckCircle className="w-3.5 h-3.5" />, label: "Ativo" },
  pending: { cls: "text-yellow-400", icon: <Clock className="w-3.5 h-3.5" />, label: "Pendente" },
  inactive: { cls: "text-gray-500", icon: <Ban className="w-3.5 h-3.5" />, label: "Inativo" },
};

export function UsersTable() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [sortField, setSortField] = useState<string>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const filtered = mockUsers
    .filter((u) =>
      (roleFilter === "ALL" || u.role === roleFilter) &&
      (u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const v = sortDir === "asc" ? 1 : -1;
      if (sortField === "name") return a.name.localeCompare(b.name) * v;
      if (sortField === "email") return a.email.localeCompare(b.email) * v;
      if (sortField === "createdAt") return a.createdAt.localeCompare(b.createdAt) * v;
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
          <h2 className="text-2xl font-bold text-white">Usuários</h2>
          <p className="text-gray-400 mt-1">{filtered.length} de {mockUsers.length} usuários</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-2 rounded-xl text-sm transition">
            <Download className="w-4 h-4" />
            Exportar
          </button>
          <button className="flex items-center gap-2 nexus-gradient text-white px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition">
            <Plus className="w-4 h-4" />
            Novo Usuário
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou e-mail..."
            className="w-full bg-[#0d0d14] border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
        </div>
        <div className="flex gap-1">
          {["ALL", "OWNER", "ADMIN", "MEMBER", "VIEWER"].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-lg transition",
                roleFilter === r ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
              )}
            >
              {r === "ALL" ? "Todos" : r}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#0d0d14] border border-white/5 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              {[
                { key: "name", label: "Usuário" },
                { key: "role", label: "Permissão" },
                { key: "status", label: "Status" },
                { key: "createdAt", label: "Data de Cadastro" },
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
            {filtered.map((user) => {
              const status = statusBadge[user.status];
              return (
                <tr key={user.id} className="hover:bg-white/2 transition group">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                        <UserCircle className="w-5 h-5 text-blue-400" />
                      </div>
                      <div>
                        <div className="text-white text-sm font-medium flex items-center gap-2">
                          {user.name}
                          {user.isSuperAdmin && (
                            <div title="Super Admin">
                              <Shield className="w-3.5 h-3.5 text-purple-500" />
                            </div>
                          )}
                        </div>
                        <div className="text-gray-600 text-xs">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", roleBadge[user.role])}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn("flex items-center gap-1.5 text-xs", status.cls)}>
                      {status.icon}
                      {status.label}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500 text-sm">{formatDate(user.createdAt)}</td>
                  <td className="px-5 py-3.5">
                    <div className="relative flex justify-end">
                      <button
                        onClick={() => setOpenMenu(openMenu === user.id ? null : user.id)}
                        className="p-1.5 text-gray-600 hover:text-white hover:bg-white/5 rounded-lg transition opacity-0 group-hover:opacity-100"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {openMenu === user.id && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
                          <div className="absolute right-0 top-8 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1 w-44">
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
      </div>
    </div>
  );
}
