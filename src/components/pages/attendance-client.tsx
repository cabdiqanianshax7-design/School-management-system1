"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck2, CheckCheck, History, Save, Users } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SearchBox,
  Select,
  TableWrap,
  apiRequest,
  useToast,
} from "@/components/ui-client";
import { classNameOf, formatDate, fullName } from "@/lib/utils";

type AttendanceClass = {
  id: string;
  name: string;
  section: string;
  students: { id: string; firstName: string; lastName: string; admissionNo: string }[];
};

type AttendanceRow = {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  status: string;
  remarks: string;
  student: { firstName: string; lastName: string; admissionNo: string };
  classRef: { name: string; section: string };
};

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;
type AttStatus = (typeof STATUSES)[number];

const STATUS_STYLES: Record<AttStatus, string> = {
  PRESENT: "border-emerald-300 bg-emerald-50 text-emerald-700",
  ABSENT: "border-rose-300 bg-rose-50 text-rose-700",
  LATE: "border-amber-300 bg-amber-50 text-amber-700",
  EXCUSED: "border-slate-300 bg-slate-100 text-slate-600",
};

export function AttendanceClient({
  classes,
  records,
  today,
  canEdit,
}: {
  classes: AttendanceClass[];
  records: AttendanceRow[];
  today: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"mark" | "history">("mark");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [date, setDate] = useState(today);
  const [marks, setMarks] = useState<Record<string, AttStatus>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // History filters
  const [historyClass, setHistoryClass] = useState("");
  const [historyStatus, setHistoryStatus] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyDate, setHistoryDate] = useState("");

  const selectedClass = classes.find((c) => c.id === classId);
  const classRecords = useMemo(() => {
    const map: Record<string, { status: AttStatus; remarks: string }> = {};
    for (const r of records) {
      if (r.classId === classId && r.date === date) {
        map[r.studentId] = { status: (STATUSES.includes(r.status as AttStatus) ? r.status : "PRESENT") as AttStatus, remarks: r.remarks };
      }
    }
    return map;
  }, [records, classId, date]);

  function statusFor(studentId: string): AttStatus {
    return marks[studentId] ?? classRecords[studentId]?.status ?? "PRESENT";
  }
  function remarkFor(studentId: string): string {
    return remarks[studentId] ?? classRecords[studentId]?.remarks ?? "";
  }

  const currentMarks = useMemo(() => {
    if (!selectedClass) return { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    for (const s of selectedClass.students) counts[statusFor(s.id)]++;
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClass, marks, classRecords]);

  function markAll(status: AttStatus) {
    if (!selectedClass) return;
    const next: Record<string, AttStatus> = { ...marks };
    for (const s of selectedClass.students) next[s.id] = status;
    setMarks(next);
  }

  async function save() {
    if (!selectedClass || !date) return;
    setSaving(true);
    try {
      await apiRequest("/api/attendance", "POST", {
        date,
        classId,
        records: selectedClass.students.map((s) => ({
          studentId: s.id,
          status: statusFor(s.id),
          remarks: remarkFor(s.id),
        })),
      });
      toast.success(`Attendance saved for ${selectedClass.name} ${selectedClass.section} on ${formatDate(date)}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save attendance");
    } finally {
      setSaving(false);
    }
  }

  const filteredHistory = useMemo(() => {
    const q = historyQuery.toLowerCase().trim();
    return records.filter((r) => {
      if (historyClass && r.classId !== historyClass) return false;
      if (historyStatus && r.status !== historyStatus) return false;
      if (historyDate && r.date !== historyDate) return false;
      if (!q) return true;
      return `${fullName(r.student)} ${r.student.admissionNo} ${classNameOf(r.classRef.name, r.classRef.section)}`
        .toLowerCase()
        .includes(q);
    });
  }, [records, historyClass, historyStatus, historyDate, historyQuery]);

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle="Mark daily class attendance and review historical records"
      />

      <div className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          onClick={() => setTab("mark")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            tab === "mark" ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <CalendarCheck2 className="h-4 w-4" /> Mark Attendance
        </button>
        <button
          onClick={() => setTab("history")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            tab === "history" ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <History className="h-4 w-4" /> History ({records.length})
        </button>
      </div>

      {tab === "mark" ? (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="label-base">Class</label>
                <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)} ({c.students.length} students)</option>
                  ))}
                </Select>
              </div>
              <div className="sm:w-48">
                <label className="label-base">Date</label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              {canEdit && (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => markAll("PRESENT")}><CheckCheck className="h-4 w-4" /> All Present</Button>
                  <Button onClick={save} loading={saving} disabled={!selectedClass?.students.length}>
                    <Save className="h-4 w-4" /> Save Attendance
                  </Button>
                </div>
              )}
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {STATUSES.map((s) => (
              <div key={s} className={`rounded-xl border px-4 py-3 ${STATUS_STYLES[s]}`}>
                <p className="text-xs font-semibold uppercase tracking-wide">{s}</p>
                <p className="mt-1 text-2xl font-bold">{currentMarks[s]}</p>
              </div>
            ))}
          </div>

          <Card>
            {!selectedClass || selectedClass.students.length === 0 ? (
              <EmptyState icon={Users} title="No students in this class" description="Assign students to this class to mark attendance." />
            ) : (
              <TableWrap>
                <table className="w-full">
                  <thead className="border-b border-slate-100 bg-slate-50/60">
                    <tr>
                      <th className="table-th">Student</th>
                      <th className="table-th">Admission No.</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Remarks (optional)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedClass.students.map((s) => {
                      const active = statusFor(s.id);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/60">
                          <td className="table-td">
                            <div className="flex items-center gap-3">
                              <Avatar name={fullName(s)} size="sm" />
                              <span className="font-medium text-slate-900">{fullName(s)}</span>
                            </div>
                          </td>
                          <td className="table-td font-mono text-xs text-slate-500">{s.admissionNo}</td>
                          <td className="table-td">
                            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                              {STATUSES.map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={!canEdit}
                                  onClick={() => setMarks((prev) => ({ ...prev, [s.id]: st }))}
                                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed ${
                                    active === st ? STATUS_STYLES[st] + " border shadow-sm" : "text-slate-500 hover:text-slate-800"
                                  }`}
                                >
                                  {st[0] + st.slice(1).toLowerCase()}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="table-td">
                            <Input
                              value={remarkFor(s.id)}
                              disabled={!canEdit}
                              onChange={(e) => setRemarks((prev) => ({ ...prev, [s.id]: e.target.value }))}
                              placeholder="—"
                              className="w-48"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </div>
      ) : (
        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
            <SearchBox value={historyQuery} onChange={setHistoryQuery} placeholder="Search student..." className="flex-1" />
            <Select value={historyClass} onChange={(e) => setHistoryClass(e.target.value)} className="sm:w-44">
              <option value="">All classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)}</option>)}
            </Select>
            <Select value={historyStatus} onChange={(e) => setHistoryStatus(e.target.value)} className="sm:w-36">
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Input type="date" value={historyDate} onChange={(e) => setHistoryDate(e.target.value)} className="sm:w-40" />
          </div>
          {filteredHistory.length === 0 ? (
            <EmptyState icon={History} title="No attendance records" description="Try adjusting your filters." />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Date</th>
                    <th className="table-th">Student</th>
                    <th className="table-th">Class</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="table-td font-medium text-slate-900">{formatDate(r.date)}</td>
                      <td className="table-td">{fullName(r.student)}</td>
                      <td className="table-td text-slate-600">{classNameOf(r.classRef.name, r.classRef.section)}</td>
                      <td className="table-td"><Badge status={r.status} /></td>
                      <td className="table-td text-slate-500">{r.remarks || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Showing {filteredHistory.length} of {records.length} most recent records
          </div>
        </Card>
      )}
    </>
  );
}
