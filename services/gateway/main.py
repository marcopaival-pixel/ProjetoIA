from fastapi import FastAPI, Depends, HTTPException, Security
from fastapi.security import APIKeyHeader

app = FastAPI(title="Nexus API Gateway")

API_KEY_NAME = "X-Nexus-Token"
api_key_header = APIKeyHeader(name=API_KEY_NAME, auto_error=False)

def get_api_key(api_key: str = Security(api_key_header)):
    if api_key != "secret-token-for-dev":
        raise HTTPException(status_code=403, detail="Acesso negado: Token inválido.")
    return api_key

@app.get("/")
async def root():
    return {"message": "API Gateway Nexus operacional. Toda comunicação externa começa aqui."}

@app.post("/prompt")
async def send_prompt(prompt: str, token: str = Depends(get_api_key)):
    # Aqui a requisição seria roteada para o Nexus Shield internamente
    return {"status": "enviado_para_shield", "prompt": prompt}

# --- INTEGRAÇÃO IA MÃE (EVOLUÇÃO GLOBAL) ---
import sys
import os
import json
from pydantic import BaseModel

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.gateway.database import SessionLocal, LearningSuggestion
from services.ia_mae.expert_council import ExpertCouncil
from services.ia_mae.ai_router import AIRouter
from services.ia_mae.evolution_engine import EvolutionEngine

class SuggestionSubmit(BaseModel):
    client_id: str
    category: str
    summary: str

class SuggestionAction(BaseModel):
    action: str # "approve", "reject", "test"

# Instanciando os serviços da IA Mãe
router = AIRouter()
council = ExpertCouncil(router)
engine = EvolutionEngine(council)

@app.get("/api/evolution/suggestions")
async def list_suggestions():
    db = SessionLocal()
    try:
        suggestions = db.query(LearningSuggestion).filter(LearningSuggestion.status == "pending_human").all()
        result = []
        for s in suggestions:
            evaluations = json.loads(s.council_analysis) if s.council_analysis else []
            # Converte o formato do dict do conselho para uma lista para o frontend
            eval_list = [{"role": role, **data} for role, data in evaluations.items()] if isinstance(evaluations, dict) else evaluations
            
            result.append({
                "id": str(s.id),
                "origin": s.client_id,
                "category": s.category,
                "confidence": s.confidence_score,
                "summary": s.summary,
                "evaluations": eval_list
            })
        return result
    finally:
        db.close()

@app.post("/api/evolution/suggestions/{id}/action")
async def process_action(id: int, action_data: SuggestionAction):
    return engine.process_human_decision(id, action_data.action)

@app.post("/api/evolution/submit_suggestion")
async def submit_suggestion(data: SuggestionSubmit):
    # Endpoint chamado pelas IAs Filhas (Worker)
    return await engine.receive_suggestion(data.client_id, data.category, data.summary)

