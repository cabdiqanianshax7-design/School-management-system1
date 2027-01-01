import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TeachersClient } from "@/components/pages/teachers-client";

export const dynamic = "force-dynamic";

export default async function TeachersPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requirePageUser();
  const params = await searchParams;
  const teachers = await prisma.teacher.findMany({
    include: {
      classes: { select: { id: true, name: true, section: true } },
      subjects: { select: { id: true, name: true } },
    },
    orderBy: { name: "asc" },
  });
  return <TeachersClient teachers={teachers} canEdit={user.role === "ADMIN"} openNew={params.new === "1"} />;
}
