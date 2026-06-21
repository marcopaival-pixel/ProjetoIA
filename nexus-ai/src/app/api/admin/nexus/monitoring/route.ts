import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getNexusCoreDb } from "@/lib/db/nexus-core-db";
import { MotherMonitor, type SeverityLevel } from "@/lib/mother-ai/monitor";

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isSuperAdmin) {
    return null;
  }
  return session;
}

/**
 * GET /api/admin/nexus/monitoring
 * List recent events and Mother AI's current status and color.
 */
export async function GET() {
  try {
    const session = await requireSuperAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acesso restrito à plataforma Athenas." },
        { status: 403 }
      );
    }

    const db = getNexusCoreDb();
    const { Logger } = await import("@/lib/observability/logger");
    
    // Fetch Mother AI
    const motherAI = await db.motherAI.findFirst();
    
    // Fetch last 100 events
    const events = await db.monitoringEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    // Count blocked prompt injections/exfiltrations
    const blockedCount = await db.gatewayAuditLog.count({
      where: { status: "BLOCKED" },
    });

    return NextResponse.json({
      motherAI: motherAI ? {
        id: motherAI.id,
        name: motherAI.name,
        status: motherAI.status || "NORMAL",
        avatarColor: motherAI.avatarColor || "#00f0ff",
      } : null,
      events,
      metrics: Logger.getMetrics(),
      blockedCount,
    });
  } catch (error) {
    console.error("[MONITORING_GET]", error);
    return NextResponse.json({ error: "Failed to fetch monitoring data" }, { status: 500 });
  }
}

/**
 * POST /api/admin/nexus/monitoring
 * Report a new incident from any system module.
 * No strict session authentication on POST to allow automated/background logging, 
 * but validates level and details.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { module, level, title, description, details, impact, correctiveAction, autoRecoverable } = body;

    if (!module || !level || !title || !description) {
      return NextResponse.json({ error: "Campos obrigatórios ausentes" }, { status: 400 });
    }

    const validLevels: SeverityLevel[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL", "OPTIMIZED", "NORMAL"];
    if (!validLevels.includes(level)) {
      return NextResponse.json({ error: `Nível inválido: ${level}` }, { status: 400 });
    }

    const event = await MotherMonitor.logEvent({
      module,
      level: level as SeverityLevel,
      title,
      description,
      details,
      impact,
      correctiveAction,
      autoRecoverable: Boolean(autoRecoverable),
    });

    return NextResponse.json({ success: true, event });
  } catch (error) {
    console.error("[MONITORING_POST]", error);
    return NextResponse.json({ error: "Failed to log event" }, { status: 500 });
  }
}

/**
 * PUT /api/admin/nexus/monitoring
 * Trigger incident recovery or resolution.
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await requireSuperAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acesso restrito à plataforma Athenas." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { eventId, action } = body;

    if (!eventId || !action) {
      return NextResponse.json({ error: "Campos eventId e action são obrigatórios" }, { status: 400 });
    }

    if (action === "resolve") {
      await MotherMonitor.resolveEvent(eventId);
      return NextResponse.json({ success: true });
    } else if (action === "recover") {
      const recovered = await MotherMonitor.autoRecover(eventId);
      return NextResponse.json({ success: true, recovered });
    } else {
      return NextResponse.json({ error: "Ação desconhecida" }, { status: 400 });
    }
  } catch (error) {
    console.error("[MONITORING_PUT]", error);
    return NextResponse.json({ error: "Failed to perform action on event" }, { status: 500 });
  }
}
