import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.gateway.database import SessionLocal, ClientTelemetry, ExecutiveReport
from services.ia_mae.ai_router import AIRouter

class InnovationLab:
    def __init__(self, router: AIRouter):
        self.router = router
        
    async def generate_executive_report(self, client_id: str) -> dict:
        """Coleta telemetria do banco de dados e usa a IA Mãe para traçar estratégias."""
        db = SessionLocal()
        try:
            # Pega as últimas métricas do cliente (batch)
            telemetry_records = db.query(ClientTelemetry).filter(ClientTelemetry.client_id == client_id).limit(10).all()
            
            if not telemetry_records:
                return {"status": "error", "message": "Telemetria insuficiente para análise."}
                
            raw_data = ""
            for rec in telemetry_records:
                raw_data += f"Data: {rec.created_at} | Interações: {rec.total_interactions} | Queixas: {rec.complaints} | Dúvidas: {rec.inquiries}\n"
                
            prompt = f"""
Você é a IA Mãe Nexus, atuando como uma brilhante Consultora Analítica e Head de Inovação.
Analise os logs de telemetria abaixo da IA Filha do cliente '{client_id}'.
Com base nesses dados crus, elabore um "Relatório Executivo" com 3 seções claras:
1. Oportunidades
2. Melhorias Operacionais
3. Estratégias de Expansão

Mantenha a linguagem executiva, direta e propositiva.

Dados Crus (Telemetria):
{raw_data}
"""
            
            generation = await self.router.route_and_execute(prompt)
            report_text = generation["response"]
            
            report = ExecutiveReport(client_id=client_id, report_content=report_text)
            db.add(report)
            db.commit()
            
            return {
                "status": "success", 
                "client_id": client_id, 
                "report_id": report.id, 
                "report": report_text
            }
        finally:
            db.close()
