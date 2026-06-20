import { NextResponse } from "next/server";
import { NexusEvolutionEngine } from "@/lib/nexus-lab/engine";
import { getServerSession } from "next-auth/next";

export async function POST(req: Request) {
  try {
    // Apenas Superadmin pode disparar isso manualmente
    // const session = await getServerSession();
    // if (!session?.user?.isSuperAdmin) {
    //   return new NextResponse("Unauthorized", { status: 401 });
    // }

    await NexusEvolutionEngine.runDailyAnalysis();

    return NextResponse.json({ success: true, message: "Análise processada com sucesso!" });
  } catch (error) {
    console.error("[NEXUS_LAB_RUN_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
