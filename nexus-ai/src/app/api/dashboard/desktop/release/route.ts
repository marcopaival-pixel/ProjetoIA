import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { channelLabel, channelProductName } from "@/lib/desktop/channel";
import { getDesktopChildAIAccess, isEligibleChildAI } from "@/lib/desktop/child-ai-access";
import { getActiveDesktopRelease, getDesktopReleaseFileSize, isDesktopReleaseFileAvailable } from "@/lib/desktop/releases";
import { getOrgContext, requireOrgWrite, isOrgWriteError } from "@/lib/org";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ctx = await getOrgContext();
    if (!ctx) {
      return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });
    }

    const [release, organization, membership, childAccess] = await Promise.all([
      getActiveDesktopRelease("CHILD"),
      db.organization.findUnique({
        where: { id: ctx.organizationId },
        select: { name: true },
      }),
      db.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: ctx.organizationId,
            userId: session.user.id,
          },
        },
        select: { preferredDesktopChildAIId: true },
      }),
      getDesktopChildAIAccess(ctx.organizationId),
    ]);

    if (!childAccess.canDownload) {
      return NextResponse.json({ error: childAccess.blockReason }, { status: 403 });
    }

    if (!release) {
      return NextResponse.json({ error: "Nenhum instalador disponível." }, { status: 404 });
    }

    const preferredId = membership?.preferredDesktopChildAIId;
    const selectedChildAIId =
      preferredId && isEligibleChildAI(preferredId, childAccess)
        ? preferredId
        : childAccess.eligibleChildAIs[0]?.id ?? null;

    const fileAvailable = isDesktopReleaseFileAvailable(release.fileName);
    const fileSize = release.fileSize ?? getDesktopReleaseFileSize(release.fileName);

    return NextResponse.json({
      channel: "CHILD",
      productName: channelProductName("CHILD"),
      channelLabel: channelLabel("CHILD"),
      version: release.version,
      fileName: release.fileName,
      downloadUrl: release.fileUrl,
      fileSize,
      fileAvailable,
      checksum: release.checksum,
      releaseNotes: release.releaseNotes,
      organizationName: organization?.name,
      plan: childAccess.plan,
      planLimit: childAccess.planLimit,
      subscriptionState: childAccess.subscriptionState,
      eligibleChildAIs: childAccess.eligibleChildAIs,
      canChooseChildAI: childAccess.canChooseChildAI,
      selectedChildAIId,
      requirements: {
        os: "Windows 10/11 (64-bit)",
        dependencies: ["WebView2 Runtime (incluído no instalador)", "Microsoft VC++ Redistributable"],
      },
    });
  } catch (error) {
    console.error("[DASHBOARD_DESKTOP_RELEASE]", error);
    return NextResponse.json({ error: "Erro ao carregar instalador." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ctx = await getOrgContext();
    if (!ctx) {
      return NextResponse.json({ error: "Organização não encontrada." }, { status: 404 });
    }

    try {
      requireOrgWrite(ctx, "settings:write");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { childAIId } = await req.json();
    if (!childAIId || typeof childAIId !== "string") {
      return NextResponse.json({ error: "childAIId é obrigatório." }, { status: 400 });
    }

    const access = await getDesktopChildAIAccess(ctx.organizationId);
    if (!access.canChooseChildAI) {
      return NextResponse.json(
        { error: "Seleção disponível apenas quando há mais de 2 IAs Filhas no plano." },
        { status: 403 }
      );
    }

    if (!isEligibleChildAI(childAIId, access)) {
      return NextResponse.json({ error: "IA Filha não incluída no seu plano." }, { status: 400 });
    }

    await db.organizationMember.update({
      where: {
        organizationId_userId: {
          organizationId: ctx.organizationId,
          userId: session.user.id,
        },
      },
      data: { preferredDesktopChildAIId: childAIId },
    });

    return NextResponse.json({ ok: true, selectedChildAIId: childAIId });
  } catch (error) {
    console.error("[DASHBOARD_DESKTOP_PREFERENCE]", error);
    return NextResponse.json({ error: "Erro ao salvar preferência." }, { status: 500 });
  }
}
