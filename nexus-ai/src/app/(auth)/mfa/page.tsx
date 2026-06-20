"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2, Shield } from "lucide-react";
import { toast } from "sonner";
import { getPostLoginPath } from "@/lib/security/host-portal";

export default function MfaPage() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const portal = session?.loginPortal ?? "admin";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      if (!res.ok) {
        toast.error("Código inválido. Tente novamente.");
        return;
      }

      await update({ mfaVerified: true });
      router.push(getPostLoginPath(portal, true));
    } catch {
      toast.error("Erro ao verificar MFA.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080810] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#0d0d14] border border-white/10 rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-8 h-8 text-purple-400" />
          <div>
            <h1 className="text-xl font-bold text-white">Verificação em 2 fatores</h1>
            <p className="text-sm text-gray-400">Informe o código do autenticador</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white text-center text-2xl tracking-[0.5em] font-mono"
            placeholder="000000"
            required
          />
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-lg py-3 font-medium flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Confirmar
          </button>
        </form>
      </div>
    </div>
  );
}
