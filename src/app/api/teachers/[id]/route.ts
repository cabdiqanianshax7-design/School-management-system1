import { z } from "zod";
import { logActivity, fail, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  employeeCode: z.string().trim().min(2).optional(),
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  joiningDate: z.string().optional(),
  status: z.string().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const data = schema.parse(await request.json());
  const teacher = await prisma.teacher.update({ where: { id }, data }).catch(() => null);
  if (!teacher) return fail("Teacher not found", 404);
  await logActivity(user, "UPDATE", "Teacher", `Updated ${teacher.name}`);
  return ok(teacher);
});

export const DELETE = withAuth(["ADMIN"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.teacher.findUnique({ where: { id } });
  if (!existing) return fail("Teacher not found", 404);
  await prisma.teacher.delete({ where: { id } });
  await logActivity(user, "DELETE", "Teacher", `Removed ${existing.name}`);
  return ok({ success: true });
});
