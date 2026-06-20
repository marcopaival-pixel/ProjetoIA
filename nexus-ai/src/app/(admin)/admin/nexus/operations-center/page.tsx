import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { OperationsCenterDashboard } from "@/components/mother-ai/operations-center-dashboard";

export const metadata: Metadata = {
  title: "Centro de Operações Nexus | Athenas Core",
  description: "Painel interativo tridimensional das IAs Filhas.",
};

export default async function OperationsCenterPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isSuperAdmin) {
    redirect("/login");
  }

  return (
    <div className="w-full h-full bg-slate-950 flex flex-col overflow-hidden">
      <OperationsCenterDashboard />
    </div>
  );
}
