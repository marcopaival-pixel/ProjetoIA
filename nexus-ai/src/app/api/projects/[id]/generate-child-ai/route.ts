import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import OpenAI from "openai";
import { generateSlug } from "@/lib/utils";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    const user = session?.user as any;
    if (!user?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const project = await db.childAI.findFirst({
      where: { id, organizationId: user.organizationId },
      include: {
        knowledgeBases: {
          include: {
            documents: { where: { status: "APPROVED" }, take: 10 },
          },
        },
      },
    }) as any;

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const contextDocs = project.knowledgeBases?.[0]?.documents
      .map((d: any) => d.content)
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 8000) || "";

    const analysisPrompt = `Você é a IA Mãe do sistema Nexus AI. Analise o projeto abaixo e crie uma IA Filha especializada.

PROJETO:
- Nome: ${project.name}
- Descrição: ${project.description}
- Segmento: ${project.segment}
- Objetivo: ${project.objective || "Não informado"}
- Stack: ${project.stack || "Não informado"}
${contextDocs ? `\nCONTEXTO ADICIONAL:\n${contextDocs}` : ""}

Gere um JSON com exatamente esta estrutura:
{
  "name": "nome da IA filha (ex: Academy AI)",
  "segment": "segmento específico",
  "description": "descrição de 1-2 frases",
  "tone": "tom de voz (ex: Profissional e amigável)",
  "color": "hex color que combina com o segmento",
  "systemPrompt": "prompt base detalhado e otimizado (mínimo 200 palavras)",
  "faq": [
    {"q": "pergunta frequente", "a": "resposta ideal"},
    {"q": "outra pergunta", "a": "outra resposta"},
    {"q": "terceira pergunta", "a": "terceira resposta"},
    {"q": "quarta pergunta", "a": "quarta resposta"}
  ],
  "capabilities": ["cap1", "cap2", "cap3", "cap4", "cap5"],
  "integrations": ["WhatsApp", "integração relevante"],
  "persona": "nome humanizado da IA (ex: Marina, Carlos)"
}

Retorne APENAS o JSON válido, sem markdown ou comentários.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: analysisPrompt }],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const raw = completion.choices[0].message.content || "{}";

    let proposal;
    try {
      proposal = JSON.parse(raw);
    } catch {
      const jsonMatch = raw.match(/\{[\s\S]+\}/);
      proposal = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    }

    if (!proposal) {
      return NextResponse.json({ error: "Failed to generate proposal" }, { status: 500 });
    }

    return NextResponse.json({ proposal, projectName: project.name });
  } catch (error) {
    console.error("generate-child-ai error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    const userPut = session?.user as any;
    if (!userPut?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { proposal } = body;

    const slug = `${generateSlug(proposal.name)}-${Date.now()}`;

    const childAI = await (db.childAI.create as any)({
      data: {
        name: proposal.name,
        slug,
        description: proposal.description,
        segment: proposal.segment,
        objective: proposal.capabilities?.join(", ") || "",
        systemPrompt: proposal.systemPrompt,
        tone: proposal.tone,
        color: proposal.color,
        language: "pt-BR",
        persona: proposal.persona || proposal.name,
        organizationId: userPut.organizationId,
        status: "ACTIVE",
        parentProjectId: id,
        config: JSON.stringify({
          faq: proposal.faq,
          integrations: proposal.integrations,
        }),
      },
    });

    return NextResponse.json({ childAI, success: true }, { status: 201 });
  } catch (error) {
    console.error("create-child-ai error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
