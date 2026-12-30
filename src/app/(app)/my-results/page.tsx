import { redirect } from "next/navigation";
import { Award, BookOpen, CalendarDays, ClipboardList, GraduationCap } from "lucide-react";
import { linkedStudentId, requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, fullName, gradeColor, gradeForMarks } from "@/lib/utils";
import { Card } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

export default async function MyResultsPage() {
  const user = await requirePageUser(["STUDENT"]);
  const studentId = await linkedStudentId(user.id);
  if (!studentId) redirect("/login");

  const [student, results, settings] = await Promise.all([
    prisma.student.findUniqueOrThrow({
      where: { id: studentId },
      include: { classRef: true },
    }),
    prisma.result.findMany({
      where: { studentId },
      include: { exam: true, subject: true },
      orderBy: [{ exam: { date: "desc" } }, { subject: { name: "asc" } }],
    }),
    prisma.settings.findUnique({ where: { id: 1 } }),
  ]);

  // Group strictly this student's results by examination.
  const byExam = new Map<
    string,
    { id: string; name: string; term: string; academicYear: string; date: string; maxMarks: number; rows: typeof results }
  >();
  for (const r of results) {
    const exam = r.exam;
    const entry = byExam.get(exam.id) ?? {
      id: exam.id,
      name: exam.name,
      term: exam.term,
      academicYear: exam.academicYear,
      date: exam.date,
      maxMarks: exam.maxMarks,
      rows: [],
    };
    entry.rows.push(r);
    byExam.set(exam.id, entry);
  }
  const exams = [...byExam.values()];

  const examSummaries = exams.map((e) => {
    const total = e.rows.reduce((sum, r) => sum + r.marks, 0);
    const maxTotal = e.rows.length * e.maxMarks;
    const percentage = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
    return { ...e, total, maxTotal, percentage, grade: gradeForMarks(percentage) };
  });
  const best = examSummaries.length
    ? examSummaries.reduce((a, b) => (b.percentage > a.percentage ? b : a))
    : null;

  return (
    <div className="space-y-6 print-sheet">
      {/* Welcome */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            My Results
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your examination performance at {settings?.schoolName ?? "Ilays Academy"}.
          </p>
        </div>
        <div className="print:hidden">
          <PrintButton label="Print Results" />
        </div>
      </div>

      {/* Student identity */}
      <Card className="border-emerald-100 bg-gradient-to-r from-[#063a2a] via-[#074633] to-[#15803d] p-6 text-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-2xl font-bold">
              <GraduationCap className="h-8 w-8" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                {student.admissionNo}
              </p>
              <h2 className="text-2xl font-bold tracking-tight">{fullName(student)}</h2>
              <p className="mt-0.5 text-sm text-emerald-100">
                {student.classRef
                  ? `${student.classRef.name}${student.classRef.section ? ` – ${student.classRef.section}` : ""}`
                  : "Unassigned"}{" "}
                · {settings?.academicYear ?? "2026-2027"}
              </p>
            </div>
          </div>
          {best && (
            <div className="rounded-2xl bg-white/15 px-5 py-3 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">Best Result</p>
              <p className="mt-1 text-2xl font-bold">{best.percentage}% <span className="text-base">({best.grade})</span></p>
              <p className="text-xs text-emerald-100">{best.name}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Summary tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-emerald-100 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500">Examinations</p>
              <p className="text-2xl font-bold text-slate-900">{exams.length}</p>
            </div>
          </div>
        </Card>
        <Card className="border-emerald-100 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500">Subjects Assessed</p>
              <p className="text-2xl font-bold text-slate-900">{results.length}</p>
            </div>
          </div>
        </Card>
        <Card className="border-emerald-100 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500">Overall Average</p>
              <p className="text-2xl font-bold text-slate-900">
                {examSummaries.length
                  ? `${Math.round(examSummaries.reduce((s, e) => s + e.percentage, 0) / examSummaries.length)}%`
                  : "—"}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Exam-wise result tables */}
      {examSummaries.length ? (
        examSummaries.map((exam) => (
          <Card key={exam.id} className="overflow-hidden border-emerald-100">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">{exam.name}</h2>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                    {exam.term} · {exam.academicYear}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" /> {formatDate(exam.date)}
                </p>
              </div>
              <div className="flex items-center gap-4 text-right">
                <div>
                  <p className="text-[11px] text-slate-500">Total Marks</p>
                  <p className="text-lg font-bold text-slate-900">
                    {exam.total} <span className="text-xs font-normal text-slate-400">/ {exam.maxTotal}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Percentage</p>
                  <p className="text-lg font-bold text-brand-700">{exam.percentage}%</p>
                </div>
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border text-lg font-bold ${gradeColor(exam.grade)}`}>
                  {exam.grade}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-emerald-100 bg-slate-50/70">
                  <tr>
                    <th className="table-th">#</th>
                    <th className="table-th">Subject</th>
                    <th className="table-th text-right">Marks</th>
                    <th className="table-th text-right">Max Marks</th>
                    <th className="table-th text-center">Grade</th>
                    <th className="table-th">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {exam.rows.map((r, i) => (
                    <tr key={r.id} className="hover:bg-brand-50/30">
                      <td className="table-td text-slate-400">{i + 1}</td>
                      <td className="table-td font-semibold text-slate-900">{r.subject.name}</td>
                      <td className="table-td text-right font-bold text-slate-900">{r.marks}</td>
                      <td className="table-td text-right text-slate-500">{exam.maxMarks}</td>
                      <td className="table-td text-center">
                        <span className={`inline-flex min-w-8 items-center justify-center rounded-lg border px-2 py-0.5 text-xs font-bold ${gradeColor(r.grade || gradeForMarks(r.marks, exam.maxMarks))}`}>
                          {r.grade || gradeForMarks(r.marks, exam.maxMarks)}
                        </span>
                      </td>
                      <td className="table-td text-slate-500">{r.remarks || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))
      ) : (
        <Card className="border-emerald-100 p-12 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-emerald-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No results published yet</h2>
          <p className="mt-1 text-sm text-slate-500">Your exam results will appear here once they are recorded.</p>
        </Card>
      )}
    </div>
  );
}
