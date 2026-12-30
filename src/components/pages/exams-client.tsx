"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ClipboardList, PenLine, BarChart3, Printer, X } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchBox,
  Select,
  TableWrap,
  apiRequest,
  useToast,
} from "@/components/ui-client";
import { classNameOf, formatDate, fullName, gradeColor, gradeForMarks } from "@/lib/utils";

type ExamRow = {
  id: string;
  name: string;
  term: string;
  academicYear: string;
  date: string;
  maxMarks: number;
  classId: string | null;
  classRef: { id: string; name: string; section: string } | null;
  _count: { results: number };
};
type SubjectRow = { id: string; name: string; code: string; classId: string | null };
type StudentRow = { id: string; firstName: string; lastName: string; admissionNo: string; classId: string | null };
type ResultRow = {
  id: string;
  examId: string;
  studentId: string;
  subjectId: string;
  marks: number;
  grade: string;
  remarks: string;
};

export function ExamsClient({
  exams,
  subjects,
  students,
  results,
  classes,
  schoolName,
  defaultTerm = "Term 1",
  defaultAcademicYear = "2026-2027",
  canEdit,
}: {
  exams: ExamRow[];
  subjects: SubjectRow[];
  students: StudentRow[];
  results: ResultRow[];
  classes: { id: string; name: string; section: string }[];
  schoolName: string;
  defaultTerm?: string;
  defaultAcademicYear?: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"exams" | "entry" | "summary">("exams");

  // Exam modal
  const [examModal, setExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamRow | null>(null);
  const [examForm, setExamForm] = useState({ name: "", term: defaultTerm, academicYear: defaultAcademicYear, date: "", maxMarks: 100, classId: "" });
  const [deleteExam, setDeleteExam] = useState<ExamRow | null>(null);
  const [busy, setBusy] = useState(false);

  // Marks entry
  const [entryExamId, setEntryExamId] = useState(exams[0]?.id ?? "");
  const [entrySubjectId, setEntrySubjectId] = useState("");
  const [markInputs, setMarkInputs] = useState<Record<string, string>>({});
  const [savingMarks, setSavingMarks] = useState(false);

  // Summary
  const [summaryExamId, setSummaryExamId] = useState(exams[0]?.id ?? "");
  const [summaryClassId, setSummaryClassId] = useState("");
  const [summaryQuery, setSummaryQuery] = useState("");
  const [reportStudent, setReportStudent] = useState<StudentRow | null>(null);

  const entryExam = exams.find((e) => e.id === entryExamId);
  const summaryExam = exams.find((e) => e.id === summaryExamId);

  const entrySubjects = useMemo(() => {
    return subjects.filter((s) => !entryExam?.classId || s.classId === entryExam.classId || !s.classId);
  }, [subjects, entryExam]);
  const activeSubjectId = entrySubjects.some((s) => s.id === entrySubjectId) ? entrySubjectId : entrySubjects[0]?.id ?? "";

  const entryStudents = useMemo(() => {
    return students.filter((s) => s.classId && (!entryExam?.classId || s.classId === entryExam.classId));
  }, [students, entryExam]);

  function markValue(studentId: string): string {
    if (studentId in markInputs) return markInputs[studentId];
    const existing = results.find(
      (r) => r.examId === entryExamId && r.subjectId === activeSubjectId && r.studentId === studentId
    );
    return existing ? String(existing.marks) : "";
  }

  function openExamCreate() {
    setEditingExam(null);
    setExamForm({ name: "", term: defaultTerm, academicYear: defaultAcademicYear, date: new Date().toISOString().slice(0, 10), maxMarks: 100, classId: "" });
    setExamModal(true);
  }

  function openExamEdit(e: ExamRow) {
    setEditingExam(e);
    setExamForm({ name: e.name, term: e.term, academicYear: e.academicYear, date: e.date, maxMarks: e.maxMarks, classId: e.classId ?? "" });
    setExamModal(true);
  }

  async function saveExam(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    try {
      const payload = { ...examForm, classId: examForm.classId || null };
      if (editingExam) {
        await apiRequest(`/api/exams/${editingExam.id}`, "PATCH", payload);
        toast.success("Exam updated");
      } else {
        await apiRequest("/api/exams", "POST", payload);
        toast.success("Exam created");
      }
      setExamModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save exam");
    } finally {
      setBusy(false);
    }
  }

  async function deleteExamConfirm() {
    if (!deleteExam) return;
    setBusy(true);
    try {
      await apiRequest(`/api/exams/${deleteExam.id}`, "DELETE");
      toast.success("Exam deleted");
      setDeleteExam(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete exam");
    } finally {
      setBusy(false);
    }
  }

  async function saveMarks() {
    if (!entryExam || !activeSubjectId) return;
    const entries = entryStudents
      .map((s) => ({ studentId: s.id, marks: Number(markValue(s.id)) }))
      .filter((e) => markValue(e.studentId).trim() !== "" && !Number.isNaN(e.marks));
    if (entries.length === 0) {
      toast.error("Enter at least one mark before saving");
      return;
    }
    setSavingMarks(true);
    try {
      await apiRequest("/api/results", "POST", { examId: entryExam.id, subjectId: activeSubjectId, entries });
      toast.success(`Saved ${entries.length} marks`);
      setMarkInputs({});
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save marks");
    } finally {
      setSavingMarks(false);
    }
  }

  // Summary calculations
  const summaryResults = useMemo(
    () => results.filter((r) => r.examId === summaryExamId),
    [results, summaryExamId]
  );
  const summaryStudents = useMemo(() => {
    const q = summaryQuery.toLowerCase().trim();
    return students
      .filter((s) => s.classId && (!summaryClassId || s.classId === summaryClassId))
      .filter((s) => !q || `${fullName(s)} ${s.admissionNo}`.toLowerCase().includes(q))
      .map((s) => {
        const marks = summaryResults.filter((r) => r.studentId === s.id);
        const total = marks.reduce((acc, m) => acc + m.marks, 0);
        const avg = marks.length ? total / marks.length : 0;
        return {
          student: s,
          subjects: marks.length,
          total,
          average: Number(avg.toFixed(1)),
          grade: marks.length ? gradeForMarks(avg, summaryExam?.maxMarks ?? 100) : "—",
        };
      })
      .sort((a, b) => b.average - a.average);
  }, [students, summaryClassId, summaryQuery, summaryResults, summaryExam]);

  const reportResults = reportStudent && summaryExam
    ? summaryResults
        .filter((r) => r.studentId === reportStudent.id)
        .map((r) => ({ ...r, subject: subjects.find((s) => s.id === r.subjectId) }))
    : [];

  return (
    <>
      <PageHeader
        title="Exams & Results"
        subtitle="Create examinations, enter marks, and review student performance"
        actions={canEdit && <Button onClick={openExamCreate}><Plus className="h-4 w-4" /> Create Exam</Button>}
      />

      <div className="mb-5 inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
        {[
          { key: "exams", label: "Exams", icon: ClipboardList },
          { key: "entry", label: "Marks Entry", icon: PenLine },
          { key: "summary", label: "Results Summary", icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* EXAMS TAB */}
      {tab === "exams" && (
        <Card>
          {exams.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No exams yet" description="Create an exam to start recording marks." />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Examination</th>
                    <th className="table-th">Term / Year</th>
                    <th className="table-th">Date</th>
                    <th className="table-th">Class</th>
                    <th className="table-th">Max Marks</th>
                    <th className="table-th">Results</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exams.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/60">
                      <td className="table-td font-semibold text-slate-900">{e.name}</td>
                      <td className="table-td text-slate-600">{e.term} · {e.academicYear}</td>
                      <td className="table-td">{formatDate(e.date)}</td>
                      <td className="table-td">{e.classRef ? classNameOf(e.classRef.name, e.classRef.section) : "All classes"}</td>
                      <td className="table-td">{e.maxMarks}</td>
                      <td className="table-td"><Badge status={e._count.results > 0 ? "ACTIVE" : "PENDING"} label={`${e._count.results} entries`} /></td>
                      <td className="table-td text-right">
                        {canEdit && (
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => openExamEdit(e)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600"><Pencil className="h-4 w-4" /></button>
                            <button onClick={() => setDeleteExam(e)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}

      {/* MARKS ENTRY TAB */}
      {tab === "entry" && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="label-base">Examination</label>
                <Select value={entryExamId} onChange={(e) => { setEntryExamId(e.target.value); setMarkInputs({}); }}>
                  {exams.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.term})</option>)}
                </Select>
              </div>
              <div className="flex-1">
                <label className="label-base">Subject</label>
                <Select value={activeSubjectId} onChange={(e) => { setEntrySubjectId(e.target.value); setMarkInputs({}); }}>
                  {entrySubjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </Select>
              </div>
              {canEdit && (
                <Button onClick={saveMarks} loading={savingMarks} disabled={!activeSubjectId || !entryStudents.length}>
                  Save Marks
                </Button>
              )}
            </div>
          </Card>

          <Card>
            {!entryStudents.length ? (
              <EmptyState icon={PenLine} title="No students for this exam" description="Assign students to the exam's class first." />
            ) : (
              <TableWrap>
                <table className="w-full">
                  <thead className="border-b border-slate-100 bg-slate-50/60">
                    <tr>
                      <th className="table-th">Student</th>
                      <th className="table-th">Admission No.</th>
                      <th className="table-th">Marks (out of {entryExam?.maxMarks ?? 100})</th>
                      <th className="table-th">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entryStudents.map((s) => {
                      const val = markValue(s.id);
                      const num = Number(val);
                      const grade = val !== "" && !Number.isNaN(num) ? gradeForMarks(num, entryExam?.maxMarks ?? 100) : "—";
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
                            <Input
                              type="number"
                              min={0}
                              max={entryExam?.maxMarks ?? 100}
                              disabled={!canEdit}
                              value={val}
                              onChange={(e) => setMarkInputs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                              placeholder="—"
                              className="w-28"
                            />
                          </td>
                          <td className="table-td">
                            {grade !== "—" ? <span className={`badge border ${gradeColor(grade)}`}>{grade}</span> : <span className="text-slate-400">—</span>}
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
      )}

      {/* RESULTS SUMMARY TAB */}
      {tab === "summary" && (
        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
            <Select value={summaryExamId} onChange={(e) => setSummaryExamId(e.target.value)} className="sm:w-64">
              {exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </Select>
            <Select value={summaryClassId} onChange={(e) => setSummaryClassId(e.target.value)} className="sm:w-44">
              <option value="">All classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)}</option>)}
            </Select>
            <SearchBox value={summaryQuery} onChange={setSummaryQuery} placeholder="Search student..." className="flex-1" />
          </div>
          {summaryStudents.length === 0 ? (
            <EmptyState icon={BarChart3} title="No results to show" description="Enter marks for this exam to see the summary." />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Rank</th>
                    <th className="table-th">Student</th>
                    <th className="table-th">Class</th>
                    <th className="table-th">Subjects</th>
                    <th className="table-th">Average</th>
                    <th className="table-th">Grade</th>
                    <th className="table-th text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryStudents.map((row, idx) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/60">
                      <td className="table-td font-semibold text-slate-500">#{idx + 1}</td>
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <Avatar name={fullName(row.student)} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-900">{fullName(row.student)}</p>
                            <p className="text-xs text-slate-500">{row.student.admissionNo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td text-slate-600">
                        {(() => {
                          const c = classes.find((x) => x.id === row.student.classId);
                          return c ? classNameOf(c.name, c.section) : "—";
                        })()}
                      </td>
                      <td className="table-td">{row.subjects}</td>
                      <td className="table-td font-semibold text-slate-900">{row.average}</td>
                      <td className="table-td"><span className={`badge border ${gradeColor(row.grade)}`}>{row.grade}</span></td>
                      <td className="table-td text-right">
                        <Button variant="secondary" onClick={() => setReportStudent(row.student)} className="px-2.5 py-1.5 text-xs">
                          <Printer className="h-3.5 w-3.5" /> Report
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}

      {/* Exam modal */}
      <Modal open={examModal} onClose={() => setExamModal(false)} title={editingExam ? "Edit Exam" : "Create Exam"}>
        <form onSubmit={saveExam} className="space-y-4">
          <Field label="Examination Name" required>
            <Input value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} placeholder="Term 2 Final Examination" required />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Term">
              <Select value={examForm.term} onChange={(e) => setExamForm({ ...examForm, term: e.target.value })}>
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
                <option value="Final">Final</option>
              </Select>
            </Field>
            <Field label="Academic Year">
              <Input value={examForm.academicYear} onChange={(e) => setExamForm({ ...examForm, academicYear: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Date">
              <Input type="date" value={examForm.date} onChange={(e) => setExamForm({ ...examForm, date: e.target.value })} />
            </Field>
            <Field label="Max Marks">
              <Input type="number" min={1} max={1000} value={examForm.maxMarks} onChange={(e) => setExamForm({ ...examForm, maxMarks: Number(e.target.value) })} />
            </Field>
            <Field label="Class">
              <Select value={examForm.classId} onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })}>
                <option value="">All classes</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)}</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setExamModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>{editingExam ? "Save Changes" : "Create Exam"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteExam}
        onClose={() => setDeleteExam(null)}
        onConfirm={deleteExamConfirm}
        loading={busy}
        title="Delete exam?"
        description={`This will permanently remove "${deleteExam?.name ?? ""}" and all associated marks.`}
      />

      {/* Report card modal */}
      <Modal open={!!reportStudent} onClose={() => setReportStudent(null)} title="Student Report Card" size="md">
        {reportStudent && summaryExam && (
          <div className="space-y-4 print:p-6">
            <div className="flex items-start justify-between rounded-xl bg-brand-50 p-4">
              <div>
                <p className="text-sm font-bold text-brand-900">{schoolName}</p>
                <p className="text-xs text-brand-700">{summaryExam.name} · {summaryExam.term} {summaryExam.academicYear}</p>
              </div>
              <button onClick={() => setReportStudent(null)} className="print:hidden text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={fullName(reportStudent)} size="md" />
              <div>
                <p className="font-semibold text-slate-900">{fullName(reportStudent)}</p>
                <p className="text-xs text-slate-500">{reportStudent.admissionNo}</p>
              </div>
            </div>
            {reportResults.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No marks recorded for this student.</p>
            ) : (
              <TableWrap>
                <table className="w-full rounded-lg border border-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="table-th">Subject</th>
                      <th className="table-th">Marks</th>
                      <th className="table-th">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportResults.map((r) => (
                      <tr key={r.id}>
                        <td className="table-td font-medium text-slate-900">{r.subject?.name ?? "Unknown"}</td>
                        <td className="table-td">{r.marks} / {summaryExam.maxMarks}</td>
                        <td className="table-td"><span className={`badge border ${gradeColor(r.grade)}`}>{r.grade}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 print:hidden">
              <Button variant="secondary" onClick={() => setReportStudent(null)}>Close</Button>
              <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
