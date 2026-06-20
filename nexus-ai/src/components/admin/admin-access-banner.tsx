"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, Wrench, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function AdminAccessBanner() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [ending, setEnding] = useState(false);

  const adminAccess = session?.adminAccess;
  if (!adminAccess) return null;

  const isViewMode = adminAccess.mode === "VIEW";

  const handleEndAccess = async () => {
    setEnding(true);
    try {
      const res = await fetch("/api/admin/access/end", { method: "POST" });
      if (!res.ok) throw new Error("Falha ao encerrar acesso");

      await update({ adminAccessSessionId: null });
      toast.success("Acesso administrativo encerrado");
      router.push("/admin/admin-access");
    } catch {
      toast.error("Não foi possível encerrar o acesso");
    } finally {
      setEnding(false);
    }
  };

  return (
    <div
      data-testid="admin-access-banner"
      className={
        isViewMode
          ? "bg-amber-500/15 border-b border-amber-500/30 px-4 py-3"
          : "bg-orange-500/15 border-b border-orange-500/30 px-4 py-3"
      }
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={
              isViewMode
                ? "mt-0.5 p-1.5 rounded-lg bg-amber-500/20"
                : "mt-0.5 p-1.5 rounded-lg bg-orange-500/20"
            }
          >
            {isViewMode ? (
              <Eye className="w-4 h-4 text-amber-300" />
            ) : (
              <Wrench className="w-4 h-4 text-orange-300" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">
              Você está acessando o ambiente do cliente{" "}
              <span className="text-amber-200">{adminAccess.organizationName}</span> como Super
              Administrador.
            </p>
            <p className="text-xs text-gray-300 mt-0.5 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {isViewMode
                ? "Modo visualização — alterações bloqueadas. Todas as ações ficam registradas em auditoria."
                : "Modo manutenção — alterações permitidas. Todas as ações ficam registradas em auditoria."}
            </p>
          </div>
        </div>
        <button
          onClick={handleEndAccess}
          disabled={ending}
          className="shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm transition disabled:opacity-50"
        >
          <X className="w-4 h-4" />
          Encerrar Acesso
        </button>
      </div>
    </div>
  );
}
