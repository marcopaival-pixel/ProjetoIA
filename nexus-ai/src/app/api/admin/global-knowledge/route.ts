import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { nexusCoreClient } from "@/lib/nexus-core-client";
import { GlobalKnowledgeError } from "@/lib/global-knowledge/service";
import { enforcePrivateAdminNetwork } from "@/lib/security/require-private-admin";

async function getActor() {
  const session = await requireSuperAdmin();
  return { userId: session.user.id, email: session.user.email };
}

export async function GET(req: NextRequest) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    await requireSuperAdmin();
    const data = await nexusCoreClient.globalKnowledge.list();
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[GLOBAL_KNOWLEDGE_GET]", error);
    return NextResponse.json({ error: "Erro ao listar Global Memory." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = enforcePrivateAdminNetwork(req);
  if (denied) return denied;

  try {
    const actor = await getActor();
    const body = await req.json();

    if (body.action === "seed") {
      const result = await nexusCoreClient.globalKnowledge.seed(actor);
      return NextResponse.json(result);
    }

    const result = await nexusCoreClient.globalKnowledge.createPackage(body, actor);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GlobalKnowledgeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[GLOBAL_KNOWLEDGE_POST]", error);
    return NextResponse.json({ error: "Erro ao criar pacote." }, { status: 500 });
  }
}
