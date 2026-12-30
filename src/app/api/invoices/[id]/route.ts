import { z } from "zod";
import { fail, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  title: z.string().trim().min(2).optional(),
  amount: z.coerce.number().min(0).optional(),
  dueDate: z.string().optional(),
  status: z.string().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["ADMIN", "ACCOUNTANT"], async (user, request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const data = schema.parse(await request.json());
  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) return fail("Invoice not found", 404);
  if (data.amount !== undefined && data.amount < existing.paidAmount) {
    return fail("Amount cannot be less than payments already received", 400);
  }
  const invoice = await prisma.invoice.update({ where: { id }, data });
  await logActivity(user, "UPDATE", "Invoice", `Updated invoice ${invoice.invoiceNo}`);
  return ok(invoice);
});

export const DELETE = withAuth(["ADMIN"], async (user, _request, ctx) => {
  const { id } = await (ctx as Ctx).params;
  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) return fail("Invoice not found", 404);
  await prisma.invoice.delete({ where: { id } });
  await logActivity(user, "DELETE", "Invoice", `Removed invoice ${existing.invoiceNo}`);
  return ok({ success: true });
});
