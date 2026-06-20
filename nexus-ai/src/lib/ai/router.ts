import { NexusTaskClassifier } from "./agents/taskClassifier";

export class NexusAIRouter {
  /**
   * Decide qual modelo utilizar com base em regras rápidas ou classificação local.
   */
  static async routeRequest(prompt: string, category?: string): Promise<"local" | "premium"> {
    // 1. Primeira Camada: Regras Rápidas
    const localCategories = [
      "atendimento", "academia_master", "consultas_operacionais",
      "relatorios", "crm", "whatsapp", "financeiro", "dashboards", "faq"
    ];

    if (category && localCategories.includes(category.toLowerCase())) {
      console.log(`[AI Router] Fast Rule matched category '${category}'. Routing to LOCAL.`);
      return "local";
    }

    // 2. Segunda Camada: Classificador Local
    console.log("[AI Router] No fast rule matched. Invoking Nexus Task Classifier...");
    const classification = await NexusTaskClassifier.classify(prompt);

    console.log(`[AI Router] Classification Result: Complexity=${classification.complexidade}, Recommended=${classification.modelo_recomendado}, Confidence=${classification.confianca}%`);
    
    // Registrar decisão de roteamento (auditoria)
    this.logRoutingDecision(prompt, classification.modelo_recomendado, classification.complexidade);

    return classification.modelo_recomendado;
  }

  private static logRoutingDecision(prompt: string, routedTo: string, complexity: string) {
    // Em produção, isso alimentará uma tabela de auditoria ou Prometheus/Grafana
    console.log(`[Audit] Routing Decision Logged: Dest=${routedTo}, Complexity=${complexity}`);
  }
}
