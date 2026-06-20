import redis
import os

class QuarantineManager:
    """
    Sistema de quarentena automática baseada em violações sequenciais.
    Usa Redis para trackear o estado efêmero de bloqueios.
    """
    def __init__(self):
        redis_host = os.getenv("REDIS_HOST", "redis")
        self.r = redis.Redis(host=redis_host, port=6379, db=0, decode_responses=True)
        self.VIOLATION_LIMIT = 3
        self.QUARANTINE_TIME = 3600 # 1 hora
        
    def record_violation(self, entity_id: str):
        key = f"violations:{entity_id}"
        try:
            count = self.r.incr(key)
            if count == 1:
                self.r.expire(key, 86400) # Expira em 24h
                
            if count >= self.VIOLATION_LIMIT:
                self.place_in_quarantine(entity_id)
                return True # Foi colocado em quarentena agora
        except redis.exceptions.ConnectionError:
            # Fallback seguro caso Redis falhe em dev
            pass
        return False
        
    def place_in_quarantine(self, entity_id: str):
        key = f"quarantine:{entity_id}"
        try:
            self.r.set(key, "1", ex=self.QUARANTINE_TIME)
        except redis.exceptions.ConnectionError:
            pass
            
    def is_quarantined(self, entity_id: str) -> bool:
        key = f"quarantine:{entity_id}"
        try:
            return self.r.get(key) == "1"
        except redis.exceptions.ConnectionError:
            return False
