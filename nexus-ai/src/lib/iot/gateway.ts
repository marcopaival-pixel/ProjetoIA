import mqtt, { MqttClient } from "mqtt";
import { prisma } from "@/lib/prisma";

export class NexusPhysicalGateway {
  private static client: MqttClient | null = null;

  static connect() {
    if (this.client) return;

    // Em produção, viria do .env (ex: mqtt://homeassistant.local:1883)
    const brokerUrl = process.env.MQTT_BROKER_URL || "mqtt://localhost:1883";
    
    this.client = mqtt.connect(brokerUrl, {
      username: process.env.MQTT_USERNAME,
      password: process.env.MQTT_PASSWORD,
    });

    this.client.on("connect", () => {
      console.log("[PHYSICAL_GATEWAY] Conectado à rede IoT / Home Assistant via MQTT.");
    });

    this.client.on("error", (error) => {
      console.error("[PHYSICAL_GATEWAY] Erro na rede IoT:", error);
    });
  }

  /**
   * Executa uma ação física e registra auditoria rigorosa
   */
  static async executePhysicalAction(
    organizationId: string, 
    toolName: string, 
    topic: string, 
    payload: object, 
    securityLevel: number
  ) {
    if (!this.client || !this.client.connected) {
      this.connect(); // Tenta reconectar
    }

    const payloadString = JSON.stringify(payload);

    // 1. Emite o comando MQTT
    if (this.client) {
      this.client.publish(topic, payloadString);
    }

    // 2. Registra na CorporateMemory (Obrigatório)
    await prisma.corporateMemory.create({
      data: {
        organizationId,
        decisionType: "PHYSICAL_ACTION",
        description: `Ação Física [${toolName}] Nível ${securityLevel} executada.`,
        resultContext: `Tópico: ${topic} | Payload: ${payloadString}`,
        lessonsLearned: securityLevel >= 3 ? "Ação Crítica Executada." : null
      }
    });

    console.log(`[PHYSICAL_GATEWAY] Ação ${toolName} disparada. Tópico: ${topic}`);
    return { success: true, topic, payload, status: "DISPATCHED" };
  }
}
