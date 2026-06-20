export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse");
    const data = await pdfParse(buffer);
    return data.text ?? "";
  } catch (e) {
    console.error("PDF extraction error:", e);
    return "";
  }
}

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (e) {
    console.error("DOCX extraction error:", e);
    return "";
  }
}

export async function extractTextFromXlsx(buffer: Buffer): Promise<string> {
  try {
    const xlsx = await import("xlsx");
    const workbook = xlsx.read(buffer, { type: "buffer" });
    let fullText = "";
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = xlsx.utils.sheet_to_json<string[]>(sheet, { header: 1 });
      fullText += `\n## ${sheetName}\n`;
      fullText += rows
        .filter((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell) !== ""))
        .map((row) => row.filter(Boolean).join("\t"))
        .join("\n");
    }
    return fullText;
  } catch (e) {
    console.error("XLSX extraction error:", e);
    return "";
  }
}

export async function extractTextFromURL(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "NexusAI-Crawler/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    const html = await res.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 100000);
  } catch (e) {
    console.error("URL extraction error:", e);
    return "";
  }
}

export async function extractTextFromImage(buffer: Buffer, mimeType: string): Promise<string> {
  try {
    const openai = await import("openai").then((m) => new m.default({ apiKey: process.env.OPENAI_API_KEY }));
    const base64 = buffer.toString("base64");
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extraia todo o texto visível desta imagem. Retorne apenas o texto extraído, sem comentários.",
            },
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${base64}` },
            },
          ],
        },
      ],
      max_tokens: 4096,
    });
    return response.choices[0]?.message?.content ?? "";
  } catch (e) {
    console.error("Image extraction error:", e);
    return "";
  }
}

export async function extractText(buffer: Buffer, mimeType: string, filename: string): Promise<string> {
  if (mimeType === "application/pdf" || filename.endsWith(".pdf")) return extractTextFromPDF(buffer);
  if (mimeType.includes("wordprocessingml") || filename.endsWith(".docx")) return extractTextFromDocx(buffer);
  if (mimeType.includes("spreadsheetml") || filename.endsWith(".xlsx")) return extractTextFromXlsx(buffer);
  if (mimeType.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(filename)) {
    return extractTextFromImage(buffer, mimeType || "image/png");
  }
  return buffer.toString("utf-8");
}
