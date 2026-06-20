import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminProviders } from "@/components/admin/admin-providers";
import { enforcePrivateLayout } from "@/lib/security/private-layout-guard";


export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await enforcePrivateLayout("admin");

  const session = await getServerSession(authOptions);

  if (!session) redirect("/admin/login");
  if (!session.user.isSuperAdmin) redirect("/dashboard");
  if (session.user.totpEnabled && !session.mfaVerified) redirect("/mfa");

  return (
    <AdminProviders>
      <div className="flex h-screen bg-[#080810] overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </AdminProviders>
  );
}
