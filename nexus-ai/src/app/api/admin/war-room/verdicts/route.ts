import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-access";
import { gatherWarRoomMonitoring } from "@/lib/war-room/monitor";
import { buildRuleBasedVerdicts, generateMotherAIVerdicts } from "@/lib/war-room/verdicts";

export async function POST() {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const monitoring = await gatherWarRoomMonitoring();
    const ruleVerdicts = buildRuleBasedVerdicts(monitoring);
    const result = await generateMotherAIVerdicts(monitoring, ruleVerdicts);

    return NextResponse.json({
      ...result,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[ADMIN_WAR_ROOM_VERDICTS]", error);
    return NextResponse.json({ error: "Erro ao gerar vereditos ATHENAS." }, { status: 500 });
  }
}
