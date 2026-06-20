import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Header } from "@/components/layout/header";
import { DashboardOverview } from "@/components/dashboard/overview";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  return (
    <div className="flex flex-col h-full">
      <Header title="Dashboard da IA Filha" />
      <div className="flex-1 overflow-y-auto p-6">
        <DashboardOverview userName={session?.user?.name ?? "Usuário"} />
      </div>
    </div>
  );
}
