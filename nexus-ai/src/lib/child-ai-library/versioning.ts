import type { ChildAILibraryConfig, UpdatePolicy } from "./types";

export function buildLibraryConfig(params: {
  templateId: string;
  templateVersion: string;
  templateName: string;
  updatePolicy: UpdatePolicy;
  inheritMotherAI: { knowledge: boolean; personality: boolean; voice: boolean };
  integrations: string[];
  userId?: string;
}): ChildAILibraryConfig {
  const now = new Date().toISOString();
  return {
    library: {
      templateId: params.templateId,
      templateVersion: params.templateVersion,
      templateName: params.templateName,
      installedAt: now,
      updatePolicy: params.updatePolicy,
      inheritMotherAI: params.inheritMotherAI,
      integrations: params.integrations,
      auditTrail: [
        {
          action: "CHILD_AI_LIBRARY_CREATE",
          timestamp: now,
          userId: params.userId,
        },
      ],
    },
  };
}

export function appendAuditEntry(
  config: ChildAILibraryConfig,
  action: string,
  userId?: string
): ChildAILibraryConfig {
  return {
    library: {
      ...config.library,
      auditTrail: [
        ...config.library.auditTrail,
        { action, timestamp: new Date().toISOString(), userId },
      ],
    },
  };
}

export function canAutoUpdate(config: ChildAILibraryConfig): boolean {
  return config.library.updatePolicy === "auto";
}

export function needsUpdateNotification(
  currentVersion: string,
  latestVersion: string,
  config: ChildAILibraryConfig
): boolean {
  if (currentVersion === latestVersion) return false;
  return config.library.updatePolicy === "notify" || config.library.updatePolicy === "auto";
}
