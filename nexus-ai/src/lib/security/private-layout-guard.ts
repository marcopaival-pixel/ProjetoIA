import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { assertPrivateNetworkAccess } from "@/lib/security/nexus-private-access";

export async function enforcePrivateLayout(level: "admin" | "athenas"): Promise<void> {
  const headersList = await headers();
  const forwarded = headersList.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown";

  try {
    assertPrivateNetworkAccess(ip);
  } catch {
    redirect(`/unauthorized-network?level=${level}`);
  }
}
