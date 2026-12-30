import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fullName } from "@/lib/utils";
import { DashboardOverview, type RecentStudent } from "@/components/pages/dashboard-overview";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requirePageUser();
  const [settings, recentStudents] = await Promise.all([
    prisma.settings.findUnique({ where: { id: 1 } }),
    prisma.student.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { classRef: true },
    }),
  ]);

  const students: RecentStudent[] = recentStudents.map((s) => ({
    id: s.id,
    admissionNo: s.admissionNo,
    name: fullName(s),
    className: s.classRef ? `${s.classRef.name}${s.classRef.section ? ` – ${s.classRef.section}` : ""}` : "Unassigned",
    gender: s.gender === "MALE" ? "Male" : s.gender === "FEMALE" ? "Female" : s.gender,
    status: s.status,
  }));

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <DashboardOverview
      recentStudents={students}
      currentDate={currentDate}
      schoolName={settings?.schoolName ?? "Ilays Academy"}
    />
  );
}
