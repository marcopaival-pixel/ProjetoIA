import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { encryptAtRest } from "@/lib/secrets/vault";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: RouteParams) {
  try {
    await requireSuperAdmin();
    const { id: organizationId } = await params;
    const body = await req.json();
    const connectionUrl = String(body.connectionUrl ?? "").trim();

    if (!connectionUrl.startsWith("postgresql://")) {
      return NextResponse.json({ error: "URL PostgreSQL inválida." }, { status: 400 });
    }

    const org = await db.organization.findUnique({ where: { id: organizationId } });
    if (!org) return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });

    await db.organization.update({
      where: { id: organizationId },
      data: { dbIsolation: "DEDICATED" },
    });

    const record = await db.tenantDatabase.upsert({
      where: { organizationId },
      create: {
        organizationId,
        connectionUrlEnc: encryptAtRest(connectionUrl)!,
        status: "PROVISIONING",
      },
      update: {
        connectionUrlEnc: encryptAtRest(connectionUrl)!,
        status: "PROVISIONING",
      },
    });

    await db.tenantDatabase.update({
      where: { id: record.id },
      data: { status: "ACTIVE", lastHealthCheck: new Date() },
    });

    return NextResponse.json({ success: true, organizationId, status: "ACTIVE" });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    await requireSuperAdmin();
    const { id: organizationId } = await params;

    const record = await db.tenantDatabase.findUnique({
      where: { organizationId },
      select: {
        id: true,
        status: true,
        schemaVersion: true,
        lastHealthCheck: true,
        createdAt: true,
        organization: { select: { dbIsolation: true, slug: true } },
      },
    });

    return NextResponse.json({ tenantDatabase: record });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
