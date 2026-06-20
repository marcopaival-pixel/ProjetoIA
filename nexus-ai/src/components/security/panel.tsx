"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Shield,
  Activity,
  Database,
  FileText,
  Users,
  GraduationCap,
  Loader2,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { ROLE_LABELS } from "@/lib/permissions";
import type { MemberRole } from "@prisma/client";

type AuditItem = {
  id: string;
  type: string;
  action: string;
  detail: string;
  timestamp: string;
};

type SecurityData = {
  summary: {
    totalLogs: number;
    knowledgeChanges: number;
    documentsProcessed: number;
    activeMembers: number;
    trainingsCompleted: number;
  };
  auditTrail: AuditItem[];
  activeUsers: {
    id: string;
    name: string | null;
    email: string | null;
    role: MemberRole;
    isActive: boolean;
    joinedAt: string;
  }[];
};

const typeIcons: Record<string, React.ReactNode> = {
  usage: <Activity className="w-3.5 h-3.5 text-blue-400" />,
  memory: <Database className="w-3.5 h-3.5 text-purple-400" />,
  document: <FileText className="w-3.5 h-3.5 text-green-400" />,
};

export function SecurityPanel() {
  const { activeChildAI, can } = useChildrenAi();
  const [data, setData] = useState<SecurityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ days: String(days) });
      if (activeChildAI) params.set("childAIId", activeChildAI.id);
      const res = await fetch(`/api/security?${params}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [activeChildAI?.id, days]);

  useEffect(() => {
    if (can("security:read")) load();
  }, [load, can]);

  if (!can("security:read")) {
    return (
      <div className="text-center py-16">
        <Shield className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Você não tem permissão para acessar segurança.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Segurança e Auditoria</h2>
          <p className="text-gray-400 mt-1">
            Logs, alterações e atividade{activeChildAI ? ` de ${activeChildAI.name}` : ""}
          </p>
        </div>
        <div className="flex gap-1 bg-white/5 rounded-lg p-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-md transition",
                days === d ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Logs de uso", value: data.summary.totalLogs, icon: Activity, color: "text-blue-400" },
          { label: "Alterações memória", value: data.summary.knowledgeChanges, icon: Database, color: "text-purple-400" },
          { label: "Documentos", value: data.summary.documentsProcessed, icon: FileText, color: "text-green-400" },
          { label: "Membros", value: data.summary.activeMembers, icon: Users, color: "text-cyan-400" },
          { label: "Treinamentos", value: data.summary.trainingsCompleted, icon: GraduationCap, color: "text-amber-400" },
        ].map((s) => (
          <div key={s.label} className="bg-[#0d0d14] border border-white/5 rounded-xl p-4">
            <s.icon className={cn("w-4 h-4 mb-2", s.color)} />
            <div className="text-xl font-bold text-white">{s.value}</div>
            <div className="text-gray-500 text-xs">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-400" />
            Auditoria recente
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {data.auditTrail.length === 0 ? (
              <p className="text-gray-500 text-sm">Nenhuma atividade registrada.</p>
            ) : (
              data.auditTrail.map((item) => (
                <div key={item.id} className="flex items-start gap-3 p-3 bg-white/3 rounded-lg">
                  <div className="mt-0.5">{typeIcons[item.type] ?? typeIcons.usage}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">{item.action}</p>
                    <p className="text-gray-500 text-xs truncate">{item.detail}</p>
                  </div>
                  <span className="text-gray-600 text-xs flex-shrink-0">
                    {new Date(item.timestamp).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            Usuários da equipe
          </h3>
          <div className="space-y-2">
            {data.activeUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-white/3 rounded-lg">
                <div className="min-w-0">
                  <p className="text-white text-sm font-medium truncate">{user.name ?? user.email}</p>
                  <p className="text-gray-500 text-xs">{ROLE_LABELS[user.role]}</p>
                </div>
                <span
                  className={cn(
                    "text-xs px-2 py-0.5 rounded-full",
                    user.isActive ? "bg-green-500/10 text-green-400" : "bg-gray-500/10 text-gray-500"
                  )}
                >
                  {user.isActive ? "Ativo" : "Inativo"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
