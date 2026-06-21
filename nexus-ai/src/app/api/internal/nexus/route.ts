import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { NexusOrchestrator } from "@/lib/nexus/orchestrator";

export async function POST(req: Request) {
  try {
    const secret = req.headers.get("x-nexus-internal-secret");
    const expectedSecret = process.env.NEXUS_INTERNAL_SECRET || "nexus-internal-secret-dev";

    if (secret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized access to Nexus Internal API" }, { status: 401 });
    }

    const body = await req.json();
    const { childAIId, taskDescription, agentType } = body;

    if (!childAIId || !taskDescription) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Identify the Child AI
    const childAI = await db.childAI.findUnique({
      where: { id: childAIId },
      include: { organization: true },
    });

    if (!childAI) {
      return NextResponse.json({ error: "Child AI not found" }, { status: 404 });
    }

    // Process the task using Nexus / Agent
    const nexus = await NexusOrchestrator.getGlobalNexus();
    if (!nexus) {
      return NextResponse.json({ error: "Nexus core not initialized" }, { status: 500 });
    }

    let assignedAgent = null;
    if (agentType) {
      assignedAgent = await db.specializedAgent.findFirst({
        where: { motherAIId: (nexus as any).id, type: agentType as any, isActive: true },
      });
    }

    // In a real scenario, here we would use OpenAI or another LLM
    // to process the taskDescription with the specialized agent prompt.
    // For now, we simulate a response.
    
    const responseData = {
      status: "success",
      message: `Nexus processou a tarefa via ${assignedAgent ? assignedAgent.name : "Core"}.`,
      result: `Resultado simulado para a tarefa: ${taskDescription}`,
      processedBy: assignedAgent ? assignedAgent.id : nexus.id,
    };

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error("Nexus Internal API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
