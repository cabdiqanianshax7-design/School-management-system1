import { z } from "zod";
import { logActivity, fail, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  term: z.string().optional(),
  academicYear: z.string().optional(),
  date: z.string().optional(),
  maxMarks: z.coerce.number().int().min(1).max(1000).optional(),
  classId: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN", "TEACHER"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const data = schema.parse(await request.json());
  const exam = await prisma.exam.update({ where: { id }, data }).catch(() => null);
  if (!exam) return fail("Exam not found", 404);
  await logActivity(user, "UPDATE", "Exam", `Updated ${exam.name}`);
  return ok(exam);
});

export const DELETE = withAuth(["ADMIN", "TEACHER"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.exam.findUnique({ where: { id } });
  if (!existing) return fail("Exam not found", 404);
  await prisma.exam.delete({ where: { id } });
  await logActivity(user, "DELETE", "Exam", `Removed ${existing.name}`);
  return ok({ success: true });
});
