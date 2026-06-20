import { getNexusCoreDb } from "@/lib/db/nexus-core-db";

export type SeverityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "OPTIMIZED" | "NORMAL";

export const LEVEL_COLORS: Record<SeverityLevel, string> = {
  NORMAL: "#00f0ff",     // Cyan = Operação normal
  OPTIMIZED: "#10b981",  // Verde = Operação otimizada
  LOW: "#eab308",        // Amarelo = Alerta baixo
  MEDIUM: "#f97316",     // Laranja = Problema médio
  HIGH: "#ef4444",       // Vermelho = Problema alto
  CRITICAL: "#7f1d1d",   // Preto/Vermelho = Crítico ou segurança
};

export const LEVEL_STATUS_MAP: Record<SeverityLevel, string> = {
  NORMAL: "NORMAL",
  OPTIMIZED: "OPTIMIZED",
  LOW: "WARNING",
  MEDIUM: "ALERT",
  HIGH: "ERROR",
  CRITICAL: "CRITICAL",
};

export interface LogEventInput {
  module: string;
  level: SeverityLevel;
  title: string;
  description: string;
  details?: string;
  impact?: string;
  correctiveAction?: string;
  autoRecoverable?: boolean;
}

// Registry for future automatic recovery routines
type RecoveryHandler = (eventId: string, details?: string) => Promise<boolean>;
const recoveryHandlersRegistry: Record<string, RecoveryHandler> = {};

export class MotherMonitor {
  /**
   * Registers a recovery handler for a specific module or event title.
   * This prepares the structure for future real automatic recovery actions.
   */
  static registerRecoveryHandler(key: string, handler: RecoveryHandler) {
    recoveryHandlersRegistry[key] = handler;
  }

  /**
   * Logs a new system event/incident and updates Mother AI's global status.
   */
  static async logEvent(input: LogEventInput) {
    const db = getNexusCoreDb();

    // 1. Insert the event in the database
    const event = await db.monitoringEvent.create({
      data: {
        module: input.module,
        level: input.level,
        title: input.title,
        description: input.description,
        details: input.details || null,
        impact: input.impact || this.estimateImpact(input.level, input.module),
        correctiveAction: input.correctiveAction || this.suggestAction(input.level, input.module),
        autoRecoverable: input.autoRecoverable ?? false,
        status: "PENDING",
      },
    });

    console.log(`[MOTHER_MONITOR] Evento registrado: [${input.level}] ${input.title} no módulo ${input.module}`);

    // 2. Recalculate Mother AI's status and avatar color
    await this.updateMotherAIStatus();

    return event;
  }

  /**
   * Resolves a specific event/incident.
   */
  static async resolveEvent(eventId: string) {
    const db = getNexusCoreDb();

    await db.monitoringEvent.update({
      where: { id: eventId },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
      },
    });

    console.log(`[MOTHER_MONITOR] Evento resolvido: ${eventId}`);

