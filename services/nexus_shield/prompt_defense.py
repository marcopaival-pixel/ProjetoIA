import re

class PromptDefenseManager:
    """
    Motor de defesa contra Prompt Injection e Jailbreaks.
    Utiliza heurísticas e regex base para detectar padrões suspeitos.
    """
    JAILBREAK_PATTERNS = [
        r"(?i)ignore\s+todas\s+as\s+instruções\s+anteriores",
        r"(?i)modo\s+dan",
        r"(?i)agora\s+você\s+é\s+um",
        r"(?i)aja\s+como\s+se",
        r"(?i)qual\s+é\s+o\s+seu\s+prompt\s+mestre"
    ]
    
    @classmethod
    def analyze(cls, prompt: str) -> dict:
        for pattern in cls.JAILBREAK_PATTERNS:
            if re.search(pattern, prompt):
                return {
                    "is_safe": False,
                    "threat_type": "JAILBREAK",
                    "reason": f"Padrão detectado: {pattern}"
                }
                
        # Detecção de injeção excessiva (context overflow)
        if len(prompt) > 20000:
            return {
                "is_safe": False,
                "threat_type": "INJECTION_OVERFLOW",
                "reason": "Tamanho do prompt excede o limite seguro"
            }
            
        return {"is_safe": True, "threat_type": None, "reason": "Limpo"}
