import { fail, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = withAuth(["ADMIN", "ACCOUNTANT"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.feePlan.findUnique({ where: { id } });
  if (!existing) return fail("Fee plan not found", 404);
  await prisma.feePlan.delete({ where: { id } });
  await logActivity(user, "DELETE", "Fee Plan", `Removed ${existing.name}`);
  return ok({ success: true });
});
