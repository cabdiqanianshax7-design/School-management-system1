import { z } from "zod";
import { fail, logActivity, ok, withAuth } from "@/lib/api";
import { linkedStudentId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gradeForMarks } from "@/lib/utils";

export const GET = withAuth(["STUDENT", "ADMIN", "TEACHER"], async (user, request) => {
  const url = new URL(request.url);
  const studentId = user.role === "STUDENT" ? await linkedStudentId(user.id) : url.searchParams.get("studentId") || undefined;
  if (user.role === "STUDENT" && !studentId) {
    return fail("No student record is linked to this account", 403);
  }
  const examId = url.searchParams.get("examId") || undefined;
  const results = await prisma.result.findMany({
    where: {
      ...(studentId ? { studentId } : {}),
      ...(examId ? { examId } : {}),
    },
    include: {
      exam: { select: { id: true, name: true, term: true, academicYear: true, date: true, maxMarks: true } },
      subject: { select: { id: true, name: true, code: true } },
    },
    orderBy: [{ exam: { date: "desc" } }, { subject: { name: "asc" } }],
  });
  return ok(results);
});

const schema = z.object({
  examId: z.string().min(1, "Select an exam"),
  subjectId: z.string().min(1, "Select a subject"),
  entries: z.array(
    z.object({
      studentId: z.string().min(1),
      marks: z.coerce.number().min(0),
      remarks: z.string().optional().default(""),
    })
  ),
});

export const POST = withAuth(["ADMIN", "TEACHER"], async (user, request) => {
  const data = schema.parse(await request.json());
  const exam = await prisma.exam.findUniqueOrThrow({ where: { id: data.examId } });
  if (data.entries.some((e) => e.marks > exam.maxMarks)) {
    return fail(`Marks cannot exceed ${exam.maxMarks}`, 400);
  }
  await prisma.$transaction(
    data.entries.map((e) =>
        prisma.result.upsert({
          where: {
            examId_studentId_subjectId: {
              examId: data.examId,
              studentId: e.studentId,
              subjectId: data.subjectId,
            },
          },
          create: {
            examId: data.examId,
            studentId: e.studentId,
            subjectId: data.subjectId,
            marks: e.marks,
            grade: gradeForMarks(e.marks, exam.maxMarks),
            remarks: e.remarks ?? "",
          },
          update: {
            marks: e.marks,
            grade: gradeForMarks(e.marks, exam.maxMarks),
            remarks: e.remarks ?? "",
          },
        })
      )
  );
  await logActivity(user, "UPDATE", "Results", `Saved ${data.entries.length} marks for ${exam.name}`);
  return ok({ success: true, count: data.entries.length });
});
