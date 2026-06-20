import { db } from "@/lib/db";

const PLATFORM_SLUG = "athenas-platform";

export async function getDesktopMotherOrganization() {
  const envOrgId = process.env.DESKTOP_MOTHER_ORG_ID;
  if (envOrgId) {
    const org = await db.organization.findUnique({ where: { id: envOrgId } });
    if (org) return org;
  }

  const existing = await db.organization.findUnique({ where: { slug: PLATFORM_SLUG } });
  if (existing) return existing;

  return db.organization.create({
    data: {
      name: "Athenas Platform",
      slug: PLATFORM_SLUG,
      plan: "ENTERPRISE",
    },
  });
}
