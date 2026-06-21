/**
 * Utilitário de Observabilidade e Logging Estruturado (JSON para Produção).
 */

export type LogLevel = "info" | "warn" | "error" | "debug";

export interface LogPayload {
  message: string;
  level: LogLevel;
  timestamp: string;
  context?: string;
  error?: any;
  metadata?: Record<string, unknown>;
}

export class Logger {
  private static getSessionDetails() {
    return {
      pid: process.pid,
      env: process.env.NODE_ENV || "development",
    };
  }

  private static formatMessage(level: LogLevel, message: string, context?: string, error?: any, metadata?: Record<string, unknown>): LogPayload {
    return {
      message,
      level,
      timestamp: new Date().toISOString(),
      context,
      error: error ? {
        message: error.message,
        stack: error.stack,
        name: error.name,
        ...error,
      } : undefined,
      metadata: {
        ...this.getSessionDetails(),
        ...metadata,
      },
    };
  }

  private static writeLog(payload: LogPayload) {
    if (process.env.NODE_ENV === "production") {
      // Produção: Logs estruturados em formato JSON (perfeito para Datadog, ELK, CloudWatch, etc)
      console.log(JSON.stringify(payload));
    } else {
      // Desenvolvimento: Logs amigáveis para leitura
      const colorMap: Record<LogLevel, string> = {
        info: "\x1b[32m[INFO]\x1b[0m",
        warn: "\x1b[33m[WARN]\x1b[0m",
        error: "\x1b[31m[ERROR]\x1b[0m",
        debug: "\x1b[36m[DEBUG]\x1b[0m",
      };
      const contextStr = payload.context ? ` \x1b[35m(${payload.context})\x1b[0m` : "";
      console.log(`${colorMap[payload.level]}${contextStr}: ${payload.message}`);
      if (payload.error) {
        console.error(payload.error);
      }
    }
  }

  static info(message: string, context?: string, metadata?: Record<string, unknown>) {
    this.writeLog(this.formatMessage("info", message, context, undefined, metadata));
  }

  static warn(message: string, context?: string, metadata?: Record<string, unknown>) {
    this.writeLog(this.formatMessage("warn", message, context, undefined, metadata));
  }

  static error(message: string, error?: any, context?: string, metadata?: Record<string, unknown>) {
    this.writeLog(this.formatMessage("error", message, context, error, metadata));
  }

  static debug(message: string, context?: string, metadata?: Record<string, unknown>) {
    if (process.env.NODE_ENV !== "production") {
      this.writeLog(this.formatMessage("debug", message, context, undefined, metadata));
    }
  }

  /**
   * Coleta métricas de consumo de CPU, Memória e status de conexões para monitoramento de saúde.
   */
  static getMetrics() {
    const memory = process.memoryUsage();
    const cpu = process.cpuUsage();
    return {
      timestamp: new Date().toISOString(),
      memory: {
        rss: `${Math.round(memory.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(memory.external / 1024 / 1024)} MB`,
      },
      cpu: {
        user: `${Math.round(cpu.user / 1000)} ms`,
        system: `${Math.round(cpu.system / 1000)} ms`,
      },
      uptime: `${Math.round(process.uptime())} s`,
    };
  }
}
