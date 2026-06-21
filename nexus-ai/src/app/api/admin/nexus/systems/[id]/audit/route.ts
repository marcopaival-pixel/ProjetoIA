import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join, resolve } from "path";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";

type RouteParams = { params: Promise<{ id: string }> };

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isSuperAdmin) {
    return null;
  }
  return session;
}

// Recursively inspect directory (max depth 3, max files 60, ignore heavy dirs)
function scanDirectory(dir: string, currentDepth = 1, fileAccumulator: string[] = []): string[] {
  if (currentDepth > 3 || fileAccumulator.length >= 60) {
    return fileAccumulator;
  }

  try {
    const files = readdirSync(dir);
    for (const file of files) {
      if (fileAccumulator.length >= 60) break;
      if (["node_modules", ".git", ".next", "dist", "build", "node_modules", "playwright-report", ".cursor"].includes(file)) {
        continue;
      }
      
      const fullPath = join(dir, file);
      const isDir = statSync(fullPath).isDirectory();
      
      if (isDir) {
        scanDirectory(fullPath, currentDepth + 1, fileAccumulator);
      } else {
        fileAccumulator.push(fullPath);
      }
    }
  } catch (err) {
    console.error(`Error scanning ${dir}:`, err);
  }
  return fileAccumulator;
}

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireSuperAdmin();
    if (!session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
    }

    const { id } = await params;
    const system = await db.externalSystem.findUnique({
      where: { id },
    });

    if (!system) {
      return NextResponse.json({ error: "Conector de sistema não encontrado." }, { status: 404 });
    }

    // Set status to Auditing
    await db.externalSystem.update({
      where: { id },
      data: { status: "AUDITING" },
    });

    const targetPath = resolve(system.connectionPath);

    // Double safety check against path traversal
    const lowerPath = targetPath.toLowerCase();
    if (
      lowerPath === "c:\\" || 
      lowerPath === "c:\\windows" || 
      lowerPath === "/" ||
      lowerPath.startsWith("/etc")
    ) {
      await db.externalSystem.update({
        where: { id },
        data: { status: "FAILED" },
      });
      return NextResponse.json({ error: "Operação bloqueada por regras de segurança de diretório." }, { status: 400 });
    }

    if (!existsSync(targetPath)) {
      await db.externalSystem.update({
        where: { id },
        data: { status: "FAILED" },
      });
      return NextResponse.json({ error: "Diretório do sistema externo não está mais acessível." }, { status: 400 });
    }

    // Scan layout
    const allFiles = scanDirectory(targetPath);
    const relativeFiles = allFiles.map(f => f.replace(targetPath, ""));

    // Attempt to read package.json
    let dependenciesStr = "Não encontrado";
    const packageJsonPath = join(targetPath, "package.json");
    if (existsSync(packageJsonPath)) {
      try {
        const pkg = JSON.parse(readFileSync(packageJsonPath, "utf8"));
        dependenciesStr = JSON.stringify({
          dependencies: pkg.dependencies || {},
          devDependencies: pkg.devDependencies || {},
        });
      } catch {}
    }

    // Attempt to read prisma schema or configuration files if any
    let configSnippet = "Nenhuma configuração visível.";
    const envExamplePath = join(targetPath, ".env.example");
    if (existsSync(envExamplePath)) {
      try {
        configSnippet = readFileSync(envExamplePath, "utf8").slice(0, 1000);
      } catch {}
    }

    // Prepare prompt payload for the Mother AI Audit Model
    const auditPayload = {
      systemName: system.name,
      connectionPath: system.connectionPath,
      fileTree: relativeFiles,
      dependencies: dependenciesStr,
      environmentExample: configSnippet,
    };

    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const systemPrompt = `
Você é a Athenas IA Mãe. Você está realizando uma auditoria técnica em um sistema de software conectado à sua central de operações.
Analise as informações do sistema (árvore de arquivos, dependências e configurações) fornecidas pelo usuário.
Você deve retornar estritamente um objeto JSON com o parecer técnico e auditoria, contendo notas de qualidade, vulnerabilidades e prioridades.
A resposta deve seguir estritamente o seguinte formato JSON:
{
  "score": 85,
  "critique": "Opinião técnica da IA Mãe detalhando a qualidade arquitetural e organizacional do projeto.",
  "vulnerabilities": [
    {
      "title": "Nome curto da vulnerabilidade",
      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
      "impact": "Descrição do impacto operacional",
      "solution": "Passo para correção sugerido pela IA Mãe",
      "priority": "IMMEDIATE" | "HIGH" | "MEDIUM" | "LOW"
    }
  ],
  "actions": [
    "Ação recomendada 1",
    "Ação recomendada 2"
  ]
}
Responda estritamente em português do Brasil e retorne APENAS o JSON válido.
`;

    const response = await generateText({
      model: openai("gpt-4o"),
      system: systemPrompt,
      prompt: `Mapeamento do Sistema Conectado:\n${JSON.stringify(auditPayload, null, 2)}`,
    });

    const cleanText = response.text.trim().replace(/^```json/, "").replace(/```$/, "").trim();
    const auditReport = JSON.parse(cleanText);

    // Save audit details to DB
    const updatedSystem = await db.externalSystem.update({
      where: { id },
      data: {
        status: "ACTIVE",
        lastAuditAt: new Date(),
        lastAuditScore: Number(auditReport.score ?? 50),
        lastAuditReport: auditReport,
      },
    });

    return NextResponse.json({ success: true, system: updatedSystem });
  } catch (error) {
    console.error("[SYSTEM_AUDIT_POST]", error);
    try {
      const { id } = await params;
      await db.externalSystem.update({
        where: { id },
        data: { status: "FAILED" },
      });
    } catch {}
    return NextResponse.json({ error: "Falha ao processar a auditoria do sistema externo." }, { status: 500 });
  }
}
