import { PlaybookEngine } from "./playbook-graph";
import { prisma } from "@/lib/prisma";

export type EventType = "LEAD_CREATED" | "INVOICE_OVERDUE" | "STUDENT_ABSENT" | "SYSTEM_ALERT";

export interface SystemEvent {
  organizationId: string;
  type: EventType;
  data: any;
}

export class EventBus {
  static async trigger(event: SystemEvent) {
    console.log(`[EVENT_BUS] Evento capturado e enfileirado: ${event.type} para org: ${event.organizationId}`);

    // Cria um registro de corrida do Playbook para persistir o Estado do LangGraph
    const runRecord = await prisma.nexusPlaybookRun.create({
      data: {
        organizationId: event.organizationId,
        eventType: event.type,
        status: "RUNNING",
      }
    });

    console.log(`[EVENT_BUS] PlaybookRun criado: ${runRecord.id}. Iniciando StateGraph...`);

    // Invoca o motor LangGraph (Opção A aprovada pelo usuário)
    const resultState = await PlaybookEngine.invoke({
      organizationId: event.organizationId,
      eventType: event.type,
      eventData: event.data,
      analysisResult: "",
      actionPlan: [],
      executionStatus: "PENDING",
      finalMessage: ""
    });

    // Atualiza o registro final
    await prisma.nexusPlaybookRun.update({
      where: { id: runRecord.id },
      data: {
        status: resultState.executionStatus === "COMPLETED" ? "COMPLETED" : "FAILED",
        currentState: JSON.stringify(resultState)
      }
    });

    console.log(`[EVENT_BUS] Evento ${event.type} processado via Grafo. Status Final: ${resultState.executionStatus}`);
    return resultState;
  }
}
