import { NextRequest, NextResponse } from "next/server";
import { desktopCorsHeaders, withDesktopCors } from "@/lib/desktop/context";
import {
  authenticateDesktopUser,
  listUserOrganizations,
  parseAuthChannel,
  refreshDesktopTokens,
  revokeDesktopDevice,
  type DesktopAuthResponse,
} from "@/lib/desktop/auth-service";
import { verifyAccessToken } from "@/lib/desktop/tokens";

function mapAuthResponse(result: DesktopAuthResponse, origin: string | null) {
  if (result.status === "ok") {
    return withDesktopCors(NextResponse.json(result.session), origin);
  }
  if (result.status === "select_child_ai") {
    return withDesktopCors(
      NextResponse.json(
        {
          code: "CHILD_AI_SELECTION_REQUIRED",
          error: result.message,
          eligibleChildAIs: result.eligibleChildAIs,
        },
        { status: 409 }
      ),
      origin
    );
  }
  return withDesktopCors(NextResponse.json({ error: result.message }, { status: 403 }), origin);
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: desktopCorsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "refresh") {
      const { refreshToken, deviceId } = body;
      const channel = parseAuthChannel(body);
      if (!refreshToken || !deviceId) {
        return withDesktopCors(
          NextResponse.json({ error: "refreshToken e deviceId são obrigatórios" }, { status: 400 }),
          origin
        );
      }
      const result = await refreshDesktopTokens({ refreshToken, deviceId, channel });
      if (!result) {
        return withDesktopCors(NextResponse.json({ error: "Sessão inválida" }, { status: 401 }), origin);
      }
      return mapAuthResponse(result, origin);
    }

    const { email, password, deviceId, deviceName, organizationId, childAIId } = body;
    if (!email || !password || !deviceId) {
      return withDesktopCors(
        NextResponse.json({ error: "email, password e deviceId são obrigatórios" }, { status: 400 }),
        origin
      );
    }

    const channel = parseAuthChannel(body);
    const result = await authenticateDesktopUser({
      email,
      password,
      deviceId,
      deviceName,
      organizationId,
      channel,
      childAIId,
    });

    if (!result) {
      return withDesktopCors(NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 }), origin);
    }

    return mapAuthResponse(result, origin);
  } catch (error) {
    console.error("[DESKTOP_AUTH_DEVICE]", error);
    return withDesktopCors(
      NextResponse.json({ error: "Erro ao autenticar dispositivo" }, { status: 500 }),
      origin
    );
  }
}

export async function GET(req: NextRequest) {
  const origin = req.headers.get("origin");
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
  }

  const payload = verifyAccessToken(authHeader.slice(7).trim());
  if (!payload) {
    return withDesktopCors(NextResponse.json({ error: "Token inválido" }, { status: 401 }), origin);
  }

  const organizations = await listUserOrganizations(payload.sub);
  return withDesktopCors(NextResponse.json({ organizations }), origin);
}

export async function DELETE(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return withDesktopCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), origin);
    }

    const payload = verifyAccessToken(authHeader.slice(7).trim());
    if (!payload) {
      return withDesktopCors(NextResponse.json({ error: "Token inválido" }, { status: 401 }), origin);
    }

    const body = await req.json().catch(() => ({}));
    const deviceId = (body.deviceId as string) || payload.deviceId;
    const channel = body.channel ? parseAuthChannel(body) : payload.channel;
    const revoked = await revokeDesktopDevice(payload.sub, deviceId, channel);
    if (!revoked) {
      return withDesktopCors(NextResponse.json({ error: "Dispositivo não encontrado" }, { status: 404 }), origin);
    }

    return withDesktopCors(NextResponse.json({ ok: true }), origin);
  } catch (error) {
    console.error("[DESKTOP_AUTH_REVOKE]", error);
    return withDesktopCors(NextResponse.json({ error: "Erro ao revogar sessão" }, { status: 500 }), origin);
  }
}
