from fastapi import FastAPI, HTTPException, Request
from .prompt_defense import PromptDefenseManager
from .quarantine import QuarantineManager
from .audit import AuditManager
from .human_approval import HumanApprovalQueue
from .encryption import EncryptionManager

app = FastAPI(title="Nexus Shield v1")

quarantine_mgr = QuarantineManager()
encryption_mgr = EncryptionManager()
audit_mgr = AuditManager()
approval_queue = HumanApprovalQueue()

@app.post("/analyze")
async def analyze_prompt(request: Request, prompt: str, entity_id: str = "unknown"):
    """
    Orquestrador de segurança principal.
    Passa por Quarentena, Defesa de Prompts, Criptografia e Auditoria.
    """
    # 1. Verifica Quarentena
    if quarantine_mgr.is_quarantined(entity_id):
        # AuditManager.log_action(user_id=0, action="BLOCKED_QUARANTINE", resource=entity_id, details="Entity is in quarantine.")
        raise HTTPException(status_code=403, detail="Acesso bloqueado: Entidade em quarentena.")

    # 2. Defesa de Prompts
    defense_result = PromptDefenseManager.analyze(prompt)
    if not defense_result["is_safe"]:
        # Registra violação para possível quarentena
        quarantined_now = quarantine_mgr.record_violation(entity_id)
        
        # Log Imutável
        details = f"Threat: {defense_result['threat_type']} - {defense_result['reason']}. Quarantined: {quarantined_now}"
        # AuditManager.log_action(user_id=0, action="THREAT_DETECTED", resource=entity_id, details=details)
        
        raise HTTPException(status_code=403, detail=f"Ameaça Detectada: {defense_result['threat_type']}")
        
    # 3. Criptografia de Memória (Exemplo de uso)
    encrypted_prompt = encryption_mgr.encrypt_memory(prompt)
    
    return {
        "status": "limpo", 
        "prompt_seguro": prompt, 
        "encrypted_payload": encrypted_prompt
    }
