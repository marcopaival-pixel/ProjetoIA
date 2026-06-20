import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { desktopCorsHeaders, getDesktopContext, withDesktopCors } from "@/lib/desktop/context";
import { listDesktopCommands, logDesktopAction, parseDesktopCommand } from "@/lib/desktop/commands";
import { getClientIp } from "@/lib/admin-access";

function getBaseUrl(req: NextRequest): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? req.nextUrl.origin;
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: desktopCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin");
  const ctx = await getDesktopContext(req);
  if (!ctx) {
    return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
  }

  const commands = listDesktopCommands(ctx.role);
  return withDesktopCors(NextResponse.json({ commands }), origin);
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    const ctx = await getDesktopContext(req);
    if (!ctx) {
      return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
    }

    const body = await req.json();
    const message = body.message as string;
    if (!message?.trim()) {
      return withDesktopCors(NextResponse.json({ error: "message é obrigatório" }, { status: 400 }), origin);
    }

    const org = await db.organization.findUnique({
      where: { id: ctx.organizationId },
      select: { slug: true },
    });
    if (!org) {
      return withDesktopCors(NextResponse.json({ error: "Organização não encontrada" }, { status: 404 }), origin);
    }

    const result = await parseDesktopCommand({
      message,
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      role: ctx.role,
      deviceId: ctx.deviceId,
      orgSlug: org.slug,
      baseUrl: getBaseUrl(req),
      confirmed: body.confirmed,
    });

    await logDesktopAction({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      deviceId: ctx.deviceId,
      action: "DESKTOP_EXECUTE",
      intent: message,
      metadata: { result },
      ipAddress: getClientIp(req),
    }).catch(() => {});

    return withDesktopCors(NextResponse.json({ result }), origin);
  } catch (error) {
    console.error("[DESKTOP_COMMANDS]", error);
    return withDesktopCors(NextResponse.json({ error: "Erro ao executar comando" }, { status: 500 }), origin);
  }
}
