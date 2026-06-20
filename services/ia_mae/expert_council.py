import sys
import os
import json

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.ia_mae.ai_router import AIRouter

class ExpertCouncil:
    def __init__(self, router: AIRouter):
        self.router = router
        self.experts = {
            "vendas": "Especialista em Vendas: Focado em conversão, taxas de fechamento e persuasão.",
            "marketing": "Especialista em Marketing: Focado em aquisição, branding e canais de comunicação.",
            "gestao": "Especialista em Gestão de Academia: Focado em operação, retenção e custos.",
            "juridico": "Especialista Jurídico: Focado em compliance, LGPD e riscos de contratos."
        }

    async def evaluate_suggestion(self, suggestion_text: str, category: str) -> dict:
        """
        Submete uma sugestão a um painel de especialistas virtuais.
        Retorna uma análise consolidada.
        """
        
        # Selecionar especialistas baseados na categoria (simplificado para usar todos por enquanto)
        selected_experts = list(self.experts.keys())
        
        evaluations = {}
        
        for expert_id in selected_experts:
            expert_persona = self.experts[expert_id]
            
            prompt = f"""
Você é um membro do Conselho de Especialistas da Nexus IA.
Seu perfil: {expert_persona}

Analise a seguinte Sugestão de Aprendizado enviada por uma IA Filha.
Categoria: {category}
Sugestão: "{suggestion_text}"

Identifique:
1. Prós (Pontos Positivos)
2. Contras ou Riscos (no seu domínio)
3. Veredito: Aprovado, Rejeitado, ou Requer Modificação.

Responda em formato JSON estrito: {{"pros": [], "risks": [], "verdict": ""}}
"""
            # Executa a chamada para o LLM
            response = await self.router.route_and_execute(prompt)
            try:
                # Tenta parsear o JSON retornado
                eval_json = json.loads(response["response"])
                evaluations[expert_id] = eval_json
            except Exception:
                # Fallback se o modelo não retornar JSON válido
                evaluations[expert_id] = {
                    "pros": ["Não foi possível extrair estruturadamente"], 
                    "risks": ["Falha no parse do especialista"], 
                    "verdict": "Indefinido"
                }
                
        # Sintetizar a resposta final do conselho
        overall_verdict = "Aprovado"
        for eval_data in evaluations.values():
            if eval_data.get("verdict", "").lower() in ["rejeitado", "rejeitar"]:
                overall_verdict = "Rejeitado"
                break
            elif eval_data.get("verdict", "").lower() in ["requer modificação"]:
                overall_verdict = "Pendente Humanização"
                
        # Calcula um confidence score base (mocked logic)
        confidence_score = 95 if overall_verdict == "Aprovado" else (50 if overall_verdict == "Rejeitado" else 75)
        
        return {
            "evaluations": evaluations,
            "overall_verdict": overall_verdict,
            "confidence_score": confidence_score
        }
