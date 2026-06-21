import { Plan } from "@prisma/client";

export interface PlanLimits {
  maxChildAIs: number;
  maxAgents: number;
  canRequestNexus: boolean;
  canAutoCreateAgents: boolean;
  hasAdvancedIntegrations: boolean;
  hasAutonomousFlows: boolean;
  requestsPerMinuteLimit: number;
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  [Plan.STARTER]: {
    maxChildAIs: 1,
    maxAgents: 3,
    canRequestNexus: false,
    canAutoCreateAgents: false,
    hasAdvancedIntegrations: false,
    hasAutonomousFlows: false,
    requestsPerMinuteLimit: 15,
  },
  [Plan.PROFESSIONAL]: {
    maxChildAIs: 5,
    maxAgents: 20,
    canRequestNexus: true,
    canAutoCreateAgents: true,
    hasAdvancedIntegrations: false,
    hasAutonomousFlows: false,
    requestsPerMinuteLimit: 60,
  },
  [Plan.ENTERPRISE]: {
    maxChildAIs: 999999, // Unlimited
    maxAgents: 999999,   // Unlimited
    canRequestNexus: true,
    canAutoCreateAgents: true,
    hasAdvancedIntegrations: true,
    hasAutonomousFlows: true,
    requestsPerMinuteLimit: 300,
  },
  [Plan.UNLIMITED]: {
    maxChildAIs: 999999,
    maxAgents: 999999,
    canRequestNexus: true,
    canAutoCreateAgents: true,
    hasAdvancedIntegrations: true,
    hasAutonomousFlows: true,
    requestsPerMinuteLimit: 999999,
  },
};

export function getPlanLimits(plan: Plan): PlanLimits {
  return PLAN_LIMITS[plan] || PLAN_LIMITS[Plan.STARTER];
}
