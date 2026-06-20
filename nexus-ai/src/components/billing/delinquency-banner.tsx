"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export function DelinquencyBanner() {
  return (
    <div
      data-testid="delinquency-banner"
      className="bg-red-500/15 border-b border-red-500/30 px-4 py-3"
    >
      <div className="max-w-7xl mx-auto flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-white">
              Conta suspensa por inadimplência
            </p>
            <p className="text-xs text-gray-300 mt-0.5">
              Regularize sua assinatura para voltar a criar IAs, editar configurações e usar recursos de escrita.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/settings/billing"
          className="shrink-0 text-sm text-red-200 hover:text-white underline"
        >
          Regularizar pagamento
        </Link>
      </div>
    </div>
  );
}
