import { z } from "zod";
import { logActivity, fail, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(1).optional(),
  section: z.string().trim().optional(),
  gradeLevel: z.coerce.number().int().min(1).max(20).optional(),
  capacity: z.coerce.number().int().min(1).max(200).optional(),
  classTeacherId: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const data = schema.parse(await request.json());
  const cls = await prisma.classRoom.update({ where: { id }, data }).catch(() => null);
  if (!cls) return fail("Class not found", 404);
  await logActivity(user, "UPDATE", "Class", `Updated ${cls.name} ${cls.section}`.trim());
  return ok(cls);
});

export const DELETE = withAuth(["ADMIN"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.classRoom.findUnique({ where: { id } });
  if (!existing) return fail("Class not found", 404);
  await prisma.classRoom.delete({ where: { id } });
  await logActivity(user, "DELETE", "Class", `Removed ${existing.name} ${existing.section}`.trim());
  return ok({ success: true });
});
