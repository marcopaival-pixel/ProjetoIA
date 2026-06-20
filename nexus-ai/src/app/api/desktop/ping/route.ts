import { NextRequest, NextResponse } from "next/server";
import { desktopCorsHeaders, withDesktopCors } from "@/lib/desktop/context";

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: desktopCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  return withDesktopCors(
    NextResponse.json({ ok: true, service: "nexus-ai", desktop: true }),
    req.headers.get("origin")
  );
}
