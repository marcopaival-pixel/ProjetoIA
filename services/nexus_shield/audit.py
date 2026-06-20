import sys
import os

# Adiciona a raiz do projeto ao path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.gateway.database import SessionLocal, AuditLog

class AuditManager:
    @staticmethod
    def log_action(user_id: int, action: str, resource: str, details: str):
        """Grava log imutável com hashing em cadeia"""
        db = SessionLocal()
        try:
            # Pega o último hash
            last_log = db.query(AuditLog).order_by(AuditLog.id.desc()).first()
            prev_hash = last_log.current_hash if last_log else "0"

            new_log = AuditLog(
                user_id=user_id,
                action=action,
                resource=resource,
                details=details,
                previous_hash=prev_hash
            )
            new_log.generate_hash()
            db.add(new_log)
            db.commit()
            return new_log.current_hash
        finally:
            db.close()
            
    @staticmethod
    def verify_chain():
        """Valida se algum registro foi adulterado no banco comparando os hashes"""
        db = SessionLocal()
        try:
            logs = db.query(AuditLog).order_by(AuditLog.id.asc()).all()
            if not logs:
                return True
                
            expected_prev = "0"
            for log in logs:
                if log.previous_hash != expected_prev:
                    return False
                
                # Regera hash atual e compara
                old_hash = log.current_hash
                log.generate_hash()
                if old_hash != log.current_hash:
                    return False
                    
                expected_prev = log.current_hash
                
            return True
        finally:
            db.close()
