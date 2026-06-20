"use client";

import { useEffect, useState } from "react";
import { Bell, Loader2, Mail, MessageCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type NotificationSettings = {
  expiryNotifyEmail: boolean;
  expiryNotifyWhatsApp: boolean;
  expiryNotifyEmailAddress: string | null;
  expiryNotifyWhatsAppPhone: string | null;
  hasWhatsAppIntegration: boolean;
  whatsAppNotifyPhoneFromIntegration: string | null;
  emailProviderConfigured: boolean;
};

export function NotificationSettingsPanel() {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(false);
  const [emailAddress, setEmailAddress] = useState("");
  const [whatsAppPhone, setWhatsAppPhone] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: NotificationSettings | null) => {
        if (data) {
          setSettings(data);
          setNotifyEmail(data.expiryNotifyEmail);
          setNotifyWhatsApp(data.expiryNotifyWhatsApp);
          setEmailAddress(data.expiryNotifyEmailAddress ?? "");
          setWhatsAppPhone(data.expiryNotifyWhatsAppPhone ?? "");
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expiryNotifyEmail: notifyEmail,
          expiryNotifyWhatsApp: notifyWhatsApp,
          expiryNotifyEmailAddress: emailAddress.trim() || null,
          expiryNotifyWhatsAppPhone: whatsAppPhone.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro ao salvar.");
      toast.success("Preferências de notificação salvas.");
      setSettings((prev) =>
        prev
          ? {
              ...prev,
              expiryNotifyEmail: notifyEmail,
              expiryNotifyWhatsApp: notifyWhatsApp,
              expiryNotifyEmailAddress: emailAddress.trim() || null,
              expiryNotifyWhatsAppPhone: whatsAppPhone.trim() || null,
            }
          : prev
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Bell className="w-5 h-5 text-indigo-400" />
          Notificações de Expiração
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Avisos quando memórias operacionais (Camada 3) estiverem a 24h de expirar.
        </p>
      </div>

      <div className="space-y-4">
        <label className="flex items-start gap-3 p-4 rounded-xl border border-white/5 bg-white/2 cursor-pointer">
          <input
            type="checkbox"
            checked={notifyEmail}
            onChange={(e) => setNotifyEmail(e.target.checked)}
            className="mt-1"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 text-white font-medium">
              <Mail className="w-4 h-4 text-blue-400" />
              E-mail
            </div>
            <p className="text-gray-500 text-sm mt-1">
              Envia para admins/owners ou para o endereço abaixo.
              {!settings?.emailProviderConfigured && (
                <span className="block text-yellow-500/80 mt-1">
                  RESEND_API_KEY não configurada — envios serão simulados no log do servidor.
                </span>
              )}
            </p>
            {notifyEmail && (
              <input
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="Opcional — deixe vazio para usar e-mails dos admins"
                className="mt-3 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
              />
            )}
          </div>
        </label>

        <label
          className={cn(
            "flex items-start gap-3 p-4 rounded-xl border border-white/5 bg-white/2",
            settings?.hasWhatsAppIntegration ? "cursor-pointer" : "opacity-60"
          )}
        >
          <input
            type="checkbox"
            checked={notifyWhatsApp}
            onChange={(e) => setNotifyWhatsApp(e.target.checked)}
            disabled={!settings?.hasWhatsAppIntegration}
            className="mt-1"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 text-white font-medium">
              <MessageCircle className="w-4 h-4 text-green-400" />
              WhatsApp
            </div>
            <p className="text-gray-500 text-sm mt-1">
              {settings?.hasWhatsAppIntegration
                ? "Usa a integração WhatsApp ativa. Informe o número de alerta (com DDI)."
                : "Configure a integração WhatsApp em Integrações para habilitar."}
            </p>
            {notifyWhatsApp && settings?.hasWhatsAppIntegration && (
              <input
                value={whatsAppPhone}
                onChange={(e) => setWhatsAppPhone(e.target.value)}
                placeholder={
                  settings.whatsAppNotifyPhoneFromIntegration
                    ? `Padrão integração: ${settings.whatsAppNotifyPhoneFromIntegration}`
                    : "Ex: 5511999999999"
                }
                className="mt-3 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
              />
            )}
          </div>
        </label>
      </div>

      <button
        onClick={handleSave}
        disabled={isSaving}
        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
      >
        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Salvar preferências
      </button>
    </div>
  );
}
