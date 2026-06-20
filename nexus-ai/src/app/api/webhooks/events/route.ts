import { NextRequest, NextResponse } from "next/server";
import { EventBus, EventType } from "@/lib/events/event-bus";

// Endpoint de integração (Webhook) para sistemas externos ou CRMs 
// acodarem a IA proativamente (Ex: RD Station, Stripe, Pipedrive).
export async function POST(req: NextRequest) {
  try {
    // Autenticação mock para o MVP
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized. Missing Token." }, { status: 401 });
    }

    const body = await req.json();
    const { organizationId, type, data } = body as { organizationId: string, type: EventType, data: any };

    if (!organizationId || !type || !data) {
      return NextResponse.json({ error: "Missing required payload fields: organizationId, type, data" }, { status: 400 });
    }

    // A chamada é não-bloqueante (Promise solta) para que o sistema de terceiros não espere o processamento do LLM
    EventBus.trigger({ organizationId, type, data }).catch(console.error);

    // Retorna OK instantaneamente
    return NextResponse.json({ 
      success: true, 
      message: `Nexus Event Triggered: ${type}. Agent assigned.`,
      timestamp: new Date().toISOString()
    }, { status: 202 });
  } catch (error) {
    console.error("[WEBHOOK_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error na orquestração de eventos" }, { status: 500 });
  }
}
