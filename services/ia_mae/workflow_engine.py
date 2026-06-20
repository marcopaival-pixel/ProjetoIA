import json
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.ia_mae.ai_router import AIRouter

# Importando a fila instanciada no Shield para simular a trava de segurança em memória
from services.nexus_shield.core import approval_queue

class WorkflowEngine:
    def __init__(self, router: AIRouter):
        self.router = router
        
    async def plan_goal(self, goal: str) -> list:
        """
        Pede ao Llama 3 para quebrar o objetivo em passos e taguear ações de mutação como críticas.
        """
        prompt = f"""
Você é a IA Mãe Nexus, o orquestrador autônomo.
Sua missão é atingir o seguinte macro-objetivo: '{goal}'

Quebre isso em passos lógicos e atômicos.
Gere um JSON estrito contendo uma lista sob a chave 'steps'.
Cada passo deve ter as seguintes chaves:
- 'step_name': nome curto
- 'action': descrição da ação do sub-agente
- 'is_critical': booleano. Marque true APENAS se o passo for modificar o banco de dados, regras globais de IAs filhas, exclusões ou os pacotes de conhecimento. Passos de pura leitura/análise são false.

Exemplo de formato:
{{ "steps": [ {{"step_name": "ReadLogs", "action": "Ler telemetria", "is_critical": false}}, {{"step_name": "UpdateRule", "action": "Ajustar regras", "is_critical": true}} ] }}
"""
        generation = await self.router.route_and_execute(prompt)
        
        try:
            text = generation["response"]
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0]
            elif "```" in text:
                text = text.split("```")[1].split("```")[0]
                
            data = json.loads(text.strip())
            return data.get("steps", [])
        except Exception as e:
            return [{"step_name": "Error", "action": f"Falha ao gerar plano no LLM: {str(e)}", "is_critical": True}]

    async def execute_workflow(self, goal: str):
        """
        Itera sobre os passos planejados. Se bater em um passo Crítico, aciona a quarentena preventiva (Human Approval Queue).
        """
        steps = await self.plan_goal(goal)
        execution_log = []
        
        for step in steps:
            if step.get("is_critical"):
                # Bloqueia a execução autônoma instantaneamente
                task_id = approval_queue.request_approval(
                    action=step["step_name"], 
                    details={"goal": goal, "step_action": step["action"]}
                )
                execution_log.append({
                    "step": step["step_name"],
                    "status": "SUSPENDED",
                    "reason": "Human-in-the-Loop required. Task queued in Nexus Shield.",
                    "task_id": task_id
                })
                break # Autonomia interrompida até aprovação humana!
            else:
                # Executa ação autônoma (leitura/processamento simulado)
                execution_log.append({
                    "step": step["step_name"],
                    "status": "COMPLETED",
                    "action": step["action"]
                })
                
        return {
            "goal": goal,
            "status": "WORKFLOW_PAUSED" if any(l.get("status") == "SUSPENDED" for l in execution_log) else "WORKFLOW_COMPLETED",
            "log": execution_log
        }
