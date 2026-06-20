import { ReactNode } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { AthenasDashboardLayout } from "@/components/athenas/AthenasDashboardClient";
import { enforcePrivateLayout } from "@/lib/security/private-layout-guard";

export default async function NexusLayout({ children }: { children: ReactNode }) {
  await enforcePrivateLayout("athenas");

  const session = await getServerSession(authOptions);
  if (!session) redirect("/athenas/login");
  if (!session.user.isSuperAdmin) redirect("/dashboard");
  if (session.user.totpEnabled && !session.mfaVerified) redirect("/mfa");

  return <AthenasDashboardLayout>{children}</AthenasDashboardLayout>;
}
