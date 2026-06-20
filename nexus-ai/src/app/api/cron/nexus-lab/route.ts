import { NextResponse } from "next/server";
import { NexusEvolutionEngine } from "@/lib/nexus-lab/engine";

// Recomendação: Proteger essa rota usando cabeçalho secreto
// Exemplo em Vercel: header authorization Bearer ${CRON_SECRET}

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    // const expectedSecret = `Bearer ${process.env.CRON_SECRET}`;
    
    // if (authHeader !== expectedSecret) {
    //   return new NextResponse("Unauthorized", { status: 401 });
    // }

    await NexusEvolutionEngine.runDailyAnalysis();

    return NextResponse.json({ success: true, message: "Análise diária concluída." });
  } catch (error) {
    console.error("[CRON_NEXUS_LAB_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
