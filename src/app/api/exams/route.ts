import { z } from "zod";
import { academicContext, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2, "Exam name is required"),
  term: z.string().optional(),
  academicYear: z.string().trim().optional(),
  date: z.string().default(""),
  maxMarks: z.coerce.number().int().min(1).max(1000).default(100),
  classId: z.string().nullable().optional(),
});

export const GET = withAuth(async () =>
  ok(await prisma.exam.findMany({ include: { classRef: true, _count: { select: { results: true } } }, orderBy: { date: "desc" } }))
);

export const POST = withAuth(["ADMIN", "TEACHER"], async (user, request) => {
  const data = schema.parse(await request.json());
  const ctx = await academicContext();
  const exam = await prisma.exam.create({
    data: {
      ...data,
      term: data.term || ctx.currentTerm,
      academicYear: data.academicYear || ctx.academicYear,
    },
  });
  await logActivity(user, "CREATE", "Exam", `Created ${exam.name}`);
  return ok(exam, 201);
});
