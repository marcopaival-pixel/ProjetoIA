"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  UserPlus,
  Trash2,
  Loader2,
  Shield,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { ROLE_LABELS } from "@/lib/permissions";
import type { MemberRole } from "@prisma/client";

type Member = {
  id: string;
  userId: string;
  role: MemberRole;
  roleLabel: string;
  name: string | null;
  email: string | null;
  joinedAt: string;
};

const ROLE_OPTIONS: { value: MemberRole; label: string }[] = [
  { value: "ADMIN", label: ROLE_LABELS.ADMIN },
  { value: "MEMBER", label: ROLE_LABELS.MEMBER },
  { value: "VIEWER", label: ROLE_LABELS.VIEWER },
];

export function TeamPanel() {
  const { can } = useChildrenAi();
  const [members, setMembers] = useState<Member[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("MEMBER");
  const [inviting, setInviting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/team");
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members);
        setCurrentUserId(data.currentUserId);
      }
    } catch {
      toast.error("Erro ao carregar equipe.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const invite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Membro adicionado à equipe!");
      setInviteEmail("");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao convidar.");
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (memberId: string, role: MemberRole) => {
    try {
      const res = await fetch(`/api/team/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error("Erro ao alterar papel");
      toast.success("Papel atualizado.");
      load();
    } catch {
      toast.error("Erro ao alterar papel.");
    }
  };

  const removeMember = async (memberId: string) => {
    if (!confirm("Remover este membro da equipe?")) return;
    try {
      const res = await fetch(`/api/team/${memberId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Membro removido.");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao remover.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {can("team:write") && (
        <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-purple-400" />
            Convidar membro
          </h3>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="email@empresa.com"
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500/50"
              />
            </div>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as MemberRole)}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value} className="bg-[#1a1a2e]">
                  {r.label}
                </option>
              ))}
            </select>
            <button
              onClick={invite}
              disabled={inviting || !inviteEmail.trim()}
              className="nexus-gradient text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 flex items-center gap-2"
            >
              {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              Adicionar
            </button>
          </div>
          <p className="text-gray-500 text-xs mt-2">
            O usuário precisa ter uma conta na plataforma para ser adicionado.
          </p>
        </div>
      )}

      <div className="bg-[#0d0d14] border border-white/5 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-white/5">
          <h3 className="text-white font-semibold flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            Membros da equipe ({members.length})
          </h3>
        </div>
        <div className="divide-y divide-white/5">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-4 p-4 hover:bg-white/2 transition">
              <div className="w-10 h-10 rounded-full bg-purple-600/30 flex items-center justify-center text-purple-300 font-bold flex-shrink-0">
                {member.name?.[0]?.toUpperCase() ?? member.email?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">
                  {member.name ?? "Sem nome"}
                  {member.userId === currentUserId && (
                    <span className="text-gray-500 text-xs ml-2">(você)</span>
                  )}
                </p>
                <p className="text-gray-500 text-sm truncate">{member.email}</p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {member.role === "OWNER" ? (
                  <span className="flex items-center gap-1.5 text-xs bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-full">
                    <Shield className="w-3 h-3" />
                    {ROLE_LABELS.OWNER}
                  </span>
                ) : can("team:write") ? (
                  <select
                    value={member.role}
                    onChange={(e) => changeRole(member.id, e.target.value as MemberRole)}
                    className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-white text-xs"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value} className="bg-[#1a1a2e]">
                        {r.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-gray-400 text-xs">{member.roleLabel}</span>
                )}
                {can("team:write") && member.role !== "OWNER" && member.userId !== currentUserId && (
                  <button
                    onClick={() => removeMember(member.id)}
                    className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
