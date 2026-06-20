import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-access";
import {
  createSpecialization,
  listPackagesForLab,
  listSpecializations,
} from "@/lib/specializations/service";

export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const status = req.nextUrl.searchParams.get("status") as
      | "DRAFT"
      | "READY"
      | "PUBLISHED"
      | "ARCHIVED"
      | null;

    const [specializations, packages] = await Promise.all([
      listSpecializations(status ?? undefined),
      listPackagesForLab(),
    ]);

    return NextResponse.json({ specializations, packages });
  } catch (error) {
    console.error("[ADMIN_SPECIALIZATIONS_GET]", error);
    return NextResponse.json({ error: "Erro ao listar especializações." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    if (!body.name || !body.segment || !body.description) {
      return NextResponse.json(
        { error: "Nome, segmento e descrição são obrigatórios." },
        { status: 400 }
      );
    }

    const specialization = await createSpecialization({
      ...body,
      createdById: session?.user?.id,
    });

    return NextResponse.json({ specialization }, { status: 201 });
  } catch (error) {
    console.error("[ADMIN_SPECIALIZATIONS_POST]", error);
    return NextResponse.json({ error: "Erro ao criar especialização." }, { status: 500 });
  }
}
