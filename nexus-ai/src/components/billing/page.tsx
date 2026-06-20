"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Check, Zap, Crown, Sparkles, Building2, ArrowRight, Loader2, ShieldAlert } from "lucide-react";
import { cn, formatCost } from "@/lib/utils";
import { PLANS, PlanId } from "@/lib/billing/plans";
import { toast } from "sonner";

const planIcons: Record<PlanId, React.ReactNode> = {
  STARTER: <Zap className="w-5 h-5" />,
  PROFESSIONAL: <Sparkles className="w-5 h-5" />,
  ENTERPRISE: <Crown className="w-5 h-5" />,
  UNLIMITED: <Building2 className="w-5 h-5" />,
};

const planGradients: Record<PlanId, string> = {
  STARTER: "from-gray-800 to-gray-900",
  PROFESSIONAL: "from-purple-900/50 to-indigo-900/50",
  ENTERPRISE: "from-blue-900/50 to-cyan-900/50",
  UNLIMITED: "from-yellow-900/40 to-orange-900/40",
};

export function BillingPage() {
  const { data: session } = useSession();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const currentPlan: PlanId = "STARTER";
  const isAdminAccess = !!session?.adminAccess;

  useEffect(() => {
    fetch("/api/org/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.organizationId) setOrganizationId(data.organizationId);
      });
  }, []);

  const handleUpgrade = async (planId: PlanId) => {
    if (planId === currentPlan || isAdminAccess) return;
    if (!organizationId) {
      toast.error("Organização não carregada.");
      return;
    }
    setLoading(planId);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          billingCycle,
          organizationId,
        }),
      });

      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error(data.error ?? "Erro ao redirecionar para pagamento.");
      }
    } catch {
      toast.error("Erro ao conectar com o sistema de pagamento.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-8">
      {isAdminAccess && (
        <div
          data-testid="admin-billing-block-banner"
          className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20"
        >
          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-white font-medium">Cobrança indisponível no Acesso Administrativo</p>
            <p className="text-xs text-gray-400 mt-1">
              Alterações de plano e pagamento devem ser feitas pelo proprietário da conta, não via suporte.
            </p>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Planos e Cobrança</h2>
          <p className="text-gray-400 mt-1">
            Plano atual: <span className="text-purple-400 font-semibold">{currentPlan}</span>
          </p>
        </div>

        {/* Billing cycle toggle */}
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
          <button
            onClick={() => setBillingCycle("monthly")}
            className={cn(
              "px-4 py-2 text-sm rounded-lg transition",
              billingCycle === "monthly" ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
            )}
          >
            Mensal
          </button>
          <button
            onClick={() => setBillingCycle("yearly")}
            className={cn(
              "px-4 py-2 text-sm rounded-lg transition flex items-center gap-2",
              billingCycle === "yearly" ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"
            )}
          >
            Anual
            <span className="text-xs bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full">
              -17%
            </span>
          </button>
        </div>
      </div>

      {/* Current usage */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-4">Uso do Plano Atual</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: "IAs Filhas", current: 3, limit: 2, over: true },
            { label: "Tokens (mês)", current: 340000, limit: 500000, over: false },
            { label: "Documentos", current: 38, limit: 50, over: false },
            { label: "Usuários", current: 4, limit: 5, over: false },
            { label: "Integrações", current: 2, limit: 2, over: false },
            { label: "Armazenamento", current: 0.4, limit: 1, over: false },
          ].map((item) => {
            const pct = Math.min((item.current / item.limit) * 100, 100);
            const isHigh = pct >= 80;
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">{item.label}</span>
                  <span className={cn(
                    "font-medium",
                    item.over ? "text-red-400" : isHigh ? "text-yellow-400" : "text-gray-300"
                  )}>
                    {typeof item.current === "number" && item.current < 10
                      ? item.current
                      : item.current.toLocaleString()}{" "}
                    / {typeof item.limit === "number" && item.limit < 10
                      ? item.limit
                      : item.limit.toLocaleString()}
                  </span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      item.over ? "bg-red-500" : isHigh ? "bg-yellow-500" : "nexus-gradient"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-300 flex items-center gap-2">
          <Zap className="w-4 h-4 flex-shrink-0" />
          Você ultrapassou o limite de IAs Filhas do plano Starter. Faça upgrade para continuar.
        </div>
      </div>

      {/* Plans grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {(Object.values(PLANS) as typeof PLANS[PlanId][]).map((plan) => {
          const isCurrentPlan = plan.id === currentPlan;
          const price = billingCycle === "yearly" ? plan.priceYearly / 12 : plan.priceMonthly;
          const isLoading = loading === plan.id;

          return (
            <div
              key={plan.id}
              className={cn(
                "bg-gradient-to-b rounded-2xl overflow-hidden border transition",
                planGradients[plan.id as PlanId],
                plan.highlighted
                  ? "border-purple-500/50 ring-1 ring-purple-500/30"
                  : "border-white/10",
                isCurrentPlan && "ring-1 ring-green-500/30 border-green-500/30"
              )}
            >
              {plan.highlighted && (
                <div className="bg-purple-600 text-white text-xs font-semibold text-center py-1.5">
                  Mais Popular
                </div>
              )}
              {isCurrentPlan && (
                <div className="bg-green-600/80 text-white text-xs font-semibold text-center py-1.5">
                  Plano Atual
                </div>
              )}

              <div className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center",
                    plan.highlighted ? "nexus-gradient text-white" : "bg-white/10 text-gray-300"
                  )}>
                    {planIcons[plan.id as PlanId]}
                  </div>
                  <div>
                    <h3 className="text-white font-bold">{plan.name}</h3>
                    <p className="text-gray-400 text-xs">{plan.description}</p>
                  </div>
                </div>

                <div className="mb-4">
                  <span className="text-3xl font-bold text-white">
                    R$ {Math.floor(price).toLocaleString("pt-BR")}
                  </span>
                  <span className="text-gray-500 text-sm">/mês</span>
                  {billingCycle === "yearly" && (
                    <div className="text-xs text-green-400 mt-0.5">
                      R$ {plan.priceYearly}/ano — economize R$ {(plan.priceMonthly * 12 - plan.priceYearly).toFixed(0)}
                    </div>
                  )}
                </div>

                <ul className="space-y-2 mb-5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-gray-300">
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  data-testid="billing-upgrade-button"
                  onClick={() => handleUpgrade(plan.id as PlanId)}
                  disabled={isCurrentPlan || isLoading || isAdminAccess}
                  className={cn(
                    "w-full py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2",
                    isCurrentPlan
                      ? "bg-green-500/20 text-green-400 cursor-default"
                      : plan.highlighted
                      ? "nexus-gradient text-white hover:opacity-90"
                      : "bg-white/10 text-white hover:bg-white/20",
                    isLoading && "opacity-70 cursor-wait"
                  )}
                >
                  {isLoading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Redirecionando...</>
                  ) : isCurrentPlan ? (
                    <><Check className="w-4 h-4" /> Plano Atual</>
                  ) : (
                    <>Fazer Upgrade <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* FAQ */}
      <div className="bg-[#0d0d14] border border-white/5 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-4">Perguntas Frequentes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { q: "Posso cancelar a qualquer momento?", a: "Sim. Você pode cancelar quando quiser e terá acesso até o fim do período pago." },
            { q: "O que acontece quando excedo os limites?", a: "Você será notificado e poderá fazer upgrade. As IAs continuam funcionando por 7 dias de tolerância." },
            { q: "Quais formas de pagamento?", a: "Cartão de crédito (Visa, Mastercard, Amex), boleto bancário e Pix." },
            { q: "Há suporte para migração de dados?", a: "Sim. Nossa equipe auxilia na migração e configuração inicial para planos Professional e Enterprise." },
          ].map((faq) => (
            <div key={faq.q} className="space-y-1">
              <p className="text-white text-sm font-medium">{faq.q}</p>
              <p className="text-gray-500 text-sm">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
