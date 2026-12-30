import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingsClient } from "@/components/pages/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requirePageUser(["ADMIN"]);
  const [settings, users, activity] = await Promise.all([
    prisma.settings.findUnique({ where: { id: 1 } }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.activityLog.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true } } },
    }),
  ]);
  return (
    <SettingsClient
      settings={{
        schoolName: settings?.schoolName ?? "Northbridge Academy",
        tagline: settings?.tagline ?? "",
        address: settings?.address ?? "",
        phone: settings?.phone ?? "",
        email: settings?.email ?? "",
        academicYear: settings?.academicYear ?? "2026-2027",
        currentTerm: settings?.currentTerm ?? "Term 1",
        currency: settings?.currency ?? "$",
      }}
      users={users}
      activity={activity}
      currentUserId={user.id}
    />
  );
}
