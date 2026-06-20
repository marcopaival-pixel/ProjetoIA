import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { verifyUserTotp } from "@/lib/security/mfa";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const code = String(body.code ?? "").trim();

  const valid = await verifyUserTotp(session.user.id, code);
  if (!valid) {
    return NextResponse.json({ error: "Código inválido." }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
