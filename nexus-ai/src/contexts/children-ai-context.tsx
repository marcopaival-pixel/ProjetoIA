"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { hasPermission, type Permission } from "@/lib/permissions";

export interface ChildAI {
  id: string;
  name: string;
  slug: string;
  segment: string;
  systemPrompt?: string;
  primaryColor: string;
  accentColor?: string;
  personality?: string | null;
  tone?: string | null;
  avatarType?: string;
  avatarConfig?: unknown;
  voiceId?: string | null;
  model?: string;
  isActive?: boolean;
  config?: Record<string, unknown> | null;
}

interface OrgContextData {
  role: string;
  roleLabel: string;
  organizationId: string;
  adminAccessMode?: "VIEW" | "MAINTENANCE" | null;
}

interface ChildrenAiContextType {
  availableAIs: ChildAI[];
  activeChildAI: ChildAI | null;
  setActiveChildAI: (ai: ChildAI | null) => void;
  summonedAIs: ChildAI[];
  orgContext: OrgContextData | null;
  refreshAIs: () => Promise<void>;
  summonAI: (name: string) => boolean;
  dismissAI: (name: string) => boolean;
  dismissAll: () => void;
  can: (permission: Permission) => boolean;
  isLoading: boolean;
}

const STORAGE_KEY = "nexus-active-child-ai";

const ChildrenAiContext = createContext<ChildrenAiContextType | undefined>(undefined);

export function ChildrenAiProvider({ children }: { children: React.ReactNode }) {
  const [availableAIs, setAvailableAIs] = useState<ChildAI[]>([]);
  const [activeChildAI, setActiveChildAIState] = useState<ChildAI | null>(null);
  const [summonedAIs, setSummonedAIs] = useState<ChildAI[]>([]);
  const [orgContext, setOrgContext] = useState<OrgContextData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setActiveChildAI = useCallback((ai: ChildAI | null) => {
    setActiveChildAIState(ai);
    if (ai) {
      localStorage.setItem(STORAGE_KEY, ai.id);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const refreshAIs = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/org/me");
      if (!res.ok) return;

      const data = await res.json();
      const ais: ChildAI[] = data.childAIs || [];

      setOrgContext({
        role: data.role,
        roleLabel: data.roleLabel,
        organizationId: data.organizationId,
        adminAccessMode: data.adminAccessMode ?? null,
      });
      setAvailableAIs(ais);

      const storedId = localStorage.getItem(STORAGE_KEY);
      const stored = storedId ? ais.find((a) => a.id === storedId) : null;
      const nextActive = stored ?? ais[0] ?? null;
      setActiveChildAIState(nextActive);
      if (nextActive) {
        localStorage.setItem(STORAGE_KEY, nextActive.id);
      }
    } catch (error) {
      console.error("Failed to fetch child AIs:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAIs();
  }, [refreshAIs]);

  const can = useCallback(
    (permission: Permission) => {
      if (!orgContext) return false;
      return hasPermission(orgContext.role, permission, orgContext.adminAccessMode ?? undefined);
    },
    [orgContext]
  );

  const summonAI = (name: string) => {
    const ai = availableAIs.find(
      (a) => a.name.toLowerCase() === name.toLowerCase() || a.slug.toLowerCase() === name.toLowerCase()
    );
    if (!ai) return false;

    setSummonedAIs((prev) => {
      if (prev.some((p) => p.id === ai.id)) return prev;
      return [...prev, ai];
    });
    return true;
  };

  const dismissAI = (name: string) => {
    let removed = false;
    setSummonedAIs((prev) => {
      const filtered = prev.filter(
        (a) => a.name.toLowerCase() !== name.toLowerCase() && a.slug.toLowerCase() !== name.toLowerCase()
      );
      if (filtered.length < prev.length) removed = true;
      return filtered;
    });
    return removed;
  };

  const dismissAll = () => {
    setSummonedAIs([]);
  };

  return (
    <ChildrenAiContext.Provider
      value={{
        availableAIs,
        activeChildAI,
        setActiveChildAI,
        summonedAIs,
        orgContext,
        refreshAIs,
        summonAI,
        dismissAI,
        dismissAll,
        can,
        isLoading,
      }}
    >
      {children}
    </ChildrenAiContext.Provider>
  );
}

export function useChildrenAi() {
  const context = useContext(ChildrenAiContext);
  if (context === undefined) {
    throw new Error("useChildrenAi must be used within a ChildrenAiProvider");
  }
  return context;
}
