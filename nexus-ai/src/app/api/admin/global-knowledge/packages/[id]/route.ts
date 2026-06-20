import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { GlobalKnowledgeError } from "@/lib/global-knowledge/service";
import { enforcePrivateAdminNetwork } from "@/lib/security/require-private-admin";

type RouteParams = { params: Promise<{ id: string }> };

async function getActor() {
  const session = await requireSuperAdmin();
  return { userId: session.user.id, email: session.user.email };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    await requireSuperAdmin();
    const { id } = await params;
    const result = await nexusCoreClient.globalKnowledge.getPackage(id);
    if (!result) return NextResponse.json({ error: "Pacote não encontrado." }, { status: 404 });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Erro ao carregar pacote." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    await requireSuperAdmin();
    const { id } = await params;
    const body = await req.json();
    const result = await nexusCoreClient.globalKnowledge.updatePackage(id, body);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Erro ao atualizar pacote." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    const actor = await getActor();
    const { id } = await params;
    const body = await req.json();
    const result = await nexusCoreClient.globalKnowledge.packageAction(id, body, actor);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GlobalKnowledgeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Erro na operação." }, { status: 500 });
  }
}
