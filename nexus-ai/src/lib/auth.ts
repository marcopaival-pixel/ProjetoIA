import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { resolveAdminAccessFromToken } from "@/lib/admin-access";
import {
  getCookieDomain,
  getHostPortal,
  type HostPortal,
} from "@/lib/security/host-portal";
import { isMfaRequiredForPortal } from "@/lib/security/mfa";

function buildAuthCookies() {
  const domain = getCookieDomain();
  const secure = process.env.NODE_ENV === "production";
  const prefix = secure ? "__Secure-" : "";

  return {
    sessionToken: {
      name: `${prefix}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure,
        ...(domain ? { domain } : {}),
      },
    },
  };
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db) as any,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  cookies: buildAuthCookies(),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        portal: { label: "Portal", type: "text" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await db.user.findUnique({
          where: { email: credentials.email },
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            password: true,
            isSuperAdmin: true,
            totpEnabled: true,
          },
        });

        if (!user || !user.password) return null;

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        const host = req?.headers?.get?.("host") ?? null;
        const portal = (credentials.portal as HostPortal | undefined) ?? getHostPortal(host);

        if (user.isSuperAdmin && portal === "app" && process.env.NEXUS_ADMIN_HOST) {
          return null;
        }

        if (!user.isSuperAdmin && (portal === "admin" || portal === "athenas")) {
          return null;
        }

        const needsMfa = isMfaRequiredForPortal(
          user.isSuperAdmin,
          user.totpEnabled,
          portal
        );

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          isSuperAdmin: user.isSuperAdmin,
          totpEnabled: user.totpEnabled,
          loginPortal: portal,
          needsMfa,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, credentials }) {
      if (account?.provider === "credentials") {
        const portal = (credentials as { portal?: string })?.portal ?? "app";
        const isSuperAdmin = (user as { isSuperAdmin?: boolean }).isSuperAdmin;
        if (isSuperAdmin && portal === "app" && process.env.NEXUS_ADMIN_HOST) {
          return "/admin/login?error=admin_portal_required";
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.isSuperAdmin = (user as { isSuperAdmin?: boolean }).isSuperAdmin;
        token.totpEnabled = (user as { totpEnabled?: boolean }).totpEnabled ?? false;
        token.loginPortal = (user as { loginPortal?: HostPortal }).loginPortal;
        token.mfaVerified = !(user as { needsMfa?: boolean }).needsMfa;
      }

      if (trigger === "update") {
        const update = session as {
          adminAccessSessionId?: string | null;
          mfaVerified?: boolean;
        };

        if (update?.adminAccessSessionId !== undefined) {
          token.adminAccessSessionId = update.adminAccessSessionId;
        }

        if (update?.mfaVerified === true) {
          token.mfaVerified = true;
        }
      }

      token.adminAccess = await resolveAdminAccessFromToken(token.adminAccessSessionId);

      if (!token.adminAccess) {
        token.adminAccessSessionId = null;
      }

      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.isSuperAdmin = token.isSuperAdmin as boolean;
        session.user.totpEnabled = token.totpEnabled as boolean;
        session.mfaVerified = token.mfaVerified !== false;
        session.loginPortal = token.loginPortal as HostPortal | undefined;
        session.adminAccess = token.adminAccess ?? null;
      }
      return session;
    },
  },
};
