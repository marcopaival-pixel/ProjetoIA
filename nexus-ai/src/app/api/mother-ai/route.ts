import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { nexusCoreClient } from "@/lib/nexus-core-client";

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isSuperAdmin) {
    return null;
  }
  return session;
}

export async function GET() {
  try {
    const session = await requireSuperAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acesso restrito à plataforma Athenas." },
        { status: 403 }
      );
    }

    const motherAI = await nexusCoreClient.getMotherAI();
    if (!motherAI) {
      return NextResponse.json({ error: "Mother AI not found" }, { status: 404 });
    }

    return NextResponse.json(motherAI);
  } catch (error) {
    console.error("[MOTHER_AI_GET]", error);
    return NextResponse.json({ error: "Failed to fetch Mother AI" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireSuperAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acesso restrito à plataforma Athenas." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const updatedMotherAI = await nexusCoreClient.updateMotherAI(body);

    if (!updatedMotherAI) {
      return NextResponse.json({ error: "Mother AI not found" }, { status: 404 });
    }

    return NextResponse.json(updatedMotherAI);
  } catch (error) {
    console.error("[MOTHER_AI_UPDATE]", error);
    return NextResponse.json({ error: "Failed to update Mother AI" }, { status: 500 });
  }
}
