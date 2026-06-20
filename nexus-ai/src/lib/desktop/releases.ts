import { accessSync, constants, statSync } from "fs";
import path from "path";
import { db } from "@/lib/db";
import type { DesktopChannel } from "@prisma/client";

function defaultReleaseUrl(channel: DesktopChannel, fileName: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "").replace(/\/$/, "");
  return `${base}/downloads/${fileName}`;
}

export function getDesktopReleaseFilePath(fileName: string): string {
  return path.join(process.cwd(), "public", "downloads", fileName);
}

export function isDesktopReleaseFileAvailable(fileName: string): boolean {
  try {
    accessSync(getDesktopReleaseFilePath(fileName), constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

export function getDesktopReleaseFileSize(fileName: string): number | null {
  try {
    return statSync(getDesktopReleaseFilePath(fileName)).size;
  } catch {
    return null;
  }
}

export async function ensureDefaultDesktopReleases() {
  const defaults = [
    {
      channel: "CHILD" as const,
      version: "0.1.0",
      fileName: "Athenas-Desktop-Setup.exe",
      releaseNotes: "Instalador do Athenas Desktop para clientes (IA Filha).",
    },
    {
      channel: "MOTHER" as const,
      version: "0.1.0",
      fileName: "Athenas-Nexus-Setup.exe",
      releaseNotes: "Instalador do Athenas Nexus para super administradores (IA Mãe).",
    },
  ];

  for (const item of defaults) {
    await db.desktopRelease.upsert({
      where: { channel_version: { channel: item.channel, version: item.version } },
      create: {
        channel: item.channel,
        version: item.version,
        fileName: item.fileName,
        fileUrl: defaultReleaseUrl(item.channel, item.fileName),
        releaseNotes: item.releaseNotes,
        isActive: true,
      },
      update: {},
    });
  }
}

export async function getActiveDesktopRelease(channel: DesktopChannel) {
  await ensureDefaultDesktopReleases();
  return db.desktopRelease.findFirst({
    where: { channel, isActive: true },
    orderBy: { createdAt: "desc" },
  });
}
