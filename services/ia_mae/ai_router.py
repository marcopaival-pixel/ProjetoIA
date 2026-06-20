from .llm_client import OllamaClient

class AIRouter:
    def __init__(self):
        self.local_model = "llama3"
        self.fallback_model = "gpt-4o-api"
        self.is_offline = False
        
    async def route_and_execute(self, prompt: str) -> dict:
        """Decide o modelo e executa a chamada"""
        if self.is_offline or "dados sigilosos" in prompt.lower():
            response = await OllamaClient.generate_response(prompt, self.local_model)
            return {"routed_to": self.local_model, "reason": "Privacidade ou Offline", "response": response}
            
        response = await OllamaClient.generate_response(prompt, self.local_model)
        return {"routed_to": self.local_model, "reason": "Roteamento Padrão", "response": response}
