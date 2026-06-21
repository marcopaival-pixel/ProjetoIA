"use client";
// Force HMR 2

import React, { createContext, useContext, useState, useEffect } from "react";
import { DEFAULT_AVATAR_MODE, parseAvatarMode, type AvatarMode } from "@/lib/avatar";

interface UiSettings {
  showTranscription: boolean;
  responseMode: "voice_only" | "text_only" | "voice_and_text";
  showHistory: boolean;
  theme: "light" | "dark";
  fontSize: "small" | "medium" | "large";
  jarvisMode: boolean;
  animationsEnabled: boolean;
  compactMode?: boolean;
  avatarMode: AvatarMode;
}

interface UiSettingsContextType {
  uiSettings: UiSettings;
  updateUiSettings: (newSettings: Partial<UiSettings>) => void;
}

const defaultUiSettings: UiSettings = {
  showTranscription: true,
  responseMode: "voice_and_text",
  showHistory: true,
  theme: "dark",
  fontSize: "medium",
  jarvisMode: false,
  animationsEnabled: true,
  avatarMode: DEFAULT_AVATAR_MODE,
};

const UiSettingsContext = createContext<UiSettingsContextType | undefined>(undefined);

export function UiSettingsProvider({ children }: { children: React.ReactNode }) {
  const [uiSettings, setUiSettings] = useState<UiSettings>(defaultUiSettings);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("nexus_ui_settings");
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Partial<UiSettings>;
        setUiSettings({
          ...defaultUiSettings,
          ...parsed,
          avatarMode: parseAvatarMode(parsed.avatarMode),
        });
      } catch (e) {
        console.error("Error loading UI settings", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Sync theme with HTML root element if theme changes
  useEffect(() => {
    if (!isLoaded) return;
    const root = window.document.documentElement;
    if (uiSettings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [uiSettings.theme, isLoaded]);

  const updateUiSettings = (newSettings: Partial<UiSettings>) => {
    setUiSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem("nexus_ui_settings", JSON.stringify(updated));
      return updated;
    });
  };

  if (!isLoaded) return null;

  return (
    <UiSettingsContext.Provider value={{ uiSettings, updateUiSettings }}>
      {children}
    </UiSettingsContext.Provider>
  );
}

export function useUiSettings() {
  const context = useContext(UiSettingsContext);
  if (context === undefined) {
    throw new Error("useUiSettings must be used within a UiSettingsProvider");
  }
  return context;
}
