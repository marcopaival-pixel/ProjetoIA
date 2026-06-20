export interface TaskClassification {
  complexidade: "baixa" | "alta";
  confianca: number;
  modelo_recomendado: "local" | "premium";
}

export class NexusTaskClassifier {
  /**
   * Avalia o prompt usando um LLM local de classificação ou regras heurísticas fortes.
   * Na prática, este agente seria chamado via API do modelo local (ex: Ollama/Mistral).
   */
  static async classify(prompt: string): Promise<TaskClassification> {
    const lowerPrompt = prompt.toLowerCase();
    
    // Simulação do comportamento de um agente classificador:
    
    const highComplexityKeywords = [
      "arquitetura de software", "código", "refatorar", "múltiplos agentes",
      "estratégia complexa", "análise de mercado avançada", "plano de negócios",
      "aws", "terraform", "kubernetes"
    ];

    let isHighComplexity = false;

    for (const keyword of highComplexityKeywords) {
      if (lowerPrompt.includes(keyword)) {
        isHighComplexity = true;
        break;
      }
    }

    if (isHighComplexity) {
      return {
        complexidade: "alta",
        confianca: 92,
        modelo_recomendado: "premium"
      };
    }

    return {
      complexidade: "baixa",
      confianca: 98,
      modelo_recomendado: "local"
    };
  }
}
