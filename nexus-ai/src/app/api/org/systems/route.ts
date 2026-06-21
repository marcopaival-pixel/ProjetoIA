import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { db } from "@/lib/db";
import { existsSync, lstatSync } from "fs";
import { resolve } from "path";

/**
 * GET /api/org/systems
 * List connected external systems for the current organization.
 */
export async function GET() {
  try {
    const ctx = await getOrgContext();
    if (!ctx) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const systems = await db.externalSystem.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ systems });
  } catch (error) {
    console.error("[ORG_SYSTEMS_GET]", error);
    return NextResponse.json({ error: "Erro ao buscar sistemas conectados." }, { status: 500 });
  }
}

/**
 * POST /api/org/systems
 * Register a new external system for the current organization.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { name, connectionType, connectionPath } = await req.json();

    if (!name?.trim() || !connectionType || !connectionPath?.trim()) {
      return NextResponse.json({ error: "Campos obrigatórios ausentes." }, { status: 400 });
    }

    if (connectionType !== "LOCAL_DIR") {
      return NextResponse.json({ error: "Tipo de conexão não suportado." }, { status: 400 });
    }

    // Path Traversal & Security Validation
    const resolvedPath = resolve(connectionPath.trim());
    
    // Prevent auditing root folders or operating system folders for safety
    const lowerPath = resolvedPath.toLowerCase();
    if (
      lowerPath === "c:\\" || 
      lowerPath === "c:\\windows" || 
      lowerPath === "c:\\program files" || 
      lowerPath === "c:\\program files (x86)" ||
      lowerPath === "/" ||
      lowerPath.startsWith("/etc") ||
      lowerPath.startsWith("/var") ||
      lowerPath.startsWith("/usr") ||
      lowerPath.startsWith("/bin") ||
      lowerPath.startsWith("/sbin")
    ) {
      return NextResponse.json({ error: "Caminho proibido por motivos de segurança." }, { status: 400 });
    }

    // Check if path exists and is a directory
    if (!existsSync(resolvedPath)) {
      return NextResponse.json({ error: "Diretório local não encontrado no servidor." }, { status: 400 });
    }

    const stats = lstatSync(resolvedPath);
    if (!stats.isDirectory()) {
      return NextResponse.json({ error: "O caminho especificado não é um diretório." }, { status: 400 });
    }

    const system = await db.externalSystem.create({
      data: {
        organizationId: ctx.organizationId,
        name: name.trim(),
        connectionType,
        connectionPath: resolvedPath,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({ success: true, system }, { status: 201 });
  } catch (error) {
    console.error("[ORG_SYSTEMS_POST]", error);
    return NextResponse.json({ error: "Erro ao registrar sistema." }, { status: 500 });
  }
}
