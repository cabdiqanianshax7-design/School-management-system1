import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck2, ClipboardList, Wallet, Mail, Phone, MapPin, UserRound, Printer } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui";
import { classNameOf, formatDate, formatMoney, fullName, gradeColor } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageUser();
  const { id } = await params;
  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      classRef: true,
      attendance: { orderBy: { date: "desc" }, take: 10 },
      results: {
        include: { exam: true, subject: true },
        orderBy: { exam: { date: "desc" } },
      },
      invoices: {
        include: { payments: true },
        orderBy: { createdAt: "desc" },
      },
      enrollments: { include: { classRef: true }, orderBy: { enrolledAt: "desc" } },
    },
  });
  if (!student) notFound();

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const currency = settings?.currency ?? "$";
  const name = fullName(student);

  const counts = {
    PRESENT: student.attendance.filter((a) => a.status === "PRESENT").length,
    ABSENT: student.attendance.filter((a) => a.status === "ABSENT").length,
    LATE: student.attendance.filter((a) => a.status === "LATE").length,
    EXCUSED: student.attendance.filter((a) => a.status === "EXCUSED").length,
  };
  const totalAtt = await prisma.attendanceRecord.count({ where: { studentId: id } });
  const presentAll = await prisma.attendanceRecord.count({
    where: { studentId: id, status: { in: ["PRESENT", "LATE"] } },
  });
  const attendanceRate = totalAtt ? Math.round((presentAll / totalAtt) * 100) : 0;

  const totalBilled = student.invoices.reduce((s, i) => s + i.amount, 0);
  const totalPaid = student.invoices.reduce((s, i) => s + i.paidAmount, 0);

  return (
    <div className="space-y-6">
      <Link href="/students" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Back to Students
      </Link>

      {/* Profile header */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-brand-700 to-brand-500" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="rounded-2xl border-4 border-white bg-white shadow-sm">
                <Avatar name={name} size="lg" className="h-16 w-16 text-lg" />
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900">{name}</h1>
                  <Badge status={student.status} />
                </div>
                <p className="mt-0.5 text-sm text-slate-500">
                  {student.admissionNo} · {student.classRef ? classNameOf(student.classRef.name, student.classRef.section) : "Unassigned"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/attendance" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <CalendarCheck2 className="h-4 w-4" /> Attendance
              </Link>
              <Link href="/exams" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <ClipboardList className="h-4 w-4" /> Results
              </Link>
              <Link href="/fees" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Wallet className="h-4 w-4" /> Fees
              </Link>
              <Link href={`/students/${student.id}/report-card`} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-medium text-white hover:bg-brand-700">
                <Printer className="h-4 w-4" /> Report Card
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Info + summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserRound className="h-4 w-4 text-brand-600" /> Personal Information
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              ["Admission No.", student.admissionNo],
              ["Gender", student.gender],
              ["Date of Birth", formatDate(student.dateOfBirth)],
              ["Admission Date", formatDate(student.admissionDate)],
              ["Current Class", student.classRef ? classNameOf(student.classRef.name, student.classRef.section) : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2.5 last:border-0">
                <dt className="text-slate-500">{k}</dt>
                <dd className="text-right font-medium text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Phone className="h-4 w-4 text-brand-600" /> Guardian & Contact
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              ["Guardian", student.guardianName],
              ["Guardian Phone", student.guardianPhone],
              ["Student Phone", student.phone || "—"],
              ["Email", student.email || "—"],
              ["Address", student.address || "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2.5 last:border-0">
                <dt className="text-slate-500">{k}</dt>
                <dd className="max-w-[60%] break-words text-right font-medium text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CalendarCheck2 className="h-4 w-4 text-brand-600" /> Overview
          </h2>
          <div className="mt-4 rounded-xl bg-brand-50 p-4">
            <p className="text-xs font-medium text-brand-700">Attendance Rate</p>
            <p className="mt-1 text-3xl font-bold text-brand-900">{attendanceRate}%</p>
            <p className="mt-1 text-xs text-brand-700">{presentAll} of {totalAtt} school days</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] text-slate-500">Billed</p>
              <p className="text-base font-semibold text-slate-900">{formatMoney(totalBilled, currency)}</p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] text-slate-500">Paid</p>
              <p className="text-base font-semibold text-emerald-700">{formatMoney(totalPaid, currency)}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <Badge status="PRESENT" label={`${counts.PRESENT} Present`} />
            <Badge status="ABSENT" label={`${counts.ABSENT} Absent`} />
            <Badge status="LATE" label={`${counts.LATE} Late`} />
            <Badge status="EXCUSED" label={`${counts.EXCUSED} Excused`} />
          </div>
        </Card>
      </div>

      {/* Enrollment history */}
      {student.enrollments.length > 0 && (
        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Enrollment History</h2>
            <p className="text-xs text-slate-500">Class assignments by academic year and term</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-th">Academic Year</th>
                  <th className="table-th">Term</th>
                  <th className="table-th">Class</th>
                  <th className="table-th">Enrolled On</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {student.enrollments.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/60">
                    <td className="table-td font-medium text-slate-900">{e.academicYear}</td>
                    <td className="table-td">{e.term}</td>
                    <td className="table-td">{classNameOf(e.classRef.name, e.classRef.section)}</td>
                    <td className="table-td text-slate-600">{formatDate(e.enrolledAt)}</td>
                    <td className="table-td"><Badge status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Results */}
      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Academic Results</h2>
          <p className="text-xs text-slate-500">Marks and grades across examinations</p>
        </div>
        {student.results.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No results recorded" description="Marks will appear here once entered." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-th">Exam</th>
                  <th className="table-th">Subject</th>
                  <th className="table-th">Marks</th>
                  <th className="table-th">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {student.results.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="table-td font-medium text-slate-900">{r.exam.name}</td>
                    <td className="table-td">{r.subject.name}</td>
                    <td className="table-td">{r.marks} / {r.exam.maxMarks}</td>
                    <td className="table-td">
                      <span className={`badge border ${gradeColor(r.grade)}`}>{r.grade}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Attendance & Fees side by side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Attendance</h2>
          </div>
          {student.attendance.length === 0 ? (
            <EmptyState icon={CalendarCheck2} title="No attendance records" />
          ) : (
            <div className="divide-y divide-slate-100">
              {student.attendance.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <span className="text-slate-700">{formatDate(a.date)}</span>
                  <Badge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Invoices & Payments</h2>
          </div>
          {student.invoices.length === 0 ? (
            <EmptyState icon={Wallet} title="No invoices" />
          ) : (
            <div className="divide-y divide-slate-100">
              {student.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{inv.title}</p>
                    <p className="text-xs text-slate-500">{inv.invoiceNo} · Due {formatDate(inv.dueDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatMoney(inv.amount, currency)}</p>
                    <Badge status={inv.status} className="mt-1" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
