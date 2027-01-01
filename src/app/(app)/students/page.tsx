import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StudentsClient } from "@/components/pages/students-client";

export const dynamic = "force-dynamic";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; edit?: string; delete?: string }>;
}) {
  const user = await requirePageUser();
  const params = await searchParams;
  const [students, classes] = await Promise.all([
    prisma.student.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
    prisma.classRoom.findMany({ orderBy: [{ gradeLevel: "asc" }, { section: "asc" }] }),
  ]);
  return (
    <StudentsClient
      students={students}
      classes={classes}
      canEdit={user.role === "ADMIN"}
      openNew={params.new === "1"}
      initialEditId={params.edit}
      initialDeleteId={params.delete}
    />
  );
}
