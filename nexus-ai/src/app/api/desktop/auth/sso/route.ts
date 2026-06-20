import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/desktop/tokens";
import { db } from "@/lib/db";
import { encode } from "next-auth/jwt";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");
    const redirectUrl = searchParams.get("redirectUrl") || "/";

    if (!token) {
      return NextResponse.json({ error: "Token é obrigatório" }, { status: 400 });
    }

    // 1. Validar o token de acesso do desktop
    const payload = verifyAccessToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Token inválido ou expirado" }, { status: 401 });
    }

    // 2. Buscar informações do usuário no banco de dados
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, isSuperAdmin: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    // 3. Gerar o token JWT do NextAuth
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      throw new Error("NEXTAUTH_SECRET não está configurado no servidor.");
    }

    const nextAuthToken = await encode({
      token: {
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: user.isSuperAdmin,
      },
      secret,
    });

    // 4. Determinar o nome do cookie (HTTPS vs HTTP)
    const isProduction = process.env.NODE_ENV === "production" || req.nextUrl.protocol === "https:";
    const cookieName = isProduction ? "__Secure-next-auth.session-token" : "next-auth.session-token";

    // 5. Configurar resposta com redirecionamento e injeção do cookie
    const response = NextResponse.redirect(new URL(redirectUrl, req.url));
    response.cookies.set(cookieName, nextAuthToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60, // 30 dias (ou conforme desejado)
    });

    return response;
  } catch (error) {
    console.error("[DESKTOP_SSO_ERROR]", error);
    return NextResponse.json({ error: "Erro interno ao processar SSO" }, { status: 500 });
  }
}
