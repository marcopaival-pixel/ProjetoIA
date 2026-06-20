"use client";

import { ReactNode } from "react";
import { VoiceSettingsProvider } from "@/contexts/voice-settings-context";
import { PresenceProvider } from "@/contexts/presence-context";
import { UiSettingsProvider } from "@/contexts/ui-settings-context";
import { MotherAISettingsProvider } from "@/contexts/mother-ai-settings-context";
import { ChildrenAiProvider } from "@/contexts/children-ai-context";
import { FloatingVoiceButton } from "@/components/avatar/floating-voice-button";

export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <UiSettingsProvider>
      <MotherAISettingsProvider>
        <ChildrenAiProvider>
          <VoiceSettingsProvider>
            <PresenceProvider>
              {children}
              <FloatingVoiceButton aiName="Athenas IA Mãe" primaryColor="#00f0ff" aiId="mother" />
            </PresenceProvider>
          </VoiceSettingsProvider>
        </ChildrenAiProvider>
      </MotherAISettingsProvider>
    </UiSettingsProvider>
  );
}
