import httpx
import os

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://ollama:11434/api/generate")

class OllamaClient:
    @staticmethod
    async def generate_response(prompt: str, model: str = "llama3") -> str:
        """Comunica com o Ollama local e retorna a resposta."""
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False
        }
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(OLLAMA_URL, json=payload)
                response.raise_for_status()
                data = response.json()
                return data.get("response", "")
        except Exception as e:
            # Fallback seguro para permitir desenvolvimento mesmo sem o container ollama pronto
            return f"[Modo Degradado/Fallback] Ollama não respondeu. Erro: {str(e)}. Prompt: {prompt}"
