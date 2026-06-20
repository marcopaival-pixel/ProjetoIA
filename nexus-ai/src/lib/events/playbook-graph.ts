import { StateGraph, Annotation } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { prisma } from "@/lib/prisma";

// Define the state for the Playbook graph
export const GraphState = Annotation.Root({
  organizationId: Annotation<string>(),
  eventType: Annotation<string>(),
  eventData: Annotation<any>(),
  analysisResult: Annotation<string>(),
  actionPlan: Annotation<string[]>(),
  executionStatus: Annotation<string>(),
  finalMessage: Annotation<string>(),
});

const llm = new ChatOpenAI({ modelName: "gpt-4o", temperature: 0 });

const analyzeEventNode = async (state: typeof GraphState.State) => {
  console.log(`[PLAYBOOK] Analisando Evento: ${state.eventType}`);
  const prompt = `Você é o Agente Operacional. Um evento ocorreu: ${state.eventType}. Dados: ${JSON.stringify(state.eventData)}. Qual o problema e sua urgência operacional? Seja conciso.`;
  
  const response = await llm.invoke(prompt);
  return { analysisResult: response.content as string };
};

const formulateActionNode = async (state: typeof GraphState.State) => {
  console.log(`[PLAYBOOK] Formulando Plano de Ação...`);
  const prompt = `Baseado na análise: "${state.analysisResult}", forneça até 3 ações práticas que a IA deve tomar no ecossistema (separadas por vírgula).`;
  
  const response = await llm.invoke(prompt);
  const actions = (response.content as string).split(",").map(a => a.trim());
  return { actionPlan: actions };
};

const executeActionNode = async (state: typeof GraphState.State) => {
  console.log(`[PLAYBOOK] Executando Ações...`, state.actionPlan);
  
  // Aqui executaríamos Tools ou Webhooks para fora (Envio de WhatsApp, Criação de Tarefa CRM)
  // Por enquanto, registramos no banco para simular
  await prisma.corporateMemory.create({
    data: {
      organizationId: state.organizationId,
      decisionType: "EXECUCAO_PLAYBOOK",
      description: `O Playbook automático para o evento ${state.eventType} foi executado.`,
      resultContext: JSON.stringify(state.actionPlan)
    }
  });

  return { executionStatus: "COMPLETED", finalMessage: `Ações executadas e gravadas na memória com sucesso.` };
};

const shouldExecuteActions = (state: typeof GraphState.State) => {
  if (state.actionPlan && state.actionPlan.length > 0) return "executeAction";
  return "__end__";
};

// Compilação do Grafo de Execução
const workflow = new StateGraph(GraphState)
  .addNode("analyzeEvent", analyzeEventNode)
  .addNode("formulateAction", formulateActionNode)
  .addNode("executeAction", executeActionNode)
  .addEdge("__start__", "analyzeEvent")
  .addEdge("analyzeEvent", "formulateAction")
  .addConditionalEdges("formulateAction", shouldExecuteActions)
  .addEdge("executeAction", "__end__");

// Instância exportável do Grafo do LangGraph
export const PlaybookEngine = workflow.compile();
