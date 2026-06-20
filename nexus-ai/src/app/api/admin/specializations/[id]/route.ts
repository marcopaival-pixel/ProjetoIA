import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import {
  archiveSpecialization,
  deleteSpecialization,
  getSpecialization,
  updateSpecialization,
} from "@/lib/specializations/service";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const specialization = await getSpecialization(id);
  if (!specialization) {
    return NextResponse.json({ error: "Não encontrada." }, { status: 404 });
  }

  return NextResponse.json({ specialization });
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const specialization = await updateSpecialization(id, body);
    if (!specialization) {
      return NextResponse.json({ error: "Não encontrada." }, { status: 404 });
    }
    return NextResponse.json({ specialization });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao atualizar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const ok = await deleteSpecialization(id);
    if (!ok) return NextResponse.json({ error: "Não encontrada." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao excluir.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
