import { NexusPhysicalGateway } from "./gateway";

export interface PhysicalToolMetadata {
  id: string;
  name: string;
  description: string;
  securityLevel: 1 | 2 | 3 | 4; // 1: Leitura, 2: Baixo Risco (Luzes), 3: Alto Risco (Portas), 4: Crítico
  execute: (args: any, context: { organizationId: string }) => Promise<any>;
}

export const PHYSICAL_TOOL_REGISTRY: Record<string, PhysicalToolMetadata> = {
  consultar_sensor: {
    id: "consultar_sensor",
    name: "Consultar Sensor",
    description: "Lê o estado atual de um sensor (temperatura, presença).",
    securityLevel: 1,
    execute: async (args: { topic: string }, context) => {
      // Normalmente escutaria o MQTT ou via API REST do HA
      return { status: "OK", value: 24.5, unit: "C" }; 
    }
  },
  ligar_luz: {
    id: "ligar_luz",
    name: "Ligar Iluminação",
    description: "Acende as luzes de um ambiente específico.",
    securityLevel: 2,
    execute: async (args: { environmentId: string }, context) => {
      return await NexusPhysicalGateway.executePhysicalAction(
        context.organizationId,
        "ligar_luz",
        `nexus/${context.organizationId}/lights/${args.environmentId}/set`,
        { state: "ON" },
        2
      );
    }
  },
  desligar_luz: {
    id: "desligar_luz",
    name: "Desligar Iluminação",
    description: "Apaga as luzes de um ambiente.",
    securityLevel: 2,
    execute: async (args: { environmentId: string }, context) => {
      return await NexusPhysicalGateway.executePhysicalAction(
        context.organizationId,
        "desligar_luz",
        `nexus/${context.organizationId}/lights/${args.environmentId}/set`,
        { state: "OFF" },
        2
      );
    }
  },
  abrir_catraca: {
    id: "abrir_catraca",
    name: "Abrir Catraca / Controle de Acesso",
    description: "Libera a catraca para um aluno/cliente validado.",
    securityLevel: 3,
    execute: async (args: { userId: string, deviceId: string }, context) => {
      return await NexusPhysicalGateway.executePhysicalAction(
        context.organizationId,
        "abrir_catraca",
        `nexus/${context.organizationId}/access/${args.deviceId}/command`,
        { command: "OPEN", targetUser: args.userId },
        3
      );
    }
  },
  abrir_portao: {
    id: "abrir_portao",
    name: "Abrir Portão Principal",
    description: "Abre o portão físico do estacionamento ou fachada.",
    securityLevel: 3,
    execute: async (args: { deviceId: string }, context) => {
      return await NexusPhysicalGateway.executePhysicalAction(
        context.organizationId,
        "abrir_portao",
        `nexus/${context.organizationId}/gates/${args.deviceId}/command`,
        { command: "OPEN" },
        3
      );
    }
  }
};
