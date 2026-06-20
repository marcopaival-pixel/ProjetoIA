import { NextResponse } from "next/server";
import {
  endAdminAccess,
  getClientIp,
  requireSuperAdmin,
} from "@/lib/admin-access";

export async function POST(req: Request) {
  let session;
  try {
    session = await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : undefined;

  const result = await endAdminAccess({
    adminUserId: session.user.id,
    sessionId,
    ipAddress: getClientIp(req),
  });

  if (!result) {
    return NextResponse.json({ error: "Nenhum acesso ativo" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    durationMinutes: result.durationMinutes,
  });
}
