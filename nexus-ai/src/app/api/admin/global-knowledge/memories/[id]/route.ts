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

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    const actor = await getActor();
    const { id } = await params;
    const body = await req.json();
    const result = await nexusCoreClient.globalKnowledge.updateMemory(id, body, actor);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GlobalKnowledgeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Erro ao atualizar memória." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    const actor = await getActor();
    const { id } = await params;
    const result = await nexusCoreClient.globalKnowledge.deleteMemory(id, actor);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GlobalKnowledgeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Erro ao excluir memória." }, { status: 500 });
  }
}
