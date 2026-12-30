import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayISO } from "@/lib/api";
import { AttendanceClient } from "@/components/pages/attendance-client";

export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const user = await requirePageUser();
  const [classes, records] = await Promise.all([
    prisma.classRoom.findMany({
      include: {
        students: {
          where: { status: "ACTIVE" },
          select: { id: true, firstName: true, lastName: true, admissionNo: true },
          orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        },
      },
      orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
    }),
    prisma.attendanceRecord.findMany({
      take: 600,
      orderBy: [{ date: "desc" }, { student: { lastName: "asc" } }],
      include: {
        student: { select: { firstName: true, lastName: true, admissionNo: true } },
        classRef: { select: { name: true, section: true } },
      },
    }),
  ]);
  return (
    <AttendanceClient
      classes={classes}
      records={records}
      today={todayISO()}
      canEdit={user.role === "ADMIN" || user.role === "TEACHER"}
    />
  );
}
