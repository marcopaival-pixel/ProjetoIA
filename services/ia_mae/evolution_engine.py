import sys
import os
import json
from datetime import datetime

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.gateway.database import SessionLocal, LearningSuggestion
from services.ia_mae.expert_council import ExpertCouncil

class EvolutionEngine:
    def __init__(self, expert_council: ExpertCouncil):
        self.council = expert_council

    async def receive_suggestion(self, client_id: str, category: str, summary: str) -> dict:
        """
        Ponto de entrada para quando uma IA Filha envia um novo aprendizado.
        """
        db = SessionLocal()
        try:
            # 1. Cria a sugestão inicial
            suggestion = LearningSuggestion(
                client_id=client_id,
                category=category,
                summary=summary,
                status="pending_council"
            )
            db.add(suggestion)
            db.commit()
            
            # 2. Inicia o workflow do Conselho de Especialistas
            council_result = await self.council.evaluate_suggestion(summary, category)
            
            # 3. Atualiza a sugestão com o resultado do conselho
            suggestion.confidence_score = council_result["confidence_score"]
            suggestion.council_analysis = json.dumps(council_result["evaluations"])
            suggestion.status = "pending_human" # Avança na máquina de estados
            
            db.commit()
            
            return {
                "status": "success",
                "suggestion_id": suggestion.id,
                "message": "Sugestão analisada pelo conselho e aguardando aprovação humana."
            }
        except Exception as e:
            db.rollback()
            return {"status": "error", "message": str(e)}
        finally:
            db.close()

    def process_human_decision(self, suggestion_id: int, decision: str) -> dict:
        """
        Processa a decisão do administrador no Painel de Aprovação.
        decision = 'approve', 'reject', ou 'test'
        """
        db = SessionLocal()
        try:
            suggestion = db.query(LearningSuggestion).filter(LearningSuggestion.id == suggestion_id).first()
            if not suggestion:
                return {"status": "error", "message": "Sugestão não encontrada."}
                
            if decision == "approve":
                suggestion.status = "approved"
                # TODO: Chamar IngestionPipeline para inserir na Master Memory
            elif decision == "reject":
                suggestion.status = "rejected"
            elif decision == "test":
                suggestion.status = "testing"
            else:
                return {"status": "error", "message": "Decisão inválida."}
                
            db.commit()
            return {"status": "success", "new_status": suggestion.status}
        finally:
            db.close()
