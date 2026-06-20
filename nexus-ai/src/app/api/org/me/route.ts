import { NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import { ROLE_LABELS } from "@/lib/permissions";

export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [organization, childAIs] = await Promise.all([
      db.organization.findUnique({
        where: { id: ctx.organizationId },
        select: { id: true, name: true, slug: true, plan: true },
      }),
      db.childAI.findMany({
        where: {
          organizationId: ctx.organizationId,
          isActive: true,
          deletedAt: null,
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          segment: true,
          primaryColor: true,
          accentColor: true,
          isActive: true,
          personality: true,
          tone: true,
          avatarType: true,
          avatarConfig: true,
          config: true,
        },
      }),
    ]);

    return NextResponse.json({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      role: ctx.role,
      roleLabel: ROLE_LABELS[ctx.role as keyof typeof ROLE_LABELS] ?? ctx.role,
      adminAccessMode: ctx.adminAccess?.mode ?? null,
      organization,
      childAIs,
    });
  } catch (error) {
    console.error("[ORG_ME_GET]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
