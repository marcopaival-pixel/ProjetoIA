import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join, resolve } from "path";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";

type RouteParams = { params: Promise<{ id: string }> };

// Recursively inspect directory (max depth 3, max files 60, ignore heavy dirs)
function scanDirectory(dir: string, currentDepth = 1, fileAccumulator: string[] = []): string[] {
  if (currentDepth > 3 || fileAccumulator.length >= 60) {
    return fileAccumulator;
  }

  try {
    const files = readdirSync(dir);
    for (const file of files) {
      if (fileAccumulator.length >= 60) break;
      if (["node_modules", ".git", ".next", "dist", "build", "playwright-report", ".cursor"].includes(file)) {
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

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { childAIId } = body;

    if (!childAIId) {
      return NextResponse.json({ error: "ID da IA Especialista é obrigatório." }, { status: 400 });
    }

    const system = await db.externalSystem.findFirst({
      where: { id, organizationId: ctx.organizationId },
    });

    if (!system) {
      return NextResponse.json({ error: "Conector de sistema não encontrado." }, { status: 404 });
    }

    const childAI = await db.childAI.findFirst({
      where: { id: childAIId, organizationId: ctx.organizationId },
    });

    if (!childAI) {
      return NextResponse.json({ error: "IA Especialista não encontrada." }, { status: 404 });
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

    // Attempt to read environment configurations
    let configSnippet = "Nenhuma configuração visível.";
    const envExamplePath = join(targetPath, ".env.example");
    if (existsSync(envExamplePath)) {
      try {
        configSnippet = readFileSync(envExamplePath, "utf8").slice(0, 1000);
      } catch {}
    }

    const auditPayload = {
      systemName: system.name,
      connectionPath: system.connectionPath,
      fileTree: relativeFiles,
      dependencies: dependenciesStr,
      environmentExample: configSnippet,
    };

    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const segment = childAI.segment || "Academia";

    // STAGE 1: Cognitive Domain Validation (Scope Classification)
    const classificationPrompt = `
Você é a IA Especialista "${childAI.name}" focada no segmento de "${segment}".
Sua função é validar se as informações estruturais do projeto fornecido pelo usuário pertencem ao segmento de "${segment}" (por exemplo, se for de Academia, deve conter termos, tabelas, dependências ou rotinas de exercícios, treinos, clientes de academia, etc.).
Se o projeto for de um domínio totalmente diferente (como um sistema hospitalar, médico, contabilidade pura, etc.), responda compatível como false.
Você deve retornar estritamente um JSON no seguinte formato:
{
  "compatible": true ou false,
  "reason": "Explicação curta do motivo da decisão"
}
Retorne APENAS o JSON válido.
`;

    const classificationResponse = await generateText({
      model: openai(childAI.model || "gpt-4o"),
      system: classificationPrompt,
      prompt: `Informações do Projeto Auditado:\n${JSON.stringify(auditPayload, null, 2)}`,
    });

    let compatible = true;
    try {
      const cleanClassifyText = classificationResponse.text.trim().replace(/^```json/, "").replace(/```$/, "").trim();
      const result = JSON.parse(cleanClassifyText);
      compatible = !!result.compatible;
    } catch (e) {
      console.warn("Erro ao fazer parse do JSON de classificação, assumindo compatível.", e);
    }

    // If domains mismatch, trigger the early halt
    if (!compatible) {
      const outOfScopeMessage = `Não fui treinada para dar suporte a um sistema que não seja de ${segment.toLowerCase()}.`;
      const outOfScopeReport = {
        score: 0,
        critique: outOfScopeMessage,
        vulnerabilities: [],
        actions: [],
      };

      const updatedSystem = await db.externalSystem.update({
        where: { id },
        data: {
          status: "ACTIVE",
          lastAuditAt: new Date(),
          lastAuditScore: 0,
          lastAuditReport: outOfScopeReport as any,
        },
      });

      return NextResponse.json({ success: true, system: updatedSystem, outOfScope: true });
    }

    // STAGE 2: Deep Cognitive Audit
    const systemPrompt = `
Você é a IA Especialista "${childAI.name}" focada em "${segment}".
Você está realizando uma auditoria técnica em um sistema de software conectado à sua central de operações.
Analise as informações do sistema (árvore de arquivos, dependências e configurações) fornecidas pelo usuário sob a perspectiva de um arquiteto especialista em "${segment}".
Você deve retornar estritamente um objeto JSON com o parecer técnico e auditoria, contendo notas de qualidade, vulnerabilidades e prioridades.
A resposta deve seguir estritamente o seguinte formato JSON:
{
  "score": 85,
  "critique": "Opinião técnica da IA detalhando a qualidade arquitetural e aderência às melhores práticas de desenvolvimento.",
  "vulnerabilities": [
    {
      "title": "Nome curto da vulnerabilidade",
      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
      "impact": "Descrição do impacto operacional",
      "solution": "Passo para correção sugerido pela IA",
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
      model: openai(childAI.model || "gpt-4o"),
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
    console.error("[ORG_SYSTEM_AUDIT_POST]", error);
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
