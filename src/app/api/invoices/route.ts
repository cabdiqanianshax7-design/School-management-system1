import { z } from "zod";
import { generateInvoiceNo, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const singleSchema = z.object({
  studentId: z.string().min(1, "Select a student"),
  feePlanId: z.string().nullable().optional(),
  title: z.string().trim().min(2, "Title is required"),
  amount: z.coerce.number().min(0),
  dueDate: z.string().default(""),
});

const bulkSchema = z.object({
  bulk: z.literal(true),
  classId: z.string().min(1, "Select a class"),
  feePlanId: z.string().min(1, "Select a fee plan"),
});

export const POST = withAuth(["ADMIN", "ACCOUNTANT"], async (user, request) => {
  const body = await request.json();

  if (body.bulk === true) {
    const { classId, feePlanId } = bulkSchema.parse(body);
    const [plan, students] = await Promise.all([
      prisma.feePlan.findUniqueOrThrow({ where: { id: feePlanId } }),
      prisma.student.findMany({ where: { classId, status: "ACTIVE" } }),
    ]);
    let created = 0;
    for (const student of students) {
      const existing = await prisma.invoice.findFirst({
        where: { studentId: student.id, feePlanId: plan.id },
      });
      if (existing) continue;
      await prisma.invoice.create({
        data: {
          invoiceNo: generateInvoiceNo(),
          studentId: student.id,
          feePlanId: plan.id,
          title: plan.name,
          amount: plan.amount,
          dueDate: plan.dueDate,
        },
      });
      created++;
    }
    await logActivity(user, "CREATE", "Invoice", `Generated ${created} invoices for ${plan.name}`);
    return ok({ created }, 201);
  }

  const data = singleSchema.parse(body);
  const invoice = await prisma.invoice.create({
    data: { ...data, invoiceNo: generateInvoiceNo() },
  });
  await logActivity(user, "CREATE", "Invoice", `Created invoice ${invoice.invoiceNo} for ${invoice.amount}`);
  return ok(invoice, 201);
});
