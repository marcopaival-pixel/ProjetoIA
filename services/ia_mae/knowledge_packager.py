import json
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from services.gateway.database import SessionLocal, KnowledgePackage
from services.ia_mae.vector_memory import MemoryManager
from services.ia_mae.ai_router import AIRouter

class KnowledgePackager:
    def __init__(self, memory_manager: MemoryManager, router: AIRouter):
        self.memory = memory_manager
        self.router = router
        
    async def synthesize_niche(self, niche: str, specialty: str = None, version: str = "1.0") -> dict:
        """
        Busca o histórico vetorial de um nicho (Camada 1) e opcionalmente especialidade (Camada 2).
        Força a IA Mãe a ler tudo, e gera um JSON compacto.
        """
        raw_knowledge_layer1 = self.memory.search_by_niche(niche, layer=1, limit=15)
        raw_knowledge_layer2 = []
        if specialty:
            raw_knowledge_layer2 = self.memory.search_by_niche(specialty, layer=2, limit=15)
        
        combined_knowledge = raw_knowledge_layer1 + raw_knowledge_layer2
        
        if not combined_knowledge:
            return {"status": "error", "message": f"Nenhum conhecimento encontrado para {niche} / {specialty}."}
            
        combined_text = "\n".join(combined_knowledge)
        
        prompt = f"""
Você é a IA Mãe Nexus. Extraia, resuma e estruture o conhecimento abaixo referente ao nicho '{niche}' e especialidade '{specialty or 'Geral'}'.
Crie regras claras de negócio, tom de voz e restrições operacionais baseadas nas Camadas 1 e 2.
Gere a resposta em formato JSON estrito, contendo as chaves: "rules", "tone", "restrictions".

Conhecimento Bruto:
{combined_text}
"""
        
        generation = await self.router.route_and_execute(prompt)
        synthesized_content = generation["response"]
        
        db = SessionLocal()
        package_name = specialty if specialty else niche
        layer_level = 2 if specialty else 1
        
        try:
            package = db.query(KnowledgePackage).filter(
                KnowledgePackage.niche == package_name, 
                KnowledgePackage.version == version
            ).first()
            
            if not package:
                package = KnowledgePackage(niche=package_name, version=version, layer=layer_level, content=synthesized_content)
                db.add(package)
            else:
                package.content = synthesized_content
                package.layer = layer_level
            db.commit()
        finally:
            db.close()
            
        return {"status": "success", "package_name": package_name, "version": version, "synthesized_package": synthesized_content}

