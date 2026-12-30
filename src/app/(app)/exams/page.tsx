import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExamsClient } from "@/components/pages/exams-client";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const user = await requirePageUser();
  const [exams, subjects, students, results, classes, settings] = await Promise.all([
    prisma.exam.findMany({
      include: { classRef: true, _count: { select: { results: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.subject.findMany({ orderBy: { code: "asc" } }),
    prisma.student.findMany({
      select: { id: true, firstName: true, lastName: true, admissionNo: true, classId: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.result.findMany(),
    prisma.classRoom.findMany({ orderBy: [{ gradeLevel: "asc" }, { section: "asc" }] }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);
  return (
    <ExamsClient
      exams={exams}
      subjects={subjects}
      students={students}
      results={results}
      classes={classes}
      schoolName={settings?.schoolName ?? "Northbridge Academy"}
      defaultTerm={settings?.currentTerm ?? "Term 1"}
      defaultAcademicYear={settings?.academicYear ?? "2026-2027"}
      canEdit={user.role === "ADMIN" || user.role === "TEACHER"}
    />
  );
}
