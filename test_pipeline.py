import requests
import time

GATEWAY_URL = "http://localhost:8000"

print("=== INICIANDO TESTES DO PIPELINE NEXUS ===\n")

# TESTE 1: IA Filha enviando sugestão
print("1. Simulando IA Filha (Academia Alpha) enviando sugestão...")
new_knowledge = {
    "client_id": "Academia Alpha",
    "category": "Vendas",
    "summary": "Oferecer 1 mês grátis para familiares aumenta a retenção do aluno principal em 40%."
}

try:
    response = requests.post(f"{GATEWAY_URL}/api/evolution/submit_suggestion", json=new_knowledge)
    if response.status_code == 200:
        print("✅ Sucesso! IA Mãe recebeu a sugestão e o Conselho avaliou.")
        print("   Resposta da engine:", response.json())
    else:
        print(f"❌ Erro ao enviar sugestão: {response.status_code} - {response.text}")
except Exception as e:
    print(f"❌ Erro de conexão com o Gateway: {e}")

time.sleep(2)

# TESTE 2: Frontend buscando sugestões pendentes
print("\n2. Simulando Frontend (Central Nexus) buscando sugestões para aprovação...")
try:
    response = requests.get(f"{GATEWAY_URL}/api/evolution/suggestions")
    if response.status_code == 200:
        suggestions = response.json()
        print(f"✅ Sucesso! Encontradas {len(suggestions)} sugestões pendentes.")
        for s in suggestions:
            print(f"   - [ID: {s['id']}] Origem: {s['origin']} | Confiança: {s['confidence']}%")
            print(f"     Resumo: {s['summary']}")
            if len(suggestions) > 0:
                print("\n3. Simulando Administrador aprovando a sugestão...")
                sug_id = s['id']
                approve_res = requests.post(f"{GATEWAY_URL}/api/evolution/suggestions/{sug_id}/action", json={"action": "approve"})
                if approve_res.status_code == 200:
                    print("✅ Sucesso! Sugestão aprovada e fundida à Memória Mestre Universal.")
                else:
                    print(f"❌ Erro ao aprovar: {approve_res.status_code} - {approve_res.text}")
                break
    else:
        print(f"❌ Erro ao buscar sugestões: {response.status_code} - {response.text}")
except Exception as e:
    print(f"❌ Erro de conexão com o Gateway: {e}")

print("\n=== TESTES CONCLUÍDOS ===")
