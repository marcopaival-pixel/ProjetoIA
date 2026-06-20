export interface Chunk {
  content: string;
  index: number;
  metadata: {
    source: string;
    page?: number;
    charStart: number;
    charEnd: number;
  };
}

const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 150;

export function chunkText(
  text: string,
  source: string,
  chunkSize = CHUNK_SIZE,
  overlap = CHUNK_OVERLAP
): Chunk[] {
  const chunks: Chunk[] = [];
  const cleanText = text.replace(/\n{3,}/g, "\n\n").replace(/\s+/g, " ").trim();

  // Split on sentence boundaries first
  const sentences = cleanText.match(/[^.!?]+[.!?]+/g) ?? [cleanText];

  let currentChunk = "";
  let currentStart = 0;
  let totalChars = 0;
  let chunkIndex = 0;

  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length > chunkSize && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        index: chunkIndex++,
        metadata: {
          source,
          charStart: currentStart,
          charEnd: currentStart + currentChunk.length,
        },
      });

      // Overlap: keep last N chars
      const overlapText = currentChunk.slice(-overlap);
      currentStart += currentChunk.length - overlapText.length;
      currentChunk = overlapText + sentence;
    } else {
      currentChunk += sentence;
    }
    totalChars += sentence.length;
  }

  if (currentChunk.trim().length > 50) {
    chunks.push({
      content: currentChunk.trim(),
      index: chunkIndex,
      metadata: {
        source,
        charStart: currentStart,
        charEnd: currentStart + currentChunk.length,
      },
    });
  }

  return chunks;
}

export function chunkByParagraph(text: string, source: string): Chunk[] {
  const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 30);
  const merged: string[] = [];

  let current = "";
  for (const p of paragraphs) {
    if ((current + p).length < CHUNK_SIZE) {
      current += (current ? "\n\n" : "") + p;
    } else {
      if (current) merged.push(current);
      current = p;
    }
  }
  if (current) merged.push(current);

  return merged.map((content, index) => ({
    content: content.trim(),
    index,
    metadata: { source, charStart: 0, charEnd: content.length },
  }));
}
