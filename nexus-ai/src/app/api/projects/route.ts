import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateSlug } from "@/lib/utils";

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const projects = await (db.childAI.findMany as any)({
      where: {
        organizationId: user.organizationId,
        deletedAt: null,
      },
      include: {
        _count: { select: { conversations: true } },
        knowledgeBases: { select: { _count: { select: { documents: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ projects });
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, type, description, objective, targetAudience, mainFeatures, stack, urls, manualContext } = body;

    if (!name || !description) {
      return NextResponse.json({ error: "Name and description are required" }, { status: 400 });
    }

    const slug = generateSlug(name);

    const project = await db.$transaction(async (tx: any) => {
      const childAI = await tx.childAI.create({
        data: {
          name,
          slug: `${slug}-${Date.now()}`,
          description,
          segment: type || "internal",
          objective: objective || "",
          targetAudience: targetAudience || "",
          mainFeatures: mainFeatures || "",
          stack: JSON.stringify(stack || []),
          systemPrompt: `Você é um assistente especializado no projeto "${name}". ${description}`,
          language: "pt-BR",
          organizationId: user.organizationId,
          status: "ACTIVE",
          isProject: true,
          config: JSON.stringify({ type, urls, manualContext }),
        },
      });

      const kb = await tx.knowledgeBase.create({
        data: {
          name: `Base de Conhecimento — ${name}`,
          description: `Documentos e contexto do projeto ${name}`,
          organizationId: user.organizationId,
          childAIId: childAI.id,
        },
      });

      if (manualContext && manualContext.trim().length > 0) {
        await tx.document.create({
          data: {
            name: `Contexto inicial — ${name}`,
            type: "TXT",
            content: manualContext,
            status: "PENDING",
            knowledgeBaseId: kb.id,
            size: manualContext.length,
          },
        });
      }

      return childAI;
    });

    return NextResponse.json({ project, success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
