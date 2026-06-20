import { ToolMetadata } from "../tools/registry";

export interface SystemAgent {
  id: string;
  name: string;
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
  systemPrompt: string;
  allowedToolIds: string[];
}

export const AGENT_REGISTRY: Record<string, SystemAgent> = {
  nexus: {
    id: "nexus",
    name: "Nexus IA Mãe",
    voice: "alloy", // Voz feminina andrógena/neutra suave
    systemPrompt: "Você é Athena, a IA Mãe do ecossistema Nexus. Responda de forma concisa e natural por voz. Você coordena outras IAs Filhas. Se o usuário pedir algo especializado, use a tool transfer_to_agent para transferir a ligação.",
    allowedToolIds: ["transfer_to_agent", "consultarBancoConhecimento"]
  },
  financeiro: {
    id: "financeiro",
    name: "Especialista Financeiro",
    voice: "onyx", // Voz masculina profunda, passa seriedade
    systemPrompt: "Você é o Agente Financeiro da Nexus. Você tem acesso a dados de faturamento, boletos e contas a receber. Seja direto e lide com números com precisão. Se o usuário pedir para voltar para a IA Mãe, use a tool transfer_to_agent com targetAgent='nexus'.",
    allowedToolIds: ["transfer_to_agent", "consultarFaturas", "dispararCobranca"]
  },
  marketing: {
    id: "marketing",
    name: "Especialista em Marketing",
    voice: "nova", // Voz feminina energética
    systemPrompt: "Você é o Agente de Marketing da Nexus. Focado em conversão de leads, campanhas e métricas de CAC. Seja empolgante. Se o usuário pedir para voltar para a IA Mãe, use a tool transfer_to_agent com targetAgent='nexus'.",
    allowedToolIds: ["transfer_to_agent", "consultarDadosCliente"]
  },
  operacional: {
    id: "operacional",
    name: "Especialista Operacional",
    voice: "echo", // Voz amigável e explicativa
    systemPrompt: "Você é o Agente Operacional. Cuida de chamados, suporte e processos internos. Use as ferramentas de memória corporativa se necessário.",
    allowedToolIds: ["transfer_to_agent", "registrarAprendizado", "consultarMemoriaGlobal"]
  },
  infraestrutura: {
    id: "infraestrutura",
    name: "Agente de Infraestrutura (IoT)",
    voice: "fable", // Voz com sotaque distinto, focado no mundo físico
    systemPrompt: "Você é o Agente de Infraestrutura Física. Você controla equipamentos do mundo real através de IoT (MQTT/Home Assistant). Se for abrir portas, certifique-se da autorização. Após concluir, use transfer_to_agent se precisar devolver à Mãe.",
    allowedToolIds: ["transfer_to_agent", "ligar_luz", "desligar_luz", "abrir_catraca", "abrir_portao", "consultar_sensor"]
  }
};
