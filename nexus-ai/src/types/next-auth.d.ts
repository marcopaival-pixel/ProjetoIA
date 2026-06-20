import type { AdminAccessMode } from "@prisma/client";
import type { HostPortal } from "@/lib/security/host-portal";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      isSuperAdmin?: boolean;
      totpEnabled?: boolean;
    };
    mfaVerified?: boolean;
    loginPortal?: HostPortal;
    adminAccess?: {
      sessionId: string;
      organizationId: string;
      organizationName: string;
      mode: AdminAccessMode;
      startedAt: string;
    } | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    isSuperAdmin?: boolean;
    totpEnabled?: boolean;
    mfaVerified?: boolean;
    loginPortal?: HostPortal;
    adminAccessSessionId?: string | null;
    adminAccess?: Session["adminAccess"];
  }
}

declare module "next-auth" {
  interface User {
    isSuperAdmin?: boolean;
    totpEnabled?: boolean;
    loginPortal?: HostPortal;
    needsMfa?: boolean;
  }
}
