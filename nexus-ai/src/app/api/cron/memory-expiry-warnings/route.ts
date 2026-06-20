import { NextResponse } from "next/server";
import { sendExpiryWarnings } from "@/lib/memory/expiry-warnings";

function isAuthorized(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return process.env.NODE_ENV !== "production";

  const authHeader = req.headers.get("authorization");
  return authHeader === `Bearer ${cronSecret}`;
}

export async function GET(req: Request) {
  try {
    if (!isAuthorized(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await sendExpiryWarnings();

    return NextResponse.json({
      success: true,
      message: `${result.notifiedCount} aviso(s) de expiração gerado(s).`,
      ...result,
    });
  } catch (error) {
    console.error("[CRON_MEMORY_EXPIRY_WARNINGS]", error);
    return NextResponse.json({ error: "Erro ao gerar avisos de expiração." }, { status: 500 });
  }
}
