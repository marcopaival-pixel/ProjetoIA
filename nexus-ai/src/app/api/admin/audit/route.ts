import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/admin-access";

export async function GET(req: Request) {
  try {
    await requireSuperAdmin();
  } catch {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") ?? "audit";
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 200);

  if (type === "history") {
    const sessions = await db.adminAccessSession.findMany({
      take: limit,
      orderBy: { startedAt: "desc" },
      include: {
        adminUser: { select: { name: true, email: true } },
        organization: { select: { name: true } },
      },
    });

    return NextResponse.json({
      sessions: sessions.map((session) => ({
        id: session.id,
        adminName: session.adminUser.name || session.adminUser.email,
        organizationName: session.organization.name,
        mode: session.mode,
        reason: session.reason,
        ipAddress: session.ipAddress,
        startedAt: session.startedAt.toISOString(),
        endedAt: session.endedAt?.toISOString() ?? null,
        durationMinutes: session.endedAt
          ? Math.max(
              1,
              Math.round(
                (session.endedAt.getTime() - session.startedAt.getTime()) / 60000
              )
            )
          : null,
      })),
    });
  }

  const logs = await db.adminAuditLog.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      adminUser: { select: { name: true, email: true } },
      organization: { select: { name: true } },
    },
  });

  return NextResponse.json({
    logs: logs.map((log) => ({
      id: log.id,
      adminName: log.adminUser.name || log.adminUser.email,
      organizationName: log.organization?.name ?? "—",
      action: log.action,
      description: log.description,
      ipAddress: log.ipAddress,
      createdAt: log.createdAt.toISOString(),
      metadata: log.metadata,
    })),
  });
}
