import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/admin-access";

export async function GET(req: Request) {
  try {
    await requireSuperAdmin();
  } catch {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim() ?? "";
  const plan = searchParams.get("plan");

  const organizations = await db.organization.findMany({
    where: {
      ...(plan && plan !== "ALL" ? { plan: plan as any } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      _count: {
        select: {
          members: true,
          childAIs: true,
        },
      },
      members: {
        where: { role: "OWNER" },
        take: 1,
        include: { user: { select: { name: true, email: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const data = organizations.map((org) => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    plan: org.plan,
    members: org._count.members,
    childAIs: org._count.childAIs,
    status: !org.isActive ? "inactive" : org.trialEndsAt && org.trialEndsAt > new Date() ? "trial" : "active",
    createdAt: org.createdAt.toISOString(),
    owner: org.members[0]?.user?.name || org.members[0]?.user?.email || "—",
  }));

  return NextResponse.json({ organizations: data });
}
