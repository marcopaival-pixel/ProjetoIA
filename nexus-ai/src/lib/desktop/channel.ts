export type DesktopChannelValue = "CHILD" | "MOTHER";

export function parseDesktopChannel(value: unknown): DesktopChannelValue {
  return value === "MOTHER" ? "MOTHER" : "CHILD";
}

export function channelLabel(channel: DesktopChannelValue): string {
  return channel === "MOTHER" ? "Athenas Nexus (IA Mãe)" : "Athenas Desktop (IA Filha)";
}

export function channelProductName(channel: DesktopChannelValue): string {
  return channel === "MOTHER" ? "Athenas Nexus" : "Athenas Desktop";
}
