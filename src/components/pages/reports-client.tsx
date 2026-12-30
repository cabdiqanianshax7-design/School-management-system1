"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FileBarChart2, Printer, Users, CalendarCheck2, ClipboardList, Wallet, UserCheck } from "lucide-react";
import { Button, Card, EmptyState, PageHeader, Select, Input, TableWrap, Badge } from "@/components/ui-client";

type Column = { key: string; label: string; align?: "right" | "center"; badge?: boolean };
type ReportPayload = {
  type: string;
  title: string;
  subtitle: string;
  columns: Column[];
  rows: Record<string, string | number>[];
  summary: { label: string; value: string }[];
  generatedAt: string;
  school: {
    name: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    academicYear: string;
    currentTerm: string;
    currency: string;
  };
};

const REPORT_TYPES = [
  { key: "students", label: "Student Directory", icon: Users, description: "Enrollment, guardians, class assignment, and fee balance per student." },
  { key: "attendance", label: "Attendance Summary", icon: CalendarCheck2, description: "Present/absent/late/excused counts and attendance rate by student." },
  { key: "exams", label: "Exam Results", icon: ClipboardList, description: "Subject-wise marks, totals, percentages, and grades for an exam." },
  { key: "fees", label: "Fee Collection", icon: Wallet, description: "Invoices, payments, balances, and collection totals." },
  { key: "teachers", label: "Staff Directory", icon: UserCheck, description: "Teaching staff, specializations, and class/subject assignments." },
];

export function ReportsClient({
  classes,
  exams,
  currency,
}: {
  classes: { id: string; label: string }[];
  exams: { id: string; label: string }[];
  currency: string;
}) {
  const searchParams = useSearchParams();
  const [type, setType] = useState(() => {
    const t = searchParams.get("type");
    return REPORT_TYPES.some((r) => r.key === t) ? (t as string) : "students";
  });
  const [classId, setClassId] = useState("");
  const [status, setStatus] = useState("");
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ type });
        if (classId) params.set("classId", classId);
        if (status) params.set("status", status);
        if (type === "exams" && examId) params.set("examId", examId);
        if ((type === "attendance" || type === "fees") && from) params.set("from", from);
        if ((type === "attendance" || type === "fees") && to) params.set("to", to);
        const res = await fetch(`/api/reports?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load report");
        if (!cancelled) setData(json as ReportPayload);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load report");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [type, classId, status, examId, from, to]);

  const showClass = ["students", "attendance", "exams", "fees"].includes(type);
  const showStatus = ["students", "teachers", "fees"].includes(type);
  const showDates = ["attendance", "fees"].includes(type);
  const showExam = type === "exams";

  const statusOptions =
    type === "students"
      ? ["ACTIVE", "INACTIVE", "GRADUATED"]
      : type === "teachers"
        ? ["ACTIVE", "ON_LEAVE", "INACTIVE"]
        : ["PENDING", "PARTIAL", "PAID", "OVERDUE"];

  function print() {
    window.print();
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Reports"
          subtitle="Generate and print institutional reports from live data"
          actions={
            <Button variant="secondary" onClick={print}>
              <Printer className="h-4 w-4" /> Print / Save PDF
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {REPORT_TYPES.map((r) => {
            const Icon = r.icon;
            const active = type === r.key;
            return (
              <button
                key={r.key}
                onClick={() => setType(r.key)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  active
                    ? "border-brand-300 bg-brand-50 ring-2 ring-brand-200"
                    : "border-slate-200 bg-white hover:border-brand-200 hover:bg-slate-50"
                }`}
              >
                <div className={`inline-flex rounded-lg p-2 ${active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <p className={`mt-3 text-sm font-semibold ${active ? "text-brand-900" : "text-slate-900"}`}>{r.label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{r.description}</p>
              </button>
            );
          })}
        </div>

        <Card className="mt-6 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {showClass && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Class</span>
                <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">All classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </Select>
              </label>
            )}
            {showExam && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Examination</span>
                <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
                  {exams.length === 0 && <option value="">No exams</option>}
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>{e.label}</option>
                  ))}
                </Select>
              </label>
            )}
            {showStatus && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Status</span>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                  ))}
                </Select>
              </label>
            )}
            {showDates && (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">From</span>
                  <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">To</span>
                  <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Report output (printable) */}
      <Card className="print-sheet overflow-hidden print:border-0 print:shadow-none">
        {error ? (
          <div className="p-8 text-center text-sm text-rose-600">{error}</div>
        ) : !data ? (
          <div className="p-8 text-center text-sm text-slate-500">{loading ? "Loading report..." : "Select a report."}</div>
        ) : (
          <div>
            <div className="border-b border-slate-200 px-6 py-5 print:px-0">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 print:text-slate-600">
                    {data.school.name}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{data.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{data.subtitle}</p>
                </div>
                <div className="text-xs text-slate-500 sm:text-right">
                  <p>{data.school.address}</p>
                  <p>{data.school.phone}{data.school.phone && data.school.email ? " · " : ""}{data.school.email}</p>
                  <p className="mt-1 font-medium text-slate-600">Generated: {data.generatedAt}</p>
                </div>
              </div>

              {data.summary.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {data.summary.map((s) => (
                    <div key={s.label} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 print:bg-white">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
                      <p className="mt-0.5 text-lg font-semibold text-slate-900">{s.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {data.rows.length === 0 ? (
              <EmptyState
                icon={FileBarChart2}
                title="No data for this report"
                description="Try adjusting the filters or add records to the selected module."
              />
            ) : (
              <TableWrap>
                <table className="w-full">
                  <thead className="border-b border-slate-100 bg-slate-50/60 print:bg-white">
                    <tr>
                      {data.columns.map((c) => (
                        <th
                          key={c.key}
                          className={`table-th ${c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"}`}
                        >
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/40">
                        {data.columns.map((c) => {
                          const val = row[c.key] ?? "—";
                          return (
                            <td
                              key={c.key}
                              className={`table-td ${c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : ""}`}
                            >
                              {c.badge ? <Badge status={String(val)} /> : String(val)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 text-[11px] text-slate-400 print:px-0">
              <span>{data.school.name} · {data.school.academicYear} {data.school.currentTerm}</span>
              <span>{data.rows.length} record{data.rows.length === 1 ? "" : "s"}</span>
            </div>
          </div>
        )}
      </Card>

      <p className="text-xs text-slate-400 print:hidden">Tip: use your browser&apos;s &quot;Save as PDF&quot; option in the print dialog. All figures are calculated from live database records.</p>
    </div>
  );
}
