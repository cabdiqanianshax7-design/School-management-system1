import { z } from "zod";
import { logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  classId: z.string().min(1, "Select a class"),
  records: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
      remarks: z.string().optional().default(""),
    })
  ),
});

export const GET = withAuth(async (_user, request) => {
  const url = new URL(request.url);
  const classId = url.searchParams.get("classId");
  const date = url.searchParams.get("date");
  const records = await prisma.attendanceRecord.findMany({
    where: { ...(classId ? { classId } : {}), ...(date ? { date } : {}) },
    include: { student: { select: { firstName: true, lastName: true, admissionNo: true } }, classRef: true },
    orderBy: { date: "desc" },
  });
  return ok(records);
});

export const POST = withAuth(["ADMIN", "TEACHER"], async (user, request) => {
  const data = schema.parse(await request.json());
  await prisma.$transaction(
    data.records.map((r) =>
      prisma.attendanceRecord.upsert({
        where: { studentId_date: { studentId: r.studentId, date: data.date } },
        create: {
          studentId: r.studentId,
          classId: data.classId,
          date: data.date,
          status: r.status,
          remarks: r.remarks ?? "",
          markedById: user.id,
        },
        update: {
          status: r.status,
          remarks: r.remarks ?? "",
          markedById: user.id,
        },
      })
    )
  );
  await logActivity(
    user,
    "UPDATE",
    "Attendance",
    `Marked attendance for ${data.records.length} students on ${data.date}`
  );
  return ok({ success: true, count: data.records.length });
});
