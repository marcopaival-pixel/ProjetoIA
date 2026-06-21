export type DesktopChannel = "CHILD" | "MOTHER";

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  channel: DesktopChannel;
  user: { id: string; name: string | null; email: string };
  organization: { id: string; name: string; slug: string };
  role: string;
  childAIId: string | null;
  childAISelection?: {
    canChoose: boolean;
    eligibleCount: number;
  };
};

export type EligibleChildAI = {
  id: string;
  name: string;
  slug: string;
  primaryColor: string;
  accentColor: string;
};

export type ChildAISelectionRequired = {
  code: "CHILD_AI_SELECTION_REQUIRED";
  error: string;
  eligibleChildAIs: EligibleChildAI[];
};

export type DesktopConfig = {
  channel?: DesktopChannel;
  productName?: string;
  channelLabel?: string;
  personaName?: string;
  tenantName?: string;
  organization?: { id: string; name: string; slug: string; plan: string };
  user?: { id: string; name: string | null; email: string };
  role?: string;
  roleLabel?: string;
  defaultChildAIId?: string | null;
  canChooseChildAI?: boolean;
  planLimit?: number;
  modules?: Array<{ id: string; label: string; path: string; url: string }>;
  avatar?: {
    url: string | null;
    type: string;
    primaryColor: string;
    accentColor: string;
    mode?: "orbital" | "human";
  };
  voice?: { enabled: boolean; pushToTalk: boolean; wakeWordEnabled: boolean; voiceId?: string };
  showWrittenResponse?: boolean;
  shortcuts?: Record<string, string>;
  nexusUrl?: string;
  features?: {
    voice: boolean;
    avatar: boolean;
    wakeWord: boolean;
    localActions: boolean;
    nexusWebView: boolean;
  };
};

export type ChatAction = {
  type: string;
  url?: string;
  path?: string;
  label?: string;
  widgetId?: string;
  data?: any;
  mode?: "orbital" | "human";
};

export type ChatResponse = {
  reply: string;
  conversationId?: string;
  actions?: ChatAction[];
};

const STORAGE_KEY = "athenas-desktop-session";
const DEVICE_KEY = "athenas-desktop-device-id";

export function getDesktopChannel(): DesktopChannel {
  const channel = import.meta.env.VITE_DESKTOP_CHANNEL as string | undefined;
  return channel === "MOTHER" ? "MOTHER" : "CHILD";
}

export function getProductName(): string {
  return getDesktopChannel() === "MOTHER" ? "Athenas Nexus" : "Athenas Desktop";
}

function getNexusUrl(): string {
  return (import.meta.env.VITE_NEXUS_URL as string | undefined)?.replace(/\/$/, "") ?? "http://localhost:3000";
}

function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

async function apiFetch<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = `${getNexusUrl()}${path}`;
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers });
  } catch {
    throw new Error(
      `Não foi possível conectar ao Nexus (${getNexusUrl()}). Inicie o servidor: cd nexus-ai && npm run dev`
    );
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    if (res.status === 409 && err.code === "CHILD_AI_SELECTION_REQUIRED") {
      const selectionError = new Error(err.error ?? "Selecione uma IA Filha") as Error & {
        selectionRequired: ChildAISelectionRequired;
      };
      selectionError.selectionRequired = err as ChildAISelectionRequired;
      throw selectionError;
    }
    throw new Error(err.error ?? "Erro na requisição");
  }
  return res.json() as Promise<T>;
}

export function loadSession(): AuthSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as AuthSession;
    if (session.channel !== getDesktopChannel()) return null;
    return session;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export async function login(email: string, password: string, childAIId?: string): Promise<AuthSession> {
  const channel = getDesktopChannel();
  const session = await apiFetch<AuthSession>("/api/desktop/auth/device", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
      deviceId: getDeviceId(),
      deviceName: `${getProductName()} (${navigator.platform})`,
      channel,
      ...(childAIId ? { childAIId } : {}),
    }),
  });
  saveSession({ ...session, channel });
  return session;
}

export async function refreshSession(session: AuthSession): Promise<AuthSession> {
  const refreshed = await apiFetch<AuthSession>("/api/desktop/auth/device", {
    method: "POST",
    body: JSON.stringify({
      action: "refresh",
      refreshToken: session.refreshToken,
      deviceId: getDeviceId(),
      channel: session.channel,
    }),
  });
  saveSession({ ...refreshed, channel: session.channel });
  return refreshed;
}

export async function logout(session: AuthSession): Promise<void> {
  try {
    await apiFetch(
      "/api/desktop/auth/device",
      {
        method: "DELETE",
        body: JSON.stringify({ deviceId: getDeviceId(), channel: session.channel }),
      },
      session.accessToken
    );
  } finally {
    clearSession();
  }
}

export async function fetchConfig(token: string): Promise<DesktopConfig> {
  return apiFetch<DesktopConfig>("/api/desktop/config", {}, token);
}

export async function sendChat(
  token: string,
  message: string,
  conversationId?: string,
  childAIId?: string | null
): Promise<ChatResponse> {
  return apiFetch<ChatResponse>(
    "/api/desktop/chat",
    {
      method: "POST",
      body: JSON.stringify({
        message,
        conversationId,
        childAIId,
        mode: "production",
      }),
    },
    token
  );
}

export async function openExternalUrl(url: string): Promise<void> {
  if ("__TAURI__" in window) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

export function getNexusBaseUrl(): string {
  return getNexusUrl();
}
