"use client";

import React, { useState, useCallback } from "react";
import { Mic, Settings } from "lucide-react";
import { FullScreenAssistant } from "./full-screen-assistant";
import { AvatarManager } from "./avatar-manager";
import { ChildAIAvatar } from "@/components/children-ai/avatar";
import { WakeWordListener } from "../voice/wake-word-listener";
import { VoiceSettingsModal } from "../voice/voice-settings-modal";
import { useVoiceSettings } from "@/contexts/voice-settings-context";
import { useUiSettings } from "@/contexts/ui-settings-context";
import { usePresence } from "@/contexts/presence-context";
import { CameraFeed } from "@/components/camera/camera-feed";
import { buildClientWakeWords } from "@/lib/client-panel";

interface FloatingVoiceButtonProps {
  aiName?: string;
  primaryColor?: string;
  accentColor?: string;
  aiId?: string;
  childAIId?: string;
  avatarType?: string;
  avatarConfig?: { style?: string; animation?: string } | null;
  chatMode?: "simulation" | "production";
}

export function FloatingVoiceButton({
  aiName = "Minha IA",
  primaryColor = "#6366f1",
  accentColor = "#8b5cf6",
  aiId,
  childAIId,
  avatarType,
  avatarConfig,
  chatMode = "simulation",
}: FloatingVoiceButtonProps) {
  const [open, setOpen] = useState(false);
  const [initialCommand, setInitialCommand] = useState<string | undefined>(undefined);
  const { settings, setSettingsModalOpen } = useVoiceSettings();
  const { uiSettings } = useUiSettings();
  const { settings: presenceSettings, handleFaceDetected, activeUserId } = usePresence();

  React.useEffect(() => {
    const handleOpenWithCommand = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setInitialCommand(customEvent.detail);
        setOpen(true);
      }
    };
    window.addEventListener("nexus-ai-open-command", handleOpenWithCommand);
    return () => window.removeEventListener("nexus-ai-open-command", handleOpenWithCommand);
  }, []);

  const onFaceDetected = useCallback((descriptor: Float32Array) => {
    handleFaceDetected(descriptor);
    if (!activeUserId && presenceSettings.isFaceEnabled) {
      setOpen(true);
    }
  }, [handleFaceDetected, activeUserId, presenceSettings.isFaceEnabled]);

  const isClientMode = Boolean(childAIId);

  const handleWakeWordDetected = useCallback((text?: string) => {
    const wakeWords = isClientMode
      ? buildClientWakeWords(settings.aiName || aiName)
      : ["atenas", "athenas", "antenas", "nexus", "nexos", "nexo", "nesus", "ia mae"];
    let command = text || "";
    for (const w of wakeWords) {
      const idx = command.toLowerCase().indexOf(w);
      if (idx !== -1) {
        command = command.substring(idx + w.length).trim();
        break;
      }
    }
    setInitialCommand(command.length > 3 ? command : undefined);
    setOpen(true);
  }, [isClientMode, settings.aiName, aiName]);

  return (
    <>
      <WakeWordListener
        onWakeWordDetected={handleWakeWordDetected}
        isAssistantOpen={open}
        clientMode={isClientMode}
      />
      <VoiceSettingsModal showAvatarMode={!isClientMode} />

      {!open && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-3">
          <button
            onClick={() => setSettingsModalOpen(true)}
            className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full text-white/70 hover:text-white transition shadow-lg border border-white/10"
            title="Configurações de Voz"
          >
            <Settings className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => setOpen(true)}
            title="Abrir assistente de voz"
            className="hover:scale-110 transition-transform duration-200"
            style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
          >
            <div className="relative">
              {isClientMode ? (
                <ChildAIAvatar
                  state="idle"
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  size="sm"
                  aiName={settings.aiName || aiName}
                  avatarType={avatarType}
                  avatarConfig={avatarConfig}
                />
              ) : (
                <AvatarManager
                  mode={uiSettings.avatarMode}
                  state="idle"
                  primaryColor={primaryColor}
                  size="sm"
                  showToggle={false}
                />
              )}
              {/* Mic icon overlay */}
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ pointerEvents: "none" }}
              >
                <Mic
                  className="text-white drop-shadow"
                  style={{ width: 22, height: 22, filter: "drop-shadow(0 0 4px rgba(255,255,255,0.8))" }}
                />
              </div>
            </div>
          </button>
        </div>
      )}

      <FullScreenAssistant
        isOpen={open}
        onClose={() => { setOpen(false); setInitialCommand(undefined); }}
        aiName={settings.aiName || aiName}
        primaryColor={primaryColor}
        accentColor={accentColor}
        aiId={aiId}
        childAIId={childAIId}
        avatarType={avatarType}
        avatarConfig={avatarConfig}
        chatMode={chatMode}
        inline={false}
        initialCommand={initialCommand}
      />

      {/* Hidden Global Camera Feed for Intelligent Presence */}
      {presenceSettings.isFaceEnabled && (
        <div className="absolute opacity-0 pointer-events-none">
          <CameraFeed 
            isActive={true} 
            onFaceDescriptorDetected={onFaceDetected} 
            detectionInterval={2000}
          />
        </div>
      )}
    </>
  );
}
