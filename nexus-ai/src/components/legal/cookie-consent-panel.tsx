"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { COOKIE_TYPES } from "@/lib/legal/privacy-content";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CookiePreferences = {
  analytics: boolean;
  preferences: boolean;
};

const STORAGE_KEY = "athenas-cookie-consent";

export function CookieConsentPanel() {
  const [prefs, setPrefs] = useState<CookiePreferences>({
    analytics: false,
    preferences: true,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setPrefs(JSON.parse(stored));
    } catch {
      /* ignore */
    }
  }, []);

  const savePreferences = (next: CookiePreferences) => {
    setPrefs(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const acceptAll = () =>
    savePreferences({ analytics: true, preferences: true });

  const acceptEssential = () =>
    savePreferences({ analytics: false, preferences: false });

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-border/60">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 bg-muted/40">
              <th className="px-4 py-3 text-left font-semibold">Tipo</th>
              <th className="px-4 py-3 text-left font-semibold">Finalidade</th>
              <th className="hidden px-4 py-3 text-center font-semibold sm:table-cell">
                Obrigatório
              </th>
            </tr>
          </thead>
          <tbody>
            {COOKIE_TYPES.map((cookie) => (
              <tr key={cookie.type} className="border-b border-border/40 last:border-0">
                <td className="px-4 py-3 font-medium">{cookie.type}</td>
                <td className="px-4 py-3 text-muted-foreground">{cookie.purpose}</td>
                <td className="hidden px-4 py-3 text-center sm:table-cell">
                  {cookie.required ? (
                    <span className="text-xs text-primary">Sim</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Opcional</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="landing-glass rounded-xl p-4">
        <p className="mb-3 text-sm font-medium">Gerenciar consentimento</p>
        <div className="space-y-3">
          {COOKIE_TYPES.filter((c) => !c.required).map((cookie) => {
            const key = cookie.type === "Analíticos" ? "analytics" : "preferences";
            return (
              <label
                key={cookie.type}
                className="flex cursor-pointer items-center justify-between gap-4"
              >
                <span className="text-sm text-muted-foreground">
                  Cookies {cookie.type.toLowerCase()}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs[key]}
                  onClick={() =>
                    setPrefs((p) => ({ ...p, [key]: !p[key] }))
                  }
                  className={cn(
                    "relative h-6 w-11 rounded-full transition-colors",
                    prefs[key] ? "bg-primary" : "bg-muted"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                      prefs[key] && "translate-x-5"
                    )}
                  />
                </button>
              </label>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => savePreferences(prefs)}>
            Salvar preferências
          </Button>
          <Button size="sm" variant="outline" onClick={acceptAll}>
            Aceitar todos
          </Button>
          <Button size="sm" variant="ghost" onClick={acceptEssential}>
            Apenas essenciais
          </Button>
        </div>

        {saved && (
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 flex items-center gap-1.5 text-xs text-primary"
          >
            <Check className="h-3.5 w-3.5" />
            Preferências salvas com sucesso
          </motion.p>
        )}
      </div>
    </div>
  );
}
