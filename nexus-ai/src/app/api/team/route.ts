import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { requirePermission, PermissionError } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/permissions";
import type { MemberRole } from "@prisma/client";

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requirePermission(ctx.role, "team:read", ctx.adminAccess?.mode);
    } catch (e) {
      if (e instanceof PermissionError) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const members = await db.organizationMember.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        user: { select: { id: true, name: true, email: true, image: true, createdAt: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        role: m.role,
        roleLabel: ROLE_LABELS[m.role],
        name: m.user.name,
        email: m.user.email,
        image: m.user.image,
        joinedAt: m.createdAt,
      })),
      currentUserId: ctx.userId,
      currentRole: ctx.role,
    });
  } catch (error) {
    console.error("[TEAM_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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

    const { email, role } = await req.json();
    if (!email?.trim()) {
      return NextResponse.json({ error: "E-mail é obrigatório." }, { status: 400 });
    }

    const validRoles: MemberRole[] = ["ADMIN", "MEMBER", "VIEWER"];
    const memberRole = (validRoles.includes(role) ? role : "MEMBER") as MemberRole;

    const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado. A pessoa precisa criar uma conta primeiro." },
        { status: 404 }
      );
    }

    const existing = await db.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: ctx.organizationId, userId: user.id } },
    });
    if (existing) {
      return NextResponse.json({ error: "Este usuário já faz parte da equipe." }, { status: 409 });
    }

    const member = await db.organizationMember.create({
      data: {
        organizationId: ctx.organizationId,
        userId: user.id,
        role: memberRole,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    await logAdminWriteAction(ctx, {
      action: "TEAM_INVITE",
      description: `Membro "${user.email}" convidado como ${memberRole}`,
      ipAddress: getClientIp(req),
      metadata: { memberId: member.id, userId: user.id, role: memberRole },
    });

    return NextResponse.json({
      member: {
        id: member.id,
        userId: member.userId,
        role: member.role,
        roleLabel: ROLE_LABELS[member.role],
        name: member.user.name,
        email: member.user.email,
        joinedAt: member.createdAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("[TEAM_POST]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
