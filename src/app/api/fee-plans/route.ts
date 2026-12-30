import { z } from "zod";
import { academicContext, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2, "Plan name is required"),
  classId: z.string().nullable().optional(),
  amount: z.coerce.number().min(0, "Amount must be positive"),
  term: z.string().optional(),
  academicYear: z.string().trim().optional(),
  dueDate: z.string().default(""),
});

export const GET = withAuth(async () =>
  ok(await prisma.feePlan.findMany({ include: { _count: { select: { invoices: true } } }, orderBy: { createdAt: "desc" } }))
);

export const POST = withAuth(["ADMIN", "ACCOUNTANT"], async (user, request) => {
  const data = schema.parse(await request.json());
  const ctx = await academicContext();
  const plan = await prisma.feePlan.create({
    data: {
      ...data,
      term: data.term || ctx.currentTerm,
      academicYear: data.academicYear || ctx.academicYear,
    },
  });
  await logActivity(user, "CREATE", "Fee Plan", `Created ${plan.name}`);
  return ok(plan, 201);
});
