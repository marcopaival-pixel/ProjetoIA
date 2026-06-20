from datetime import datetime
import uuid

class HumanApprovalQueue:
    """
    Simula uma fila de aprovação crítica na memória.
    Em prod, usaria Redis/PostgreSQL.
    Operações que afetam o 'Prompt Mestre' ou infraestrutura global precisam de um superadmin Nível 6.
    """
    def __init__(self):
        self.pending_tasks = {}
        
    def request_approval(self, action: str, details: dict):
        task_id = str(uuid.uuid4())
        self.pending_tasks[task_id] = {
            "action": action,
            "details": details,
            "status": "PENDING_APPROVAL",
            "requested_at": datetime.utcnow().isoformat()
        }
        return task_id
        
    def approve_task(self, task_id: str, admin_level: int):
        if admin_level < 6:
            raise Exception("Nível insuficiente para aprovar esta tarefa crítica. Requer Nível 6.")
            
        if task_id in self.pending_tasks:
            self.pending_tasks[task_id]["status"] = "APPROVED"
            return True
        return False
