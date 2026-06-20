import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import {
  getHostPortal,
  getLoginPath,
  isPathAllowedForPortal,
  isProductionMultiHost,
  portalRequiresMfa,
} from "@/lib/security/host-portal";

export default withAuth(
  function middleware(req) {
    const portal = getHostPortal(req.headers.get("host"));
    const { pathname } = req.nextUrl;

    if (!isPathAllowedForPortal(portal, pathname)) {
      return new NextResponse(null, { status: 404 });
    }

    const token = req.nextauth.token;
    const isLoggedIn = Boolean(token?.id);
    const loginPath = getLoginPath(portal);

    if (
      isProductionMultiHost() &&
      isLoggedIn &&
      token?.isSuperAdmin &&
      portal === "app" &&
      pathname.startsWith("/dashboard") &&
      !token.adminAccess
    ) {
      const adminHost = process.env.NEXUS_ADMIN_HOST;
      if (adminHost) {
        return NextResponse.redirect(`https://${adminHost}/admin`);
      }
    }

    const isAuthPage =
      pathname === "/login" ||
      pathname === "/admin/login" ||
      pathname === "/athenas/login";

    if (isAuthPage && isLoggedIn) {
      const dest =
        portal === "athenas"
          ? "/admin/nexus"
          : portal === "admin" && token?.isSuperAdmin
            ? "/admin"
            : "/dashboard";
      return NextResponse.redirect(new URL(dest, req.url));
    }

    const protectedPrefixes = ["/dashboard", "/admin", "/athenas"];
    const isProtected = protectedPrefixes.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    );

    if (isProtected && !isAuthPage && pathname !== "/mfa" && !isLoggedIn) {
      return NextResponse.redirect(new URL(loginPath, req.url));
    }

    if (
      isLoggedIn &&
      token?.isSuperAdmin &&
      portalRequiresMfa(portal) &&
      token.totpEnabled &&
      !token.mfaVerified &&
      pathname !== "/mfa" &&
      !pathname.startsWith("/api/auth/mfa") &&
      (pathname.startsWith("/admin") || pathname.startsWith("/athenas"))
    ) {
      return NextResponse.redirect(new URL("/mfa", req.url));
    }

    if (
      isLoggedIn &&
      portal === "app" &&
      pathname.startsWith("/admin")
    ) {
      return new NextResponse(null, { status: 404 });
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        const { pathname } = req.nextUrl;
        if (
          pathname.startsWith("/api/auth") ||
          pathname === "/login" ||
          pathname === "/admin/login" ||
          pathname === "/athenas/login" ||
          pathname === "/register" ||
          pathname === "/mfa" ||
          pathname.startsWith("/api/auth/mfa") ||
          pathname === "/unauthorized-network" ||
          pathname === "/"
        ) {
          return true;
        }
        if (pathname.startsWith("/api/") && !pathname.startsWith("/api/admin")) {
          return true;
        }
        return Boolean(token);
      },
    },
  }
);

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
