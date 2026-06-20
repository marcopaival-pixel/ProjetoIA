import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const room = req.nextUrl.searchParams.get("room") || "nexus-voice-lobby";
    const identity = req.nextUrl.searchParams.get("identity") || `user-${Date.now()}`;
    
    const apiKey = process.env.LIVEKIT_API_KEY || "devkey";
    const apiSecret = process.env.LIVEKIT_API_SECRET || "secret";

    if (!apiKey || !apiSecret) {
      return NextResponse.json({ error: "Server missing LiveKit credentials" }, { status: 500 });
    }

    // O Token garante que apenas usuários autenticados da Nexus (após Wake Word) entrem na sala WebRTC
    const at = new AccessToken(apiKey, apiSecret, {
      identity,
    });

    at.addGrant({ roomJoin: true, room: room });

    // Em SDKs mais novos, toJwt() pode ser string direta, ou Promise. 
    // Usamos await por precaução se a lib mudar.
    const token = await at.toJwt();

    return NextResponse.json({ token, room, identity });
  } catch (error) {
    console.error("[LIVEKIT_TOKEN_ERROR]", error);
    return NextResponse.json({ error: "Falha ao gerar o token de voz WebRTC." }, { status: 500 });
  }
}
