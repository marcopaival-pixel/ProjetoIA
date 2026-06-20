import { NextRequest, NextResponse } from "next/server";
import { desktopCorsHeaders, getDesktopContext, withDesktopCors } from "@/lib/desktop/context";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: desktopCorsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    // 1. Validar contexto do desktop (autenticação JWT)
    const ctx = await getDesktopContext(req);
    if (!ctx) {
      return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
    }

    // 2. Extrair o arquivo de áudio do multipart/form-data
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return withDesktopCors(
        NextResponse.json({ error: "Arquivo de áudio 'file' é obrigatório" }, { status: 400 }),
        origin
      );
    }

    // 3. Chamar a API Whisper da OpenAI para transcrição
    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: "whisper-1",
      language: "pt", // Transcrição focada em Português
    });

    // 4. Retornar a transcrição
    return withDesktopCors(
      NextResponse.json({
        text: transcription.text,
      }),
      origin
    );
  } catch (error) {
    console.error("[DESKTOP_TRANSCRIPTION_ERROR]", error);
    return withDesktopCors(
      NextResponse.json({ error: "Erro ao transcrever áudio" }, { status: 500 }),
      origin
    );
  }
}
