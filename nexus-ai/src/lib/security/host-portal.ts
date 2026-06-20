/**
 * Roteamento por host — app / admin / athenas.
 * Reforço de borda além do nginx edge.
 */

export type HostPortal = "app" | "admin" | "athenas" | "local";

const PUBLIC_PREFIXES = ["/_next", "/favicon.ico", "/api/auth", "/unauthorized-network"];

export function normalizeHost(host: string | null | undefined): string {
  return (host ?? "").split(":")[0].trim().toLowerCase();
}

export function getHostPortal(host: string | null | undefined): HostPortal {
  const h = normalizeHost(host);

  if (!h || h === "localhost" || h === "127.0.0.1") {
    return "local";
  }

  const appHost = process.env.NEXUS_APP_HOST?.toLowerCase();
  const adminHost = process.env.NEXUS_ADMIN_HOST?.toLowerCase();
  const athenasHost = process.env.NEXUS_ATHENAS_HOST?.toLowerCase();

  if (adminHost && h === adminHost) return "admin";
  if (athenasHost && h === athenasHost) return "athenas";
  if (appHost && h === appHost) return "app";

  if (!appHost && !adminHost && !athenasHost) return "local";

  return "app";
}

export function getLoginPath(portal: HostPortal): string {
  if (portal === "admin") return "/admin/login";
  if (portal === "athenas") return "/athenas/login";
  return "/login";
}

export function getPostLoginPath(portal: HostPortal, isSuperAdmin: boolean): string {
  if (portal === "athenas") return "/admin/nexus";
  if (portal === "admin" && isSuperAdmin) return "/admin";
  if (isSuperAdmin) return "/admin";
  return "/dashboard";
}

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAthenasApi(pathname: string): boolean {
  return (
    pathname.startsWith("/api/admin/nexus") ||
    pathname.startsWith("/api/admin/global-knowledge")
  );
}

function isPlatformAdminApi(pathname: string): boolean {
  return pathname.startsWith("/api/admin") && !isAthenasApi(pathname);
}

export function isPathAllowedForPortal(portal: HostPortal, pathname: string): boolean {
  if (isPublicPath(pathname)) return true;
  if (portal === "local") return true;

  if (pathname === "/mfa" || pathname.startsWith("/api/auth/mfa")) return true;

  if (portal === "app") {
    if (pathname.startsWith("/admin")) return false;
    if (pathname.startsWith("/api/admin")) return false;
    if (pathname.startsWith("/athenas")) return false;
    return true;
  }

  if (portal === "admin") {
    if (pathname.startsWith("/admin/nexus")) return false;
    if (pathname.startsWith("/athenas")) return false;
    if (pathname.startsWith("/dashboard")) return false;
    if (isAthenasApi(pathname)) return false;
    return true;
  }

  if (portal === "athenas") {
    if (pathname.startsWith("/dashboard")) return false;
    if (pathname === "/admin") return false;
    if (pathname.startsWith("/admin/") && !pathname.startsWith("/admin/nexus")) return false;
    if (isPlatformAdminApi(pathname)) return false;
    return true;
  }

  return true;
}

export function portalRequiresMfa(portal: HostPortal): boolean {
  return portal === "admin" || portal === "athenas";
}

export function getCookieDomain(): string | undefined {
  const domain = process.env.NEXUS_COOKIE_DOMAIN?.trim();
  return domain || undefined;
}

export function isProductionMultiHost(): boolean {
  return Boolean(
    process.env.NEXUS_APP_HOST ||
      process.env.NEXUS_ADMIN_HOST ||
      process.env.NEXUS_ATHENAS_HOST
  );
}
