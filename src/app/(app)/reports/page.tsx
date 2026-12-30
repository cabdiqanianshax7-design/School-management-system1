import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ReportsClient } from "@/components/pages/reports-client";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  await requirePageUser();
  const [classes, exams, settings] = await Promise.all([
    prisma.classRoom.findMany({
      select: { id: true, name: true, section: true },
      orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
    }),
    prisma.exam.findMany({ select: { id: true, name: true, term: true, academicYear: true }, orderBy: { date: "desc" } }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);

  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading reports...</div>}>
      <ReportsClient
        classes={classes.map((c) => ({ id: c.id, label: c.section ? `${c.name} – ${c.section}` : c.name }))}
        exams={exams.map((e) => ({ id: e.id, label: `${e.name} (${e.term} ${e.academicYear})` }))}
        currency={settings?.currency ?? "$"}
      />
    </Suspense>
  );
}
