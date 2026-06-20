"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";

interface VoiceSettings {
  isWakeWordEnabled: boolean;
  wakeWord: string;
  language: string;
  sensitivity: "high" | "medium" | "low";
  aiVoice: string;
  autoFullScreenOnWakeWord: boolean;
  aiName: string;
  allowBargeIn: boolean;
  bargeInMode: "interrupt" | "pause" | "queue";
  requireWakeWordForBargeIn: boolean;
  vadEnabled: boolean;
  echoCancellation: boolean;
  ownerVoiceRecognition: boolean;
  lowVolumeMode: boolean;
  antiSelfTriggering: boolean;
  requireWakeWordAlways: boolean;
}

interface VoiceSettingsContextType {
  settings: VoiceSettings;
  updateSettings: (newSettings: Partial<VoiceSettings>) => void;
  isSettingsModalOpen: boolean;
  setSettingsModalOpen: (open: boolean) => void;
}

const defaultSettings: VoiceSettings = {
  isWakeWordEnabled: true,
  wakeWord: "assistente",
  language: "pt-BR",
  sensitivity: "high",
  aiVoice: "alloy",
  autoFullScreenOnWakeWord: true,
  aiName: "Minha IA",
  allowBargeIn: true,
  bargeInMode: "interrupt",
  requireWakeWordForBargeIn: true,
  vadEnabled: true,
  echoCancellation: true,
  ownerVoiceRecognition: false,
  lowVolumeMode: true,
  antiSelfTriggering: true,
  requireWakeWordAlways: false,
};

const VoiceSettingsContext = createContext<VoiceSettingsContextType | undefined>(undefined);

export function VoiceSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<VoiceSettings>(defaultSettings);
  const [isSettingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("nexus_voice_settings");
    if (stored) {
      try {
        setSettings({ ...defaultSettings, ...JSON.parse(stored) });
      } catch (e) {
        console.error("Error loading voice settings", e);
      }
    }
    setIsLoaded(true);
  }, []);

  const updateSettings = useCallback((newSettings: Partial<VoiceSettings>) => {
    setSettings((prev) => {
      const hasChanges = Object.entries(newSettings).some(
        ([key, value]) => prev[key as keyof VoiceSettings] !== value
      );
      if (!hasChanges) return prev;

      const updated = { ...prev, ...newSettings };
      localStorage.setItem("nexus_voice_settings", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const contextValue = useMemo(
    () => ({ settings, updateSettings, isSettingsModalOpen, setSettingsModalOpen }),
    [settings, updateSettings, isSettingsModalOpen]
  );

  if (!isLoaded) return null; // Wait for settings to load before rendering

  return (
    <VoiceSettingsContext.Provider value={contextValue}>
      {children}
    </VoiceSettingsContext.Provider>
  );
}

export function useVoiceSettings() {
  const context = useContext(VoiceSettingsContext);
  if (context === undefined) {
    throw new Error("useVoiceSettings must be used within a VoiceSettingsProvider");
  }
  return context;
}
