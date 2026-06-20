import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.user.findUnique({ where: { id: ctx.userId } });
    if (!user || !user.voiceProfileId) {
      return NextResponse.json({ 
        match: false, 
        error: "Biometria de voz não configurada." 
      }, { status: 400 });
    }

    // A real implementation would extract the audio blob from the request,
    // send it to a Speaker Verification API along with the voiceProfileId,
    // and wait for a confidence score.

    // Since this is a mockup/simulation without a real API, we just assume true if audio was sent.
    // In a real scenario, we might even check for an artificial failure state for testing, 
    // but for now, we assume it's the owner speaking.

    // Simulate network delay for verification
    await new Promise(resolve => setTimeout(resolve, 600));

    // Return mock success
    return NextResponse.json({ 
      match: true, 
      confidence: 0.95,
      message: "Identidade verificada via biometria vocal."
    }, { status: 200 });
  } catch (error) {
    console.error("[VOICE_VERIFY]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
