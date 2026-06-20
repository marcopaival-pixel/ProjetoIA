import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");

  if (!email) {
    return NextResponse.json({ error: "Email não fornecido." }, { status: 400 });
  }

  try {
    const user = await db.user.update({
      where: { email },
      data: { isSuperAdmin: true },
    });

    return NextResponse.json({ 
      success: true, 
      message: `Usuário ${email} promovido a Super Administrador com sucesso!`,
      user: { id: user.id, name: user.name, email: user.email, isSuperAdmin: user.isSuperAdmin }
    });
  } catch (error) {
    console.error("[SETUP_ADMIN]", error);
    return NextResponse.json({ error: "Falha ao promover usuário. Verifique se o email está correto." }, { status: 500 });
  }
}
