import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FeesClient } from "@/components/pages/fees-client";

export const dynamic = "force-dynamic";

export default async function FeesPage() {
  const user = await requirePageUser();
  const [invoices, feePlans, payments, students, classes, settings] = await Promise.all([
    prisma.invoice.findMany({
      include: {
        student: { select: { id: true, firstName: true, lastName: true, admissionNo: true, classId: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.feePlan.findMany({ include: { _count: { select: { invoices: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.payment.findMany({
      include: {
        student: { select: { firstName: true, lastName: true, admissionNo: true } },
        invoice: { select: { invoiceNo: true } },
        receivedBy: { select: { name: true } },
      },
      orderBy: { paidAt: "desc" },
    }),
    prisma.student.findMany({
      select: { id: true, firstName: true, lastName: true, admissionNo: true, classId: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.classRoom.findMany({ orderBy: [{ gradeLevel: "asc" }, { section: "asc" }] }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);
  return (
    <FeesClient
      invoices={invoices}
      feePlans={feePlans}
      payments={payments}
      students={students}
      classes={classes}
      currency={settings?.currency ?? "$"}
      defaultTerm={settings?.currentTerm ?? "Term 1"}
      defaultAcademicYear={settings?.academicYear ?? "2026-2027"}
      canEdit={user.role === "ADMIN" || user.role === "ACCOUNTANT"}
      canDelete={user.role === "ADMIN"}
    />
  );
}
