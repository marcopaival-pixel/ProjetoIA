export type PlanId = "STARTER" | "PROFESSIONAL" | "ENTERPRISE" | "UNLIMITED";

export interface PlanLimits {
  childAIs: number;
  documents: number;
  users: number;
  tokensPerMonth: number;
  voiceMinutesPerMonth: number;
  integrations: number;
  knowledgeBases: number;
  storageGB: number;
}

export interface Plan {
  id: PlanId;
  name: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  stripePriceIdMonthly?: string;
  stripePriceIdYearly?: string;
  limits: PlanLimits;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  STARTER: {
    id: "STARTER",
    name: "Starter",
    description: "Para começar com IA no seu negócio",
    priceMonthly: 97,
    priceYearly: 970,
    stripePriceIdMonthly: process.env.STRIPE_PRICE_STARTER_MONTHLY,
    stripePriceIdYearly: process.env.STRIPE_PRICE_STARTER_YEARLY,
    limits: {
      childAIs: 2,
      documents: 50,
      users: 5,
      tokensPerMonth: 500_000,
      voiceMinutesPerMonth: 30,
      integrations: 2,
      knowledgeBases: 2,
      storageGB: 1,
    },
    features: [
      "2 IAs Filhas",
      "500K tokens/mês",
      "50 documentos",
      "5 usuários",
      "2 integrações",
      "Chat em tempo real",
      "Base de conhecimento",
      "Suporte por email",
    ],
  },

  PROFESSIONAL: {
    id: "PROFESSIONAL",
    name: "Professional",
    description: "Para negócios em crescimento",
    priceMonthly: 297,
    priceYearly: 2970,
    stripePriceIdMonthly: process.env.STRIPE_PRICE_PROFESSIONAL_MONTHLY,
    stripePriceIdYearly: process.env.STRIPE_PRICE_PROFESSIONAL_YEARLY,
    limits: {
      childAIs: 10,
      documents: 500,
      users: 25,
      tokensPerMonth: 3_000_000,
      voiceMinutesPerMonth: 200,
      integrations: 6,
      knowledgeBases: 10,
      storageGB: 10,
    },
    features: [
      "10 IAs Filhas",
      "3M tokens/mês",
      "500 documentos",
      "25 usuários",
      "6 integrações",
      "Agentes especializados",
      "WhatsApp + Telegram",
      "Avatar com voz",
      "Analytics avançado",
      "Suporte prioritário",
    ],
    highlighted: true,
  },

  ENTERPRISE: {
    id: "ENTERPRISE",
    name: "Enterprise",
    description: "Para grandes operações",
    priceMonthly: 997,
    priceYearly: 9970,
    stripePriceIdMonthly: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY,
    stripePriceIdYearly: process.env.STRIPE_PRICE_ENTERPRISE_YEARLY,
    limits: {
      childAIs: 50,
      documents: 5000,
      users: 100,
      tokensPerMonth: 20_000_000,
      voiceMinutesPerMonth: 1000,
      integrations: 20,
      knowledgeBases: 50,
      storageGB: 100,
    },
    features: [
      "50 IAs Filhas",
      "20M tokens/mês",
      "5.000 documentos",
      "100 usuários",
      "20 integrações",
      "Todos os canais",
      "Avatar 3D",
      "White label parcial",
      "SLA 99.9%",
      "Suporte dedicado",
    ],
  },

  UNLIMITED: {
    id: "UNLIMITED",
    name: "Unlimited",
    description: "Sem limites — para revendedores",
    priceMonthly: 2997,
    priceYearly: 29970,
    limits: {
      childAIs: 999,
      documents: 99999,
      users: 999,
      tokensPerMonth: 999_999_999,
      voiceMinutesPerMonth: 99999,
      integrations: 99,
      knowledgeBases: 999,
      storageGB: 1000,
    },
    features: [
      "IAs ilimitadas",
      "Tokens ilimitados",
      "Usuários ilimitados",
      "White label completo",
      "Revenda habilitada",
      "APIs públicas",
      "Domínio customizado",
      "Gerente de conta",
    ],
  },
};

export function getPlanLimits(planId: PlanId): PlanLimits {
  return PLANS[planId]?.limits ?? PLANS.STARTER.limits;
}

export function checkLimit(
  current: number,
  limit: number
): { allowed: boolean; percentage: number; nearLimit: boolean } {
  const percentage = (current / limit) * 100;
  return {
    allowed: current < limit,
    percentage: Math.min(percentage, 100),
    nearLimit: percentage >= 80,
  };
}
