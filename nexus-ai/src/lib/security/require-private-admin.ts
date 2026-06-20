import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/admin-access";
import { assertPrivateNetworkAccess } from "@/lib/security/nexus-private-access";

export function enforcePrivateAdminNetwork(req: Request): NextResponse | null {
  try {
    assertPrivateNetworkAccess(getClientIp(req));
    return null;
  } catch {
    return NextResponse.json(
      { error: "Acesso restrito à rede privada (VPN/VPC)." },
      { status: 403 }
    );
  }
}

export async function requirePrivateAdminNetwork(req: Request): Promise<void> {
  assertPrivateNetworkAccess(getClientIp(req));
}
