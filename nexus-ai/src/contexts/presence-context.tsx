"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";

export interface SmartSummaryData {
  newLeads: number;
  delinquentClients: number;
  dailyRevenue: number;
  pendingTasks: number;
  importantNotifications: string[];
}

interface PresenceSettings {
  isFaceEnabled: boolean;
  isVoiceEnabled: boolean;
  ownerVoiceRecognition: boolean;
  customGreeting: string;
}

interface PresenceContextProps {
  settings: PresenceSettings;
  updateSettings: (newSettings: Partial<PresenceSettings>) => void;
  activeUserId: string | null;
  activeUserName: string | null;
  smartSummaryData: SmartSummaryData | null;
  handleFaceDetected: (descriptor: Float32Array) => void;
  clearPresence: () => void;
  isRecognizing: boolean;
  
  // New properties for Speaker Verification
  activeSpeakerName: string | null;
  activeSpeakerRole: string | null;
  activeSpeakerConfidence: number | null;
  setActiveSpeaker: (name: string | null, role: string | null, confidence: number | null) => void;
}

const defaultSettings: PresenceSettings = {
  isFaceEnabled: false,
  isVoiceEnabled: false,
  ownerVoiceRecognition: false,
  customGreeting: "Olá, bem-vindo de volta",
};

const PresenceContext = createContext<PresenceContextProps | undefined>(undefined);

export function PresenceProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PresenceSettings>(defaultSettings);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [activeUserName, setActiveUserName] = useState<string | null>(null);
  const [smartSummaryData, setSmartSummaryData] = useState<SmartSummaryData | null>(null);
  const [isRecognizing, setIsRecognizing] = useState(false);

  // New speaker states
  const [activeSpeakerName, setActiveSpeakerName] = useState<string | null>(null);
  const [activeSpeakerRole, setActiveSpeakerRole] = useState<string | null>(null);
  const [activeSpeakerConfidence, setActiveSpeakerConfidence] = useState<number | null>(null);

  // Load settings from local storage
  useEffect(() => {
    const saved = localStorage.getItem("presence_settings");
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const updateSettings = (newSettings: Partial<PresenceSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem("presence_settings", JSON.stringify(updated));
      return updated;
    });
  };

  const handleFaceDetected = async (descriptor: Float32Array) => {
    // Evita loop contínuo de reconhecimento se já estiver logado
    if (activeUserId || isRecognizing) return;
    
    setIsRecognizing(true);
    try {
      // In a real app, we would fetch the user descriptors from the backend here
      // and match them. Since we are simulating:
      // const match = matchFace(descriptor, knownUsers);
      
      // Simulando um match positivo para fins de demonstração
      setTimeout(() => {
        setActiveUserId("user-demo");
        setActiveUserName("Marco"); // Mock name
        setSmartSummaryData({
          newLeads: 12,
          delinquentClients: 3,
          dailyRevenue: 15400.00,
          pendingTasks: 5,
          importantNotifications: ["Reunião de diretoria às 14h"],
        });
        
        // Log audit
        fetch("/api/presence/audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ method: "FACE", confidence: 0.95 }),
        });

        setIsRecognizing(false);
      }, 1000);
    } catch (err) {
      console.error(err);
      setIsRecognizing(false);
    }
  };

  const clearPresence = () => {
    setActiveUserId(null);
    setActiveUserName(null);
    setSmartSummaryData(null);
    setActiveSpeakerName(null);
    setActiveSpeakerRole(null);
    setActiveSpeakerConfidence(null);
  };

  const setActiveSpeaker = (name: string | null, role: string | null, confidence: number | null) => {
    setActiveSpeakerName(name);
    setActiveSpeakerRole(role);
    setActiveSpeakerConfidence(confidence);
  };

  return (
    <PresenceContext.Provider
      value={{
        settings,
        updateSettings,
        activeUserId,
        activeUserName,
        smartSummaryData,
        handleFaceDetected,
        clearPresence,
        isRecognizing,
        activeSpeakerName,
        activeSpeakerRole,
        activeSpeakerConfidence,
        setActiveSpeaker,
      }}
    >
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresence() {
  const context = useContext(PresenceContext);
  if (context === undefined) {
    throw new Error("usePresence must be used within a PresenceProvider");
  }
  return context;
}
