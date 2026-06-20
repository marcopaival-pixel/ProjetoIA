import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { VoiceSettingsProvider } from "@/contexts/voice-settings-context";
import { PresenceProvider } from "@/contexts/presence-context";
import { UiSettingsProvider } from "@/contexts/ui-settings-context";
import { ChildrenAiProvider } from "@/contexts/children-ai-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminAccessBanner } from "@/components/admin/admin-access-banner";
import { DelinquencyBanner } from "@/components/billing/delinquency-banner";
import { getOrgContext } from "@/lib/org";
import { isSubscriptionBlocked } from "@/lib/billing/subscription-access";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user.isSuperAdmin && !session.adminAccess) {
    redirect("/admin/admin-access");
  }

  const ctx = await getOrgContext();
  const showDelinquencyBanner =
    !!ctx &&
    !session.adminAccess &&
    isSubscriptionBlocked(ctx.subscriptionState ?? "NONE");

  return (
    <UiSettingsProvider>
      <ChildrenAiProvider>
        <VoiceSettingsProvider>
          <PresenceProvider>
            <div className="flex h-screen bg-[#080810] overflow-hidden">
              <Sidebar />
              <main className="flex-1 overflow-y-auto flex flex-col">
                {session.adminAccess && <AdminAccessBanner />}
                {showDelinquencyBanner && <DelinquencyBanner />}
                <div className="flex-1">{children}</div>
              </main>
              <DashboardShell />
            </div>
          </PresenceProvider>
        </VoiceSettingsProvider>
      </ChildrenAiProvider>
    </UiSettingsProvider>
  );
}
