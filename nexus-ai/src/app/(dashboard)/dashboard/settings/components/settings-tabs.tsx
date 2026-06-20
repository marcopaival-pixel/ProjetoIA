"use client";

import { useState } from "react";
import { User, Building, Sliders, Brain, KeyRound, Bell, Monitor } from "lucide-react";
import { ProfileSettings } from "./profile-settings";
import { OrganizationSettings } from "./organization-settings";
import { PreferencesSettings } from "./preferences-settings";
import { AIIdentitySettings } from "./ai-identity-settings";
import { LlmSettingsPanel } from "./llm-settings";
import { NotificationSettingsPanel } from "./notification-settings";
import { DesktopClientDownload } from "./desktop-download";
import { cn } from "@/lib/utils";
import { useChildrenAi } from "@/contexts/children-ai-context";

const tabs = [
  { id: "desktop", label: "Athenas Desktop", icon: Monitor },
  { id: "ai-identity", label: "Identidade da IA", icon: Brain },
  { id: "llm", label: "Consumo de IA", icon: KeyRound, requiresWrite: true },
  { id: "notifications", label: "Notificações", icon: Bell, requiresWrite: true },
  { id: "profile", label: "Meu Perfil", icon: User },
  { id: "organization", label: "Organização", icon: Building, requiresWrite: true },
  { id: "preferences", label: "Preferências", icon: Sliders },
];

export function SettingsTabs() {
  const [activeTab, setActiveTab] = useState("ai-identity");
  const { can, activeChildAI } = useChildrenAi();

  const visibleTabs = tabs.filter((tab) => {
    if (tab.id === "desktop") return true;
    if (tab.id === "ai-identity") return !!activeChildAI;
    if ("requiresWrite" in tab && tab.requiresWrite) return can("settings:write");
    return true;
  });

  return (
    <div className="flex flex-col md:flex-row gap-8 w-full max-w-5xl mx-auto">
      <aside className="w-full md:w-64 shrink-0">
        <nav className="flex flex-row md:flex-col gap-2 overflow-x-auto pb-4 md:pb-0">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
                  isActive
                    ? "bg-indigo-500/10 text-indigo-400"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-indigo-400" : "text-gray-500")} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 bg-[#1a1a2e]/50 border border-white/5 rounded-2xl p-6 md:p-8 min-h-[500px]">
        {activeTab === "desktop" && <DesktopClientDownload />}
        {activeTab === "ai-identity" && <AIIdentitySettings />}
        {activeTab === "llm" && <LlmSettingsPanel />}
        {activeTab === "notifications" && <NotificationSettingsPanel />}
        {activeTab === "profile" && <ProfileSettings />}
        {activeTab === "organization" && <OrganizationSettings />}
        {activeTab === "preferences" && <PreferencesSettings />}
      </div>
    </div>
  );
}
