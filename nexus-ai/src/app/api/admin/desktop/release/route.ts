import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { channelLabel, channelProductName } from "@/lib/desktop/channel";
import {
  getActiveDesktopRelease,
  getDesktopReleaseFileSize,
  isDesktopReleaseFileAvailable,
} from "@/lib/desktop/releases";

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isSuperAdmin) {
      return NextResponse.json({ error: "Acesso restrito ao super administrador." }, { status: 403 });
    }

    const release = await getActiveDesktopRelease("MOTHER");
    if (!release) {
      return NextResponse.json({ error: "Nenhum instalador disponível." }, { status: 404 });
    }

    const fileAvailable = isDesktopReleaseFileAvailable(release.fileName);
    const fileSize = release.fileSize ?? getDesktopReleaseFileSize(release.fileName);

    return NextResponse.json({
      channel: "MOTHER",
      productName: channelProductName("MOTHER"),
      channelLabel: channelLabel("MOTHER"),
      version: release.version,
      fileName: release.fileName,
      downloadUrl: release.fileUrl,
      fileSize,
      fileAvailable,
      checksum: release.checksum,
      releaseNotes: release.releaseNotes,
      requirements: {
        os: "Windows 10/11 (64-bit)",
        dependencies: ["WebView2 Runtime (incluído no instalador)", "Microsoft VC++ Redistributable"],
      },
    });
  } catch (error) {
    console.error("[ADMIN_DESKTOP_RELEASE]", error);
    return NextResponse.json({ error: "Erro ao carregar instalador." }, { status: 500 });
  }
}
