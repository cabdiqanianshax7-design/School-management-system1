import { z } from "zod";
import { academicContext, logActivity, fail, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  admissionNo: z.string().trim().min(2).optional(),
  firstName: z.string().trim().min(1).optional(),
  lastName: z.string().trim().min(1).optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  guardianName: z.string().trim().min(1).optional(),
  guardianPhone: z.string().trim().min(1).optional(),
  address: z.string().trim().optional(),
  admissionDate: z.string().optional(),
  status: z.string().optional(),
  classId: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const data = schema.parse(await request.json());
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) return fail("Student not found", 404);
  const student = await prisma.student.update({ where: { id }, data });
  if (data.classId && data.classId !== existing.classId) {
    const ctx = await academicContext();
    await prisma.enrollment.upsert({
      where: {
        studentId_classId_academicYear_term: {
          studentId: id,
          classId: data.classId,
          academicYear: ctx.academicYear,
          term: ctx.currentTerm,
        },
      },
      create: {
        studentId: id,
        classId: data.classId,
        academicYear: ctx.academicYear,
        term: ctx.currentTerm,
      },
      update: { status: "ACTIVE" },
    });
  }
  await logActivity(user, "UPDATE", "Student", `Updated ${student.firstName} ${student.lastName}`);
  return ok(student);
});

export const DELETE = withAuth(["ADMIN"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) return fail("Student not found", 404);
  await prisma.student.delete({ where: { id } });
  if (existing.userId) {
    await prisma.user.deleteMany({ where: { id: existing.userId, role: "STUDENT" } });
  }
  await logActivity(user, "DELETE", "Student", `Removed ${existing.firstName} ${existing.lastName}`);
  return ok({ success: true });
});
