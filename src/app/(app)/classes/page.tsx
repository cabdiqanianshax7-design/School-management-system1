import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClassesClient } from "@/components/pages/classes-client";

export const dynamic = "force-dynamic";

export default async function ClassesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requirePageUser();
  const params = await searchParams;
  const [classes, subjects, teachers] = await Promise.all([
    prisma.classRoom.findMany({
      include: {
        classTeacher: { select: { id: true, name: true } },
        _count: { select: { students: true, subjects: true } },
      },
      orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
    }),
    prisma.subject.findMany({
      include: {
        classRef: { select: { id: true, name: true, section: true } },
        teacher: { select: { id: true, name: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.teacher.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <ClassesClient
      classes={classes}
      subjects={subjects}
      teachers={teachers}
      canEdit={user.role === "ADMIN"}
      openNew={params.new === "1"}
    />
  );
}
