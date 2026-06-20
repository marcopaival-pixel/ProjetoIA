import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-access";
import {
  disableTotp,
  enableTotp,
  generateTotpSecret,
  getTotpUri,
  savePendingTotpSecret,
  verifyUserTotp,
} from "@/lib/security/mfa";
import QRCode from "qrcode";

export async function GET() {
  try {
    const session = await requireSuperAdmin();
    const secret = generateTotpSecret();
    await savePendingTotpSecret(session.user.id, secret);

    const uri = getTotpUri(session.user.email ?? "admin", secret);
    const qrDataUrl = await QRCode.toDataURL(uri);

    return NextResponse.json({ secret, uri, qrDataUrl });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSuperAdmin();
    const body = await req.json();
    const code = String(body.code ?? "").trim();
    const secret = String(body.secret ?? "").trim();

    if (!secret || !code) {
      return NextResponse.json({ error: "Secret e código são obrigatórios." }, { status: 400 });
    }

    const ok = await enableTotp(session.user.id, secret, code);
    if (!ok) {
      return NextResponse.json({ error: "Código inválido." }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE() {
  try {
    const session = await requireSuperAdmin();
    await disableTotp(session.user.id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
