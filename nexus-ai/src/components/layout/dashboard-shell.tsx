"use client";

import { useEffect } from "react";
import { FloatingVoiceButton } from "@/components/avatar/floating-voice-button";
import { useChildrenAi } from "@/contexts/children-ai-context";
import { useVoiceSettings } from "@/contexts/voice-settings-context";
import { buildClientWakeWords } from "@/lib/client-panel";

export function DashboardShell() {
  const { activeChildAI } = useChildrenAi();
  const { updateSettings } = useVoiceSettings();

  useEffect(() => {
    if (!activeChildAI) return;

    const wakeWords = buildClientWakeWords(activeChildAI.name, activeChildAI.slug);
    updateSettings({
      aiName: activeChildAI.name,
      wakeWord: wakeWords[0] ?? "assistente",
    });
  }, [activeChildAI?.id, activeChildAI?.name, activeChildAI?.slug, updateSettings]);

  if (!activeChildAI) return null;

  return (
    <FloatingVoiceButton
      aiName={activeChildAI?.name ?? "Minha IA"}
      primaryColor={activeChildAI?.primaryColor ?? "#6366f1"}
      accentColor={activeChildAI?.accentColor ?? "#8b5cf6"}
      childAIId={activeChildAI?.id}
      avatarType={activeChildAI?.avatarType}
      avatarConfig={
        activeChildAI?.avatarConfig as { style?: string; animation?: string } | null | undefined
      }
      chatMode="simulation"
    />
  );
}
