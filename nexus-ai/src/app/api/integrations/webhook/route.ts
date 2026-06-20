import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createHmac } from "crypto";

// Outbound webhook dispatcher
export async function POST(req: NextRequest) {
  try {
    const { event, payload, organizationId } = await req.json();

    const integrations = await db.integration.findMany({
      where: {
        organizationId,
        type: "WEBHOOK",
        isActive: true,
      },
    });

    const results = await Promise.allSettled(
      integrations.map(async (integration: any) => {
        const config = integration.config as any;
        const url = config.url as string;
        const secret = config.secret as string | undefined;
        const events = config.events as string[] | undefined;

        if (events && !events.includes(event)) return;

        const body = JSON.stringify({ event, payload, timestamp: Date.now() });

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "X-Nexus-Event": event,
        };

        if (secret) {
          const signature = createHmac("sha256", secret).update(body).digest("hex");
          headers["X-Nexus-Signature"] = `sha256=${signature}`;
        }

        const res = await fetch(url, {
          method: "POST",
          headers,
          body,
          signal: AbortSignal.timeout(10000),
        });

        return { url, status: res.status, ok: res.ok };
      })
    );

    return NextResponse.json({ dispatched: results.length });
  } catch (error) {
    console.error("[WEBHOOK]", error);
    return NextResponse.json({ error: "Webhook dispatch error" }, { status: 500 });
  }
}
