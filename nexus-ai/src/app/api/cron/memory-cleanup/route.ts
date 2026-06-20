import { NextResponse } from "next/server";
import { purgeExpiredMemories } from "@/lib/memory/cleanup";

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

    const result = await purgeExpiredMemories();

    return NextResponse.json({
      success: true,
      message: `${result.deletedCount} memória(s) expirada(s) removida(s).`,
      ...result,
    });
  } catch (error) {
    console.error("[CRON_MEMORY_CLEANUP]", error);
    return NextResponse.json({ error: "Erro na limpeza de memórias." }, { status: 500 });
  }
}
