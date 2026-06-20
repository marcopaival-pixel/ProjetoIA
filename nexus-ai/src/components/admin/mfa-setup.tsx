"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2, Shield, QrCode } from "lucide-react";
import { toast } from "sonner";

export function AdminMfaSetup() {
  const { data: session, update } = useSession();
  const [loading, setLoading] = useState(false);
  const [setup, setSetup] = useState<{ qrDataUrl?: string; secret?: string } | null>(null);
  const [code, setCode] = useState("");

  const enabled = session?.user?.totpEnabled;

  const startSetup = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mfa/setup");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSetup({ qrDataUrl: data.qrDataUrl, secret: data.secret });
    } catch {
      toast.error("Erro ao iniciar configuração MFA.");
    } finally {
      setLoading(false);
    }
  };

  const confirmSetup = async () => {
    if (!setup?.secret) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mfa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: setup.secret, code }),
      });
      if (!res.ok) throw new Error("invalid");
      toast.success("MFA ativado com sucesso.");
      setSetup(null);
      setCode("");
      await update({});
    } catch {
      toast.error("Código inválido.");
    } finally {
      setLoading(false);
    }
  };

  const disableMfa = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/mfa/setup", { method: "DELETE" });
      toast.success("MFA desativado.");
      await update({});
    } catch {
      toast.error("Erro ao desativar MFA.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!enabled && !setup) return;
  }, [enabled, setup]);

  return (
    <div className="p-4 bg-white/5 rounded-lg border border-white/5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-white font-medium flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-400" /> Autenticação TOTP (2FA)
          </h4>
          <p className="text-gray-400 text-xs mt-1">
            Obrigatório para acessar admin.nexus e athenas.nexus.
          </p>
        </div>
        <span className={`text-xs px-2 py-1 rounded ${enabled ? "bg-green-500/20 text-green-400" : "bg-yellow-500/20 text-yellow-400"}`}>
          {enabled ? "Ativo" : "Inativo"}
        </span>
      </div>

      {!enabled && !setup && (
        <button
          onClick={startSetup}
          disabled={loading}
          className="text-sm bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <QrCode className="w-4 h-4" /> Configurar MFA
        </button>
      )}

      {setup && (
        <div className="space-y-3">
          {setup.qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.qrDataUrl} alt="QR Code MFA" className="mx-auto w-48 h-48 rounded-lg bg-white p-2" />
          )}
          {setup.secret && (
            <p className="text-xs text-gray-500 text-center font-mono break-all">{setup.secret}</p>
          )}
          <input
            type="text"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white text-center tracking-widest"
          />
          <button
            onClick={confirmSetup}
            disabled={loading || code.length !== 6}
            className="w-full bg-purple-600 text-white rounded-lg py-2 text-sm"
          >
            Ativar MFA
          </button>
        </div>
      )}

      {enabled && (
        <button
          onClick={disableMfa}
          disabled={loading}
          className="text-sm text-red-400 hover:underline"
        >
          Desativar MFA
        </button>
      )}
    </div>
  );
}
