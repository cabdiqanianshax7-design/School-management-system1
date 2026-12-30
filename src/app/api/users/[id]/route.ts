import { z } from "zod";
import { hashPassword, linkStudentAccount } from "@/lib/auth";
import { fail, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2).optional(),
  role: z.enum(["ADMIN", "TEACHER", "ACCOUNTANT", "STUDENT"]).optional(),
  active: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const { password, ...data } = schema.parse(await request.json());
  if (id === user.id && data.active === false) return fail("You cannot deactivate your own account", 400);
  const updated = await prisma.user.update({
    where: { id },
    data: { ...data, ...(password ? { passwordHash: hashPassword(password) } : {}) },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  });
  if (data.role) {
    if (data.role === "STUDENT") {
      await linkStudentAccount(updated.id, updated.email, updated.name);
    } else {
      await prisma.student.updateMany({ where: { userId: updated.id }, data: { userId: null } });
    }
  }
  await logActivity(user, "UPDATE", "User", `Updated account for ${updated.name}`);
  return ok(updated);
});

export const DELETE = withAuth(["ADMIN"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  if (id === user.id) return fail("You cannot delete your own account", 400);
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return fail("User not found", 404);
  await prisma.user.delete({ where: { id } });
  await logActivity(user, "DELETE", "User", `Removed account for ${existing.name}`);
  return ok({ success: true });
});
