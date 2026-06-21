import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import OpenAI from "openai";
import { prepareTextForSpeech, resolveSpeechText } from "@/lib/voice/speech-preprocessor";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { text, aiId, childAIId } = await req.json();

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    if (aiId === "mother" && !session?.user?.isSuperAdmin) {
      return NextResponse.json(
        { error: "Acesso à IA Mãe restrito. Use sua IA Filha." },
        { status: 403 }
      );
    }

    let voiceToUse = "alloy";

    if (childAIId) {
      const childAI = await db.childAI.findFirst({
        where: { id: childAIId, organizationId: ctx.organizationId, deletedAt: null },
      });
      if (childAI?.voiceId) voiceToUse = childAI.voiceId;
    } else if (aiId === "mother") {
      const { nexusCoreClient } = await import("@/lib/nexus-core-client");
      const motherAI = (await nexusCoreClient.getMotherAI()) as any;
      if (motherAI?.voiceId) voiceToUse = motherAI.voiceId;
    } else if (aiId && aiId !== "mother") {
      const childAI = await db.childAI.findFirst({
        where: { slug: aiId, organizationId: ctx.organizationId },
      });
      if (childAI?.voiceId) voiceToUse = childAI.voiceId;
    }

    const speechInput = prepareTextForSpeech(resolveSpeechText(text).speechText);

    const response = await openai.audio.speech.create({
      model: "tts-1",
      voice: voiceToUse as "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer",
      input: speechInput,
    });

    const buffer = Buffer.from(await response.arrayBuffer());

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "audio/mpeg",
      },
    });
  } catch (error) {
    console.error("[TTS_ERROR]", error);
    return NextResponse.json({ error: "Failed to generate audio" }, { status: 500 });
  }
}
