import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AnalyticsService } from "@/lib/consumption/analytics.service";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    let organizationId = searchParams.get("organizationId") || undefined;

    // Se o usuário não for Super Admin, garantir que ele veja apenas dados da sua organização.
    if (!session.user.isSuperAdmin) {
      const membership = await db.organizationMember.findFirst({
        where: { userId: session.user.id }
      });
      if (!membership) {
        return new NextResponse("Forbidden", { status: 403 });
      }
      organizationId = membership.organizationId;
    }

    const type = searchParams.get("type"); // 'overview', 'client', 'chatbot', 'channel', 'model'
    
    // Simplification for dates, normally we parse this properly
    const startDate = searchParams.get("startDate") ? new Date(searchParams.get("startDate") as string) : undefined;
    const endDate = searchParams.get("endDate") ? new Date(searchParams.get("endDate") as string) : undefined;

    let data;

    switch (type) {
      case "overview":
        data = await AnalyticsService.getOverview(organizationId, startDate, endDate);
        break;
      case "client":
        if (!session.user.isSuperAdmin) {
          // Normal user cannot see other clients
          data = await AnalyticsService.getByClient(startDate, endDate);
          data = data.filter((d: any) => d.organization?.id === organizationId);
        } else {
          data = await AnalyticsService.getByClient(startDate, endDate);
        }
        break;
      case "chatbot":
        data = await AnalyticsService.getByChatbot(organizationId, startDate, endDate);
        break;
      case "channel":
        data = await AnalyticsService.getByChannel(organizationId, startDate, endDate);
        break;
      case "model":
        data = await AnalyticsService.getByModel(organizationId, startDate, endDate);
        break;
      default:
        data = await AnalyticsService.getOverview(organizationId, startDate, endDate);
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[CONSUMPTION_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
