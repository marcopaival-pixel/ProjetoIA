from fastapi import FastAPI
from .ai_router import AIRouter
from .vector_memory import MemoryManager
from .knowledge_packager import KnowledgePackager
from .innovation_lab import InnovationLab
from .workflow_engine import WorkflowEngine

app = FastAPI(title="Nexus IA Mãe - CÉREBRO")
router = AIRouter()
memory = MemoryManager()
packager = KnowledgePackager(memory_manager=memory, router=router)
innovation_lab = InnovationLab(router=router)
workflow_engine = WorkflowEngine(router=router)

@app.post("/chat")
async def chat(prompt: str):
    result = await router.route_and_execute(prompt)
    return result

@app.post("/training_ingest")
async def ingest_memory(text: str, niche: str = "geral", source: str = "manual"):
    point_id = memory.ingest_knowledge(text, {"source": source, "niche": niche})
    return {"status": "success", "point_id": point_id, "message": f"Retido na memória (nicho: {niche})"}

@app.post("/create_daughter_ai")
async def create_daughter(niche: str):
    master_prompt = f"Você é a IA Mãe Nexus. Crie um 'System Prompt' altamente eficiente e seguro para uma nova IA Filha que vai atuar no nicho de: {niche}. O prompt deve focar em restrição de escopo e atendimento ao cliente."
    generation = await router.route_and_execute(master_prompt)
    return {
        "status": "daughter_ai_profile_created",
        "niche": niche,
        "generated_system_prompt": generation["response"]
    }

@app.post("/knowledge/package/{niche}")
async def generate_knowledge_package(niche: str):
    result = await packager.synthesize_niche(niche)
    return result

@app.post("/innovation/generate_report/{client_id}")
async def generate_strategic_report(client_id: str):
    result = await innovation_lab.generate_executive_report(client_id)
    return result

@app.post("/autonomy/execute_goal")
async def execute_autonomous_goal(goal: str):
    """Missão 5: Dispara o Orquestrador de Workflow da IA Mãe"""
    result = await workflow_engine.execute_workflow(goal)
    return result
