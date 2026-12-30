import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge, Card } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { classNameOf, formatDate, formatMoney, fullName, gradeColor, gradeForMarks } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ReportCardPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageUser();
  const { id } = await params;
  const [student, settings] = await Promise.all([
    prisma.student.findUnique({
      where: { id },
      include: {
        classRef: true,
        attendance: true,
        results: { include: { exam: true, subject: true }, orderBy: { exam: { date: "desc" } } },
        invoices: true,
      },
    }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);
  if (!student) notFound();

  const currency = settings?.currency ?? "$";
  const name = fullName(student);
  const attendanceRate = student.attendance.length
    ? Math.round(
        (student.attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length /
          student.attendance.length) *
          100
      )
    : 0;
  const billed = student.invoices.reduce((s, i) => s + i.amount, 0);
  const paid = student.invoices.reduce((s, i) => s + i.paidAmount, 0);

  const exams = [...new Map(student.results.map((r) => [r.examId, r.exam])).values()].sort((a, b) =>
    (b.date || "").localeCompare(a.date || "")
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/students/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to Student Profile
        </Link>
        <PrintButton label="Print Report Card" />
      </div>

      <Card className="print-sheet mx-auto max-w-4xl overflow-hidden p-8 print:max-w-none print:border-0 print:p-0 print:shadow-none">
        {/* Letterhead */}
        <div className="border-b-2 border-brand-600 pb-5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{settings?.schoolName ?? "Northbridge Academy"}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{settings?.tagline}</p>
          <p className="mt-2 text-xs text-slate-500">
            {[settings?.address, settings?.phone, settings?.email].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-3 inline-block rounded-full bg-brand-50 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-brand-700">
            Student Report Card · {settings?.academicYear} · {settings?.currentTerm}
          </p>
        </div>

        {/* Student details */}
        <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 rounded-xl bg-slate-50 p-5 text-sm sm:grid-cols-3 print:bg-white print:p-0">
          {[
            ["Student Name", name],
            ["Admission No.", student.admissionNo],
            ["Class", student.classRef ? classNameOf(student.classRef.name, student.classRef.section) : "Unassigned"],
            ["Gender", student.gender],
            ["Date of Birth", formatDate(student.dateOfBirth)],
            ["Guardian", student.guardianName],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
              <p className="mt-0.5 font-semibold text-slate-900">{value}</p>
            </div>
          ))}
        </div>

        {/* Results */}
        <div className="mt-8">
          <h2 className="text-base font-semibold text-slate-900">Academic Performance</h2>
          {exams.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
              No examination results recorded for this student yet.
            </p>
          ) : (
            <div className="mt-4 space-y-6">
              {exams.map((exam) => {
                const rows = student.results.filter((r) => r.examId === exam.id);
                const obtained = rows.reduce((s, r) => s + r.marks, 0);
                const max = rows.length * exam.maxMarks;
                const pct = max > 0 ? Math.round((obtained / max) * 100) : 0;
                const grade = gradeForMarks(pct);
                return (
                  <div key={exam.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 px-4 py-2.5 print:bg-slate-50">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{exam.name}</p>
                        <p className="text-xs text-slate-500">{exam.term} · {exam.academicYear}{exam.date ? ` · ${formatDate(exam.date)}` : ""}</p>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-slate-600">
                          Total: <strong className="text-slate-900">{obtained} / {max}</strong> ({pct}%)
                        </span>
                        <span className={`badge ${gradeColor(grade)}`}>Grade {grade}</span>
                      </div>
                    </div>
                    <table className="mt-2 w-full">
                      <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2">Code</th>
                          <th className="px-3 py-2 text-right">Marks</th>
                          <th className="px-3 py-2 text-right">Max</th>
                          <th className="px-3 py-2 text-center">Grade</th>
                          <th className="px-3 py-2">Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {rows.map((r) => {
                          const g = r.grade || gradeForMarks(r.marks, exam.maxMarks);
                          return (
                            <tr key={r.id}>
                              <td className="px-3 py-2 font-medium text-slate-900">{r.subject.name}</td>
                              <td className="px-3 py-2 font-mono text-xs text-slate-500">{r.subject.code}</td>
                              <td className="px-3 py-2 text-right font-semibold">{r.marks}</td>
                              <td className="px-3 py-2 text-right text-slate-500">{exam.maxMarks}</td>
                              <td className="px-3 py-2 text-center"><span className={`badge ${gradeColor(g)}`}>{g}</span></td>
                              <td className="px-3 py-2 text-slate-500">{r.remarks || "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Attendance & Fees summary */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Attendance Summary</h3>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-brand-600">{attendanceRate}%</span>
              <span className="text-xs text-slate-500">{student.attendance.length} recorded days</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <Badge status="PRESENT" label={`Present: ${student.attendance.filter((a) => a.status === "PRESENT").length}`} />
              <Badge status="LATE" label={`Late: ${student.attendance.filter((a) => a.status === "LATE").length}`} />
              <Badge status="ABSENT" label={`Absent: ${student.attendance.filter((a) => a.status === "ABSENT").length}`} />
              <Badge status="EXCUSED" label={`Excused: ${student.attendance.filter((a) => a.status === "EXCUSED").length}`} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Fee Status</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Total Billed</dt><dd className="font-semibold">{formatMoney(billed, currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Total Paid</dt><dd className="font-semibold text-emerald-700">{formatMoney(paid, currency)}</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-2"><dt className="text-slate-500">Balance</dt><dd className="font-semibold text-rose-600">{formatMoney(Math.max(0, billed - paid), currency)}</dd></div>
            </dl>
          </div>
        </div>

        {/* Signatures */}
        <div className="mt-10 grid grid-cols-2 gap-8 pt-6 text-xs text-slate-500">
          <div>
            <div className="mb-8 border-b border-slate-300" />
            <p className="font-medium text-slate-700">Class Teacher</p>
          </div>
          <div>
            <div className="mb-8 border-b border-slate-300" />
            <p className="font-medium text-slate-700">School Principal</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
