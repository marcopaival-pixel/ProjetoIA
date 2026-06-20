import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { method, confidence, metadata } = body;

    const log = await db.presenceAuditLog.create({
      data: {
        userId: session.user.id,
        method: method || "FACE",
        confidence: confidence || 1.0,
        metadata: metadata || {},
      },
    });

    return NextResponse.json({ success: true, log });
  } catch (error) {
    console.error("Erro ao registrar auditoria de presença:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}