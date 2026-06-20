const ORDINALS = [
  "Primeiro",
  "Segundo",
  "Terceiro",
  "Quarto",
  "Quinto",
  "Sexto",
  "Sétimo",
  "Oitavo",
  "Nono",
  "Décimo",
];

/** Instrução para resposta em dois canais (tela + voz) quando o modo voz está ativo. */
export const VOICE_DUAL_CHANNEL_INSTRUCTION = `
## Formato de Resposta por Voz (OBRIGATÓRIO neste modo)
Responda SEMPRE usando EXATAMENTE este formato com os delimitadores abaixo:

<<<NEXUS_UI>>>
(conteúdo estruturado em Markdown para exibição na tela)
<<<NEXUS_VOICE>>>
(texto conversacional natural em português do Brasil, como uma pessoa falando — sem símbolos de markdown, hashtags, asteriscos, listas técnicas ou formatação)
<<<NEXUS_END>>>

Regras para <<<NEXUS_VOICE>>>:
- Nunca leia símbolos de Markdown, hashtags, asteriscos, listas ou formatações técnicas.
- Converta o conteúdo para linguagem natural e conversacional.
- Use conectores como "Primeiro", "Depois", "Por fim" ao enumerar itens.

Exemplo:
<<<NEXUS_UI>>>
### Recomendações
- Abrir agenda
- Verificar vendas
<<<NEXUS_VOICE>>>
Tenho algumas recomendações para você. Primeiro, abrir a agenda. Depois, verificar as vendas.
<<<NEXUS_END>>>
`.trim();

/** Regra permanente para prompts da IA Mãe e assistentes com voz. */
export const VOICE_SPEECH_RULE = `
Quando responder por voz, nunca leia símbolos de Markdown, hashtags, asteriscos, listas ou formatações técnicas. Converta o conteúdo para linguagem natural e conversacional, como uma pessoa falando.
`.trim();

export type DualChannelResponse = {
  ui: string;
  voice: string | null;
  hasDualChannel: boolean;
};

export function parseDualChannelResponse(raw: string): DualChannelResponse {
  const uiMatch = raw.match(/<<<NEXUS_UI>>>\s*([\s\S]*?)\s*<<<NEXUS_VOICE>>>/);
  const voiceMatch = raw.match(/<<<NEXUS_VOICE>>>\s*([\s\S]*?)\s*<<<NEXUS_END>>>/);

  if (uiMatch && voiceMatch) {
    return {
      ui: uiMatch[1].trim(),
      voice: voiceMatch[1].trim(),
      hasDualChannel: true,
    };
  }

  return { ui: raw, voice: null, hasDualChannel: false };
}

export function resolveSpeechText(raw: string): { displayText: string; speechText: string } {
  const parsed = parseDualChannelResponse(raw);
  const displayText = parsed.ui;
  const speechText = parsed.voice ?? prepareTextForSpeech(displayText);
  return { displayText, speechText };
}

/** Extrai texto de tela durante streaming (oculta delimitadores e canal de voz). */
export function extractPartialUiText(raw: string): string {
  if (raw.includes("<<<NEXUS_VOICE>>>")) {
    return parseDualChannelResponse(raw).ui;
  }
  if (raw.includes("<<<NEXUS_UI>>>")) {
    return raw.replace(/^[\s\S]*?<<<NEXUS_UI>>>\s*/, "").trim();
  }
  return raw;
}

/** Normaliza markdown colado (ex.: "### Título- item") em linhas separadas. */
function normalizeInlineMarkdown(text: string): string {
  let result = text;
  result = result.replace(/(#{1,6}\s+[^\n]+?)\s*-\s+/g, "$1\n- ");

  let prev = "";
  while (prev !== result) {
    prev = result;
    result = result.replace(/([^\n])\s*-\s+(?=[A-Za-zÀ-ú])/g, "$1\n- ");
  }

  result = result.replace(/(\S)\s*(\d+[.)])\s+/g, "$1\n$2 ");
  return result;
}

function cleanMarkdownInline(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/^>\s+/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lowercaseFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function formatListItems(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0].endsWith(".") ? items[0] : `${items[0]}.`;

  const parts = items.map((item, index) => {
    const ordinal = ORDINALS[index] ?? `${index + 1}º`;
    const cleaned = item.replace(/[.!?]+$/, "");
    return `${ordinal}, ${lowercaseFirst(cleaned)}`;
  });

  return `${parts.join(". ")}.`;
}

function processLinesForSpeech(text: string): string {
  const lines = normalizeInlineMarkdown(text).split("\n");
  const output: string[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length === 0) return;
    output.push(formatListItems(listItems));
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const cleaned = cleanMarkdownInline(line);
    if (!cleaned) continue;

    const headerMatch = cleaned.match(/^#{1,6}\s+(.+)/);
    if (headerMatch) {
      flushList();
      const title = headerMatch[1].replace(/[.:!?]+$/, "");
      output.push(`${title}.`);
      continue;
    }

    const bulletMatch = cleaned.match(/^[-*+]\s+(.+)/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      continue;
    }

    const numberedMatch = cleaned.match(/^\d+[.)]\s+(.+)/);
    if (numberedMatch) {
      listItems.push(numberedMatch[1]);
      continue;
    }

    flushList();
    output.push(cleaned.endsWith(".") || cleaned.endsWith("!") || cleaned.endsWith("?") ? cleaned : `${cleaned}.`);
  }

  flushList();
  return output.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Converte texto Markdown em linguagem adequada para TTS.
 * Remove símbolos de formatação e transforma listas em frases naturais.
 */
export function prepareTextForSpeech(text: string): string {
  if (!text?.trim()) return "";

  const withoutCodeBlocks = text.replace(/```[\s\S]*?```/g, " ");
  const spoken = processLinesForSpeech(withoutCodeBlocks);

  return spoken
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/([.!?])\s*([.!?])+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
