"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { parseMotherAvatarConfig, type MotherAvatarConfig } from "@/lib/mother-ai-config";

export type { MotherAvatarConfig };

export interface MotherAISettings {
  name: string;
  voiceId: string;
  showWrittenResponse: boolean;
}

interface MotherAISettingsContextType {
  settings: MotherAISettings;
  isLoaded: boolean;
  refreshSettings: () => Promise<void>;
}

const defaultSettings: MotherAISettings = {
  name: "Nexus AI",
  voiceId: "alloy",
  showWrittenResponse: true,
};

const MotherAISettingsContext = createContext<MotherAISettingsContextType | undefined>(undefined);

export function MotherAISettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<MotherAISettings>(defaultSettings);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/mother-ai");
      if (!res.ok) return;
      const data = await res.json();
      const avatarConfig = parseMotherAvatarConfig(data.avatarConfig);
      setSettings({
        name: data.name ?? defaultSettings.name,
        voiceId: data.voiceId ?? defaultSettings.voiceId,
        showWrittenResponse: avatarConfig.showWrittenResponse ?? true,
      });
    } catch (e) {
      console.error("Error loading Mother AI settings", e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <MotherAISettingsContext.Provider value={{ settings, isLoaded, refreshSettings }}>
      {children}
    </MotherAISettingsContext.Provider>
  );
}

export function useMotherAISettings() {
  const context = useContext(MotherAISettingsContext);
  if (context === undefined) {
    throw new Error("useMotherAISettings must be used within a MotherAISettingsProvider");
  }
  return context;
}
