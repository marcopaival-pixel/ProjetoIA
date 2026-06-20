import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import type { MemberRole } from "@prisma/client";

type RouteParams = { params: Promise<{ memberId: string }> };

const ASSIGNABLE_ROLES: MemberRole[] = ["ADMIN", "MEMBER", "VIEWER"];

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "team:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { memberId } = await params;
    const { role } = await req.json();

    if (!ASSIGNABLE_ROLES.includes(role)) {
      return NextResponse.json({ error: "Papel inválido." }, { status: 400 });
    }

    const member = await db.organizationMember.findFirst({
      where: { id: memberId, organizationId: ctx.organizationId },
    });
    if (!member) {
      return NextResponse.json({ error: "Membro não encontrado." }, { status: 404 });
    }

    if (member.role === "OWNER") {
      return NextResponse.json({ error: "Não é possível alterar o papel do proprietário." }, { status: 403 });
    }

    const updated = await db.organizationMember.update({
      where: { id: memberId },
      data: { role },
    });

    await logAdminWriteAction(ctx, {
      action: "TEAM_UPDATE",
      description: `Papel do membro atualizado para ${role}`,
      ipAddress: getClientIp(req),
      metadata: { memberId, userId: member.userId, role },
    });

    return NextResponse.json({ member: updated });
  } catch (error) {
    console.error("[TEAM_PATCH]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "team:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { memberId } = await params;

    const member = await db.organizationMember.findFirst({
      where: { id: memberId, organizationId: ctx.organizationId },
    });
    if (!member) {
      return NextResponse.json({ error: "Membro não encontrado." }, { status: 404 });
    }

    if (member.role === "OWNER") {
      return NextResponse.json({ error: "Não é possível remover o proprietário." }, { status: 403 });
    }

    if (member.userId === ctx.userId) {
      return NextResponse.json({ error: "Você não pode remover a si mesmo." }, { status: 403 });
    }

    await db.organizationMember.delete({ where: { id: memberId } });

    await logAdminWriteAction(ctx, {
      action: "TEAM_REMOVE",
      description: `Membro removido da equipe`,
      ipAddress: getClientIp(req),
      metadata: { memberId, userId: member.userId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[TEAM_DELETE]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
