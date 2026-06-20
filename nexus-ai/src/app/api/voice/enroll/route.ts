import { NextRequest, NextResponse } from "next/server";
import { getOrgContext, requireOrgWrite, isOrgWriteError, logAdminWriteAction } from "@/lib/org";
import { getClientIp } from "@/lib/admin-access";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      requireOrgWrite(ctx, "settings:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as Blob;

    if (!audioFile) {
      return NextResponse.json({ error: "Áudio não fornecido." }, { status: 400 });
    }

    // In a real application, we would send this audio to an external API like Azure Speaker Recognition or Picovoice
    // to create a unique voice print and get an ID back.
    // For now, we simulate this by saving a dummy voiceProfileId in the user's record.

    const simulatedVoiceProfileId = `voice_print_${Date.now()}`;

    // Atualiza o usuário com o novo perfil de voz
    await db.user.update({
      where: { id: ctx.userId },
      data: { voiceProfileId: simulatedVoiceProfileId },
    });

    await logAdminWriteAction(ctx, {
      action: "VOICE_ENROLL",
      description: "Biometria de voz cadastrada",
      ipAddress: getClientIp(req),
      metadata: { userId: ctx.userId, voiceProfileId: simulatedVoiceProfileId },
    });

    return NextResponse.json({ 
      success: true, 
      message: "Biometria de voz salva com sucesso.",
      voiceProfileId: simulatedVoiceProfileId 
    }, { status: 200 });
  } catch (error) {
    console.error("[VOICE_ENROLL]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
