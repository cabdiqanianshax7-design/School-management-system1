import { z } from "zod";
import { logActivity, fail, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(1).optional(),
  code: z.string().trim().min(1).optional(),
  classId: z.string().nullable().optional(),
  teacherId: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const data = schema.parse(await request.json());
  const subject = await prisma.subject.update({ where: { id }, data }).catch(() => null);
  if (!subject) return fail("Subject not found", 404);
  await logActivity(user, "UPDATE", "Subject", `Updated ${subject.name}`);
  return ok(subject);
});

export const DELETE = withAuth(["ADMIN"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.subject.findUnique({ where: { id } });
  if (!existing) return fail("Subject not found", 404);
  await prisma.subject.delete({ where: { id } });
  await logActivity(user, "DELETE", "Subject", `Removed ${existing.name}`);
  return ok({ success: true });
});
