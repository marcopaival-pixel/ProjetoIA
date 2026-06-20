from fastapi import FastAPI, HTTPException

app = FastAPI(title="Nexus IA Guardiã")

@app.post("/relay")
async def relay_to_mae(prompt: str, user_level: int):
    # A IA Guardiã limpa e estrutura os dados para a IA Mãe
    cleaned_prompt = prompt.replace("<script>", "").strip()
    
    # Se detectar anomalia estrutural
    if len(cleaned_prompt) > 50000:
        raise HTTPException(status_code=400, detail="Payload excede limite seguro")
        
    # Retorno simulado do encaminhamento para a IA Mãe isolada
    return {"status": "enviado_para_ia_mae", "prompt_limpo": cleaned_prompt, "user_level": user_level}
