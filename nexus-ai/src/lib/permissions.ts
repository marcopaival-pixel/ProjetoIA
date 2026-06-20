import type { MemberRole } from "@prisma/client";

export type Permission =
  | "dashboard:read"
  | "chat:use"
  | "knowledge:read"
  | "knowledge:write"
  | "memory:read"
  | "memory:write"
  | "university:read"
  | "university:write"
  | "analytics:read"
  | "suggestions:read"
  | "suggestions:write"
  | "automations:read"
  | "automations:write"
  | "integrations:read"
  | "integrations:write"
  | "team:read"
  | "team:write"
  | "security:read"
  | "settings:read"
  | "settings:write"
  | "ai:configure"
  | "ai:create"
  | "billing:read";

const ALL_PERMISSIONS: Permission[] = [
  "dashboard:read",
  "chat:use",
  "knowledge:read",
  "knowledge:write",
  "memory:read",
  "memory:write",
  "university:read",
  "university:write",
  "analytics:read",
  "suggestions:read",
  "suggestions:write",
  "automations:read",
  "automations:write",
  "integrations:read",
  "integrations:write",
  "team:read",
  "team:write",
  "security:read",
  "settings:read",
  "settings:write",
  "ai:configure",
  "ai:create",
  "billing:read",
];

const ROLE_PERMISSIONS: Record<MemberRole, Permission[]> = {
  OWNER: ALL_PERMISSIONS,
  ADMIN: ALL_PERMISSIONS.filter((p) => p !== "billing:read"),
  MEMBER: [
    "dashboard:read",
    "chat:use",
    "knowledge:read",
    "knowledge:write",
    "memory:read",
    "memory:write",
    "university:read",
    "university:write",
    "analytics:read",
    "suggestions:read",
    "settings:read",
    "settings:write",
  ],
  VIEWER: [
    "dashboard:read",
    "chat:use",
    "analytics:read",
    "settings:read",
  ],
};

const ADMIN_VIEW_PERMISSIONS: Permission[] = [
  "dashboard:read",
  "knowledge:read",
  "memory:read",
  "university:read",
  "analytics:read",
  "suggestions:read",
  "automations:read",
  "integrations:read",
  "team:read",
  "security:read",
  "settings:read",
  "billing:read",
  "ai:configure",
];

export function hasPermission(
  role: string,
  permission: Permission,
  adminAccessMode?: "VIEW" | "MAINTENANCE"
): boolean {
  if (adminAccessMode === "VIEW") {
    return ADMIN_VIEW_PERMISSIONS.includes(permission);
  }

  const permissions = ROLE_PERMISSIONS[role as MemberRole];
  if (!permissions) return false;
  return permissions.includes(permission);
}

export function requirePermission(
  role: string,
  permission: Permission,
  adminAccessMode?: "VIEW" | "MAINTENANCE"
): void {
  if (!hasPermission(role, permission, adminAccessMode)) {
    throw new PermissionError(permission);
  }
}

export class PermissionError extends Error {
  permission: Permission;

  constructor(permission: Permission) {
    super(`Permissão negada: ${permission}`);
    this.name = "PermissionError";
    this.permission = permission;
  }
}

export const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: "Administrador",
  ADMIN: "Gestor",
  MEMBER: "Treinador",
  VIEWER: "Somente leitura",
};