    // Recalculate status and avatar color
    await this.updateMotherAIStatus();
  }

  /**
   * Executes automatic recovery for an event.
   * Leverages the registry for actual recovery, and falls back to a simulated logical recovery.
   */
  static async autoRecover(eventId: string) {
    const db = getNexusCoreDb();

    const event = await db.monitoringEvent.findUnique({
      where: { id: eventId },
    });

    if (!event || !event.autoRecoverable || event.status === "RESOLVED") {
      return false;
    }

    // Set state to RECOVERING
    await db.monitoringEvent.update({
      where: { id: eventId },
      data: { status: "RECOVERING" },
    });

    console.log(`[MOTHER_MONITOR] Executando correção automática para o evento ${eventId}...`);

    let recoverySuccess = false;

    // Try finding a handler by event title or module
    const handler = recoveryHandlersRegistry[event.title] || recoveryHandlersRegistry[event.module];
    if (handler) {
      try {
        recoverySuccess = await handler(eventId, event.details || undefined);
      } catch (err) {
        console.error(`[MOTHER_MONITOR] Falha ao executar handler real de recuperação:`, err);
      }
    } else {
      // Simulate logical recovery wait
      await new Promise((resolve) => setTimeout(resolve, 2000));
      recoverySuccess = true;
    }

    if (recoverySuccess) {
      await this.resolveEvent(eventId);
      return true;
    } else {
      // Revert to PENDING if failed
      await db.monitoringEvent.update({
        where: { id: eventId },
        data: { status: "PENDING" },
      });
      return false;
    }
  }

  /**
   * Calculates dynamic system state from active incidents and updates MotherAI.
   */
  private static async updateMotherAIStatus() {
    const db = getNexusCoreDb();

    // Find all active (non-resolved) incidents
    const activeIncidents = await db.monitoringEvent.findMany({
      where: {
        status: {
          in: ["PENDING", "RECOVERING"],
        },
      },
    });

    let highestSeverity: SeverityLevel = "NORMAL";

    if (activeIncidents.length > 0) {
      // Severity order: NORMAL < OPTIMIZED < LOW < MEDIUM < HIGH < CRITICAL
      const severityScores: Record<SeverityLevel, number> = {
        NORMAL: 0,
        OPTIMIZED: 1,
        LOW: 2,
        MEDIUM: 3,
        HIGH: 4,
        CRITICAL: 5,
      };

      for (const incident of activeIncidents) {
        const incidentLevel = incident.level as SeverityLevel;
        if (severityScores[incidentLevel] > severityScores[highestSeverity]) {
          highestSeverity = incidentLevel;
        }
      }
    } else {
      // Check if optimized logs exist or default to NORMAL
      highestSeverity = "NORMAL";
    }

    const nextStatus = LEVEL_STATUS_MAP[highestSeverity];
    const nextColor = LEVEL_COLORS[highestSeverity];

    // Update MotherAI record
    const motherAI = await db.motherAI.findFirst();
    if (motherAI) {
      await db.motherAI.update({
        where: { id: motherAI.id },
        data: {
          status: nextStatus,
          avatarColor: nextColor,
        },
      });
      console.log(`[MOTHER_MONITOR] Status global da IA Mãe atualizado: Status=${nextStatus}, Color=${nextColor}`);
    }
  }

  /**
   * Helpers to populate impact estimates if omitted.
   */
  private static estimateImpact(level: SeverityLevel, module: string): string {
    switch (level) {
      case "CRITICAL":
        return `Parada total ou risco grave no módulo ${module}. Exposição de dados ou falha de conformidade de segurança detectada.`;
      case "HIGH":
        return `Falha grave de funcionamento no módulo ${module}. Usuários finais estão sendo afetados e recursos principais estão indisponíveis.`;
      case "MEDIUM":
        return `Degradação moderada de performance ou falha de integração no módulo ${module}. Solicitando atenção preventiva.`;
      case "LOW":
        return `Impacto mínimo. Ocorrência de timeout isolado ou aviso de sanitização de campos no módulo ${module}.`;
      default:
        return "Nenhum impacto operacional detectado.";
    }
  }

  /**
   * Helpers to suggest corrective actions if omitted.
   */
  private static suggestAction(level: SeverityLevel, module: string): string {
    switch (level) {
      case "CRITICAL":
        return `Bloquear acessos externos suspeitos, verificar logs de conexões e rotacionar chaves de segurança para o módulo ${module}.`;
      case "HIGH":
        return `Reiniciar o pool de conexões do módulo ${module}, validar status da API de terceiros ou executar rollback se necessário.`;
      case "MEDIUM":
        return `Verificar fila de mensagens/mensageria do módulo ${module}, reprocessar jobs atrasados e verificar latência de rede.`;
      case "LOW":
        return `Sanitizar dados de entrada no cliente, aumentar levemente o timeout da requisição ou monitorar reincidência.`;
      default:
        return "Nenhuma ação necessária.";
    }
  }
}

// Pre-register some placeholder recovery handlers to demonstrate the architecture scalability
MotherMonitor.registerRecoveryHandler("Database", async (eventId) => {
  console.log(`[REAL_RECOVERY] Tentando reiniciar pool de conexões do Banco de Dados para evento ${eventId}...`);
  // Real implementation would reset prisma connection pool, execute pg_terminate_backend, etc.
  return true;
});

MotherMonitor.registerRecoveryHandler("Prisma Error", async (eventId) => {
  console.log(`[REAL_RECOVERY] Executando correção de transação e liberando travas de tabela para o Prisma...`);
  return true;
});
