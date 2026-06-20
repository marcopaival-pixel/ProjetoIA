import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-access";
import {
  markSpecializationReady,
  publishSpecialization,
  archiveSpecialization,
} from "@/lib/specializations/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;
    const { action } = await req.json();

    if (action === "ready") {
      const specialization = await markSpecializationReady(id);
      if (!specialization) {
        return NextResponse.json({ error: "Não encontrada." }, { status: 404 });
      }
      return NextResponse.json({ specialization });
    }

    if (action === "publish") {
      const specialization = await publishSpecialization(id, session?.user?.id);
      if (!specialization) {
        return NextResponse.json({ error: "Não encontrada." }, { status: 404 });
      }
      return NextResponse.json({ specialization });
    }

    if (action === "archive") {
      const specialization = await archiveSpecialization(id);
      if (!specialization) {
        return NextResponse.json({ error: "Não encontrada." }, { status: 404 });
      }
      return NextResponse.json({ specialization });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro na operação.";
    console.error("[ADMIN_SPECIALIZATIONS_ACTION]", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
