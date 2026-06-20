import { NextRequest, NextResponse } from "next/server";

import { desktopCorsHeaders, getDesktopContext, withDesktopCors } from "@/lib/desktop/context";

import { requireOrgWrite, isOrgWriteError } from "@/lib/org";

import { handleDesktopChat } from "@/lib/desktop/chat-handler";

import { handleDesktopMotherChat } from "@/lib/desktop/mother-chat-handler";

import { logDesktopAction } from "@/lib/desktop/commands";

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



    if (ctx.channel === "MOTHER") {
      if (!ctx.isSuperAdmin) {
        return withDesktopCors(NextResponse.json({ error: "Forbidden" }, { status: 403 }), origin);
      }

      const result = await handleDesktopMotherChat(ctx, {
        message,
        conversationId: body.conversationId,
        mode: body.mode,
        baseUrl: getBaseUrl(req),
        stream: body.stream === true,
      });

      if (result instanceof Response) {
        return withDesktopCors(result, origin);
      }

      if (result.actions.length > 0) {
        await logDesktopAction({
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          deviceId: ctx.deviceId,
          action: "DESKTOP_MOTHER_COMMAND",
          intent: message,
          metadata: { actions: result.actions, channel: "MOTHER" },
          ipAddress: getClientIp(req),
        }).catch(() => {});
      }

      return withDesktopCors(
        NextResponse.json({
          reply: result.reply,
          conversationId: result.conversationId,
          actions: result.actions,
        }),
        origin
      );
    }

    try {
      requireOrgWrite(ctx, "chat:use");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return withDesktopCors(NextResponse.json({ error: e.message }, { status: 403 }), origin);
      }
      throw e;
    }

    const org = await import("@/lib/db").then((m) =>
      m.db.organization.findUnique({
        where: { id: ctx.organizationId },
        select: { slug: true },
      })
    );
    if (!org) {
      return withDesktopCors(NextResponse.json({ error: "Organização não encontrada" }, { status: 404 }), origin);
    }

    const result = await handleDesktopChat(ctx, {
      message,
      childAIId: body.childAIId,
      conversationId: body.conversationId,
      mode: body.mode,
      baseUrl: getBaseUrl(req),
      orgSlug: org.slug,
      stream: body.stream === true,
    });

    if (result instanceof Response) {
      return withDesktopCors(result, origin);
    }

    if (result.actions.length > 0) {
      await logDesktopAction({
        organizationId: ctx.organizationId,
        userId: ctx.userId,
        deviceId: ctx.deviceId,
        action: "DESKTOP_COMMAND",
        intent: message,
        metadata: { actions: result.actions },
        ipAddress: getClientIp(req),
      }).catch(() => {});
    }

    return withDesktopCors(
      NextResponse.json({
        reply: result.reply,
        conversationId: result.conversationId,
        actions: result.actions,
      }),
      origin
    );
  } catch (error) {
    console.error("[DESKTOP_CHAT]", error);
    return withDesktopCors(NextResponse.json({ error: "Erro ao processar mensagem" }, { status: 500 }), origin);
  }

}


