import { z } from "zod";
import { fail, logActivity, ok, recalcInvoice, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  invoiceId: z.string().min(1, "Select an invoice"),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  method: z.string().default("Cash"),
  reference: z.string().trim().default(""),
});

export const GET = withAuth(async () =>
  ok(
    await prisma.payment.findMany({
      include: { student: true, invoice: { select: { invoiceNo: true } }, receivedBy: { select: { name: true } } },
      orderBy: { paidAt: "desc" },
    })
  )
);

export const POST = withAuth(["ADMIN", "ACCOUNTANT"], async (user, request) => {
  const data = schema.parse(await request.json());
  const invoice = await prisma.invoice.findUnique({ where: { id: data.invoiceId } });
  if (!invoice) return fail("Invoice not found", 404);
  const remaining = invoice.amount - invoice.paidAmount;
  if (data.amount > remaining + 0.001) {
    return fail(`Payment exceeds the outstanding balance (${remaining.toFixed(2)})`, 400);
  }
  const payment = await prisma.payment.create({
    data: {
      ...data,
      studentId: invoice.studentId,
      receivedById: user.id,
    },
  });
  await recalcInvoice(invoice.id);
  await logActivity(user, "PAYMENT", "Payment", `Recorded ${data.amount} for ${invoice.invoiceNo}`);
  return ok(payment, 201);
});

export const DELETE = withAuth(["ADMIN", "ACCOUNTANT"], async (user, request) => {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return fail("Payment id is required", 400);
  const existing = await prisma.payment.findUnique({ where: { id } });
  if (!existing) return fail("Payment not found", 404);
  await prisma.payment.delete({ where: { id } });
  await recalcInvoice(existing.invoiceId);
  await logActivity(user, "DELETE", "Payment", `Reversed payment of ${existing.amount}`);
  return ok({ success: true });
});
