import { NextRequest, NextResponse } from "next/server";
import { desktopCorsHeaders, getDesktopContext, withDesktopCors } from "@/lib/desktop/context";

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: desktopCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin");
  const ctx = await getDesktopContext(req);
  if (!ctx) {
    return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
  }

  return withDesktopCors(
    NextResponse.json({
      ok: true,
      service: "athenas-desktop",
      version: "0.1.0",
      deviceId: ctx.deviceId,
      organizationId: ctx.organizationId,
    }),
    origin
  );
}
