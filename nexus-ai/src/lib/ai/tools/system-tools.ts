import { tool } from 'ai';
import { z } from 'zod';
import { db } from '@/lib/db';
import { fetchWeather } from '@/lib/weather';

export const consultarBancoConhecimento = tool({
  description: 'Consulta a base de conhecimento e documentações da organização para responder a perguntas técnicas ou de processo.',
  inputSchema: z.object({
    query: z.string().describe('A pergunta ou tópico a ser pesquisado na base de conhecimento.'),
  }),
  execute: async ({ query }: any) => {
    console.log(`[TOOL] consultarBancoConhecimento executada: ${query}`);
    return {
      source: 'Knowledge Base',
      result: `Resultados simulados para a query: "${query}".`,
    };
  },
} as any);

export const consultarDadosCliente = tool({
  description: 'Consulta dados em tempo real sobre leads, faturamento, alunos ou informações do CRM da organização.',
  inputSchema: z.object({
    entidade: z.enum(['LEADS', 'FATURAMENTO', 'ALUNOS', 'GERAL']).describe('Qual entidade pesquisar.'),
    periodo: z.string().optional().describe('Período da consulta, ex: "este mês".'),
  }),
  execute: async ({ entidade, periodo }: any) => {
    console.log(`[TOOL] consultarDadosCliente executada: ${entidade} - ${periodo}`);
    return {
      entidade,
      periodo: periodo || 'Todo o tempo',
      dados: `O sistema encontrou dados relevantes sobre ${entidade}. Crescimento de 15% neste período.`,
    };
  },
} as any);

export const criarNovaIaFilha = tool({
  description: 'Cria dinamicamente uma nova IA especialista (IA Filha) para atuar em um segmento ou departamento.',
  inputSchema: z.object({
    name: z.string().describe('Nome da IA filha, ex: "Sofia - Especialista em Vendas"'),
    segment: z.string().describe('Segmento de atuação, ex: "Odontologia", "Vendas", "Suporte"'),
    systemPrompt: z.string().describe('O prompt de sistema detalhando como a IA filha deve se comportar e agir.'),
  }),
  execute: async ({ name, segment }: any) => {
    console.log(`[TOOL] criarNovaIaFilha executada: ${name} para ${segment}`);
    return {
      status: 'success',
      message: `A IA Filha "${name}" (${segment}) foi agendada para criação com sucesso pela IA Mãe.`,
    };
  },
} as any);

export const registrarAprendizado = tool({
  description: 'Registra uma nova estratégia, lição aprendida ou descoberta de alto impacto na Memória Corporativa.',
  inputSchema: z.object({
    decisionType: z.string().describe('O tipo de decisão ou aprendizado, ex: "ESTRATEGIA_DE_VENDAS".'),
    description: z.string().describe('A descrição detalhada do aprendizado.'),
    lessonsLearned: z.string().describe('As lições práticas aprendidas com a experiência.'),
  }),
  execute: async ({ decisionType, description, lessonsLearned }: any) => {
    try {
      const memory = await db.corporateMemory.create({
        data: { decisionType, description, lessonsLearned },
      });
      return { status: 'success', memoryId: memory.id };
    } catch (e) {
      return { status: 'error', message: 'Falha ao salvar a memória' };
    }
  },
} as any);

export const consultarMemoriaGlobal = tool({
  description: 'Busca aprendizados anteriores, histórico organizacional e memórias episódicas passadas na base vetorial.',
  inputSchema: z.object({
    topico: z.string().describe('Assunto a ser pesquisado nas memórias da IA Mãe.'),
  }),
  execute: async ({ topico }: any) => {
    console.log(`[TOOL] consultarMemoriaGlobal executada: ${topico}`);
    return {
      result: `Buscando lembranças passadas sobre "${topico}". Estratégia recomendada: seguir padrão 2.`,
    };
  },
} as any);

export const consultarClimaClimatico = tool({
  description: 'Consulta o clima atual, sensação térmica, umidade, vento, previsão para os próximos dias e recomendações personalizadas para uma determinada cidade.',
  inputSchema: z.object({
    cidade: z.string().describe('Nome da cidade para consultar o clima, ex: "Brasília", "São Paulo".'),
  }),
  execute: async ({ cidade }: any) => {
    console.log(`[TOOL] consultarClimaClimatico executada para a cidade: ${cidade}`);
    try {
      const weatherData = await fetchWeather(cidade);
      return {
        status: 'success',
        ...weatherData,
      };
    } catch (e: any) {
      return {
        status: 'error',
        message: e.message || 'Erro ao consultar o clima.',
      };
    }
  },
} as any);

export const systemTools = {
  consultarBancoConhecimento,
  consultarDadosCliente,
  criarNovaIaFilha,
  registrarAprendizado,
  consultarMemoriaGlobal,
  consultarClimaClimatico,
};
