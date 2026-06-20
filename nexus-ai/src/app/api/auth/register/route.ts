import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { generateSlug } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, organizationName } = await req.json();

    if (!name || !email || !password || !organizationName) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios." }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "A senha deve ter no mínimo 8 caracteres." }, { status: 400 });
    }

    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "Este email já está em uso." }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const slug = await generateUniqueSlug(generateSlug(organizationName));

    const user = await db.$transaction(async (tx: any) => {
      const newUser = await tx.user.create({
        data: { name, email, password: hashedPassword },
      });

      const org = await tx.organization.create({
        data: {
          name: organizationName,
          slug,
          plan: "STARTER",
          members: {
            create: {
              userId: newUser.id,
              role: "OWNER",
            },
          },
        },
      });

      await tx.motherAI.create({
        data: {
          name: "Nexus AI",
          description: "IA Mãe central",
          model: "gpt-4o",
          temperature: 0.7,
          maxTokens: 4096,
        },
      });

      await tx.knowledgeBase.create({
        data: {
          organizationId: org.id,
          name: "Central de Conhecimento Empresarial",
          description: "Biblioteca central da IA Mãe",
          category: "empresarial",
        },
      });

      return newUser;
    });

    return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
  } catch (error) {
    console.error("[REGISTER]", error);
    return NextResponse.json({ error: "Erro interno. Tente novamente." }, { status: 500 });
  }
}

async function generateUniqueSlug(base: string): Promise<string> {
  let slug = base;
  let counter = 1;
  while (await db.organization.findUnique({ where: { slug } })) {
    slug = `${base}-${counter++}`;
  }
  return slug;
}
