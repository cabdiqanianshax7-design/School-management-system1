"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, School, BookOpen } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  TableWrap,
  apiRequest,
  useToast,
} from "@/components/ui-client";
import { classNameOf } from "@/lib/utils";

type ClassRow = {
  id: string;
  name: string;
  section: string;
  gradeLevel: number;
  capacity: number;
  academicYear: string;
  classTeacherId: string | null;
  classTeacher: { id: string; name: string } | null;
  _count: { students: number; subjects: number };
};

type SubjectRow = {
  id: string;
  name: string;
  code: string;
  classId: string | null;
  teacherId: string | null;
  classRef: { id: string; name: string; section: string } | null;
  teacher: { id: string; name: string } | null;
};

type TeacherOption = { id: string; name: string };

export function ClassesClient({
  classes,
  subjects,
  teachers,
  canEdit,
  openNew = false,
}: {
  classes: ClassRow[];
  subjects: SubjectRow[];
  teachers: TeacherOption[];
  canEdit: boolean;
  openNew?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"classes" | "subjects">("classes");

  // Class form
  const [classModal, setClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRow | null>(null);
  const [classForm, setClassForm] = useState({ name: "", section: "", gradeLevel: 9, capacity: 30, classTeacherId: "" });
  const [deleteTarget, setDeleteTarget] = useState<{ type: "class" | "subject"; id: string; label: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Subject form
  const [subjectModal, setSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectRow | null>(null);
  const [subjectForm, setSubjectForm] = useState({ name: "", code: "", classId: "", teacherId: "" });

  useEffect(() => {
    if (openNew && canEdit) {
      setTab("classes");
      setEditingClass(null);
      setClassForm({ name: "", section: "", gradeLevel: 9, capacity: 30, classTeacherId: "" });
      setClassModal(true);
      router.replace("/classes", { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNew, canEdit, router]);

  function openClassCreate() {
    setEditingClass(null);
    setClassForm({ name: "", section: "", gradeLevel: 9, capacity: 30, classTeacherId: "" });
    setClassModal(true);
  }

  function openClassEdit(c: ClassRow) {
    setEditingClass(c);
    setClassForm({
      name: c.name,
      section: c.section,
      gradeLevel: c.gradeLevel,
      capacity: c.capacity,
      classTeacherId: c.classTeacherId ?? "",
    });
    setClassModal(true);
  }

  function openSubjectCreate() {
    setEditingSubject(null);
    setSubjectForm({ name: "", code: "", classId: classes[0]?.id ?? "", teacherId: "" });
    setSubjectModal(true);
  }

  function openSubjectEdit(s: SubjectRow) {
    setEditingSubject(s);
    setSubjectForm({
      name: s.name,
      code: s.code,
      classId: s.classId ?? "",
      teacherId: s.teacherId ?? "",
    });
    setSubjectModal(true);
  }

  async function saveClass(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...classForm, classTeacherId: classForm.classTeacherId || null };
      if (editingClass) {
        await apiRequest(`/api/classes/${editingClass.id}`, "PATCH", payload);
        toast.success("Class updated");
      } else {
        await apiRequest("/api/classes", "POST", payload);
        toast.success("Class created");
      }
      setClassModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save class");
    } finally {
      setBusy(false);
    }
  }

  async function saveSubject(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...subjectForm, classId: subjectForm.classId || null, teacherId: subjectForm.teacherId || null };
      if (editingSubject) {
        await apiRequest(`/api/subjects/${editingSubject.id}`, "PATCH", payload);
        toast.success("Subject updated");
      } else {
        await apiRequest("/api/subjects", "POST", payload);
        toast.success("Subject added");
      }
      setSubjectModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save subject");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiRequest(
        deleteTarget.type === "class" ? `/api/classes/${deleteTarget.id}` : `/api/subjects/${deleteTarget.id}`,
        "DELETE"
      );
      toast.success(`${deleteTarget.type === "class" ? "Class" : "Subject"} deleted`);
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Classes & Subjects"
        subtitle="Set up classes, assign class teachers, and map subjects to each grade"
        actions={
          canEdit && (
            <Button onClick={tab === "classes" ? openClassCreate : openSubjectCreate}>
              <Plus className="h-4 w-4" /> {tab === "classes" ? "Add Class" : "Add Subject"}
            </Button>
          )
        }
      />

      <div className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          onClick={() => setTab("classes")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            tab === "classes" ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <School className="h-4 w-4" /> Classes ({classes.length})
        </button>
        <button
          onClick={() => setTab("subjects")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            tab === "subjects" ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <BookOpen className="h-4 w-4" /> Subjects ({subjects.length})
        </button>
      </div>

      {tab === "classes" ? (
        <Card>
          {classes.length === 0 ? (
            <EmptyState
              icon={School}
              title="No classes yet"
              description="Create a class to organize students and subjects."
              action={canEdit && <Button onClick={openClassCreate}><Plus className="h-4 w-4" /> Add Class</Button>}
            />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Class</th>
                    <th className="table-th">Class Teacher</th>
                    <th className="table-th">Enrollment</th>
                    <th className="table-th">Subjects</th>
                    <th className="table-th">Academic Year</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classes.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
                            {c.gradeLevel}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{classNameOf(c.name, c.section)}</p>
                            <p className="text-xs text-slate-500">Grade {c.gradeLevel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td">{c.classTeacher?.name ?? <span className="text-slate-400">Unassigned</span>}</td>
                      <td className="table-td">
                        <span className="font-semibold">{c._count.students}</span>
                        <span className="text-slate-400"> / {c.capacity}</span>
                        <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${Math.min(100, Math.round((c._count.students / c.capacity) * 100))}%` }}
                          />
                        </div>
                      </td>
                      <td className="table-td">{c._count.subjects}</td>
                      <td className="table-td text-slate-500">{c.academicYear}</td>
                      <td className="table-td text-right">
                        {canEdit && (
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => openClassEdit(c)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600"><Pencil className="h-4 w-4" /></button>
                            <button
                              onClick={() => setDeleteTarget({ type: "class", id: c.id, label: classNameOf(c.name, c.section) })}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            ><Trash2 className="h-4 w-4" /></button>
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
      ) : (
        <Card>
          {subjects.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No subjects yet"
              description="Add subjects and map them to classes and teachers."
              action={canEdit && <Button onClick={openSubjectCreate}><Plus className="h-4 w-4" /> Add Subject</Button>}
            />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Subject</th>
                    <th className="table-th">Code</th>
                    <th className="table-th">Class</th>
                    <th className="table-th">Assigned Teacher</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subjects.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="table-td font-semibold text-slate-900">{s.name}</td>
                      <td className="table-td font-mono text-xs text-slate-600">{s.code}</td>
                      <td className="table-td">{s.classRef ? classNameOf(s.classRef.name, s.classRef.section) : <Badge status="PENDING" label="All classes" />}</td>
                      <td className="table-td">{s.teacher?.name ?? "Unassigned"}</td>
                      <td className="table-td text-right">
                        {canEdit && (
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => openSubjectEdit(s)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600"><Pencil className="h-4 w-4" /></button>
                            <button
                              onClick={() => setDeleteTarget({ type: "subject", id: s.id, label: s.name })}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            ><Trash2 className="h-4 w-4" /></button>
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

      {/* Class modal */}
      <Modal open={classModal} onClose={() => setClassModal(false)} title={editingClass ? "Edit Class" : "Add Class"}>
        <form onSubmit={saveClass} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Class Name" required>
              <Input value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} placeholder="Grade 10" required />
            </Field>
            <Field label="Section">
              <Input value={classForm.section} onChange={(e) => setClassForm({ ...classForm, section: e.target.value })} placeholder="A" />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Grade Level" required>
              <Input type="number" min={1} max={20} value={classForm.gradeLevel} onChange={(e) => setClassForm({ ...classForm, gradeLevel: Number(e.target.value) })} required />
            </Field>
            <Field label="Capacity" required>
              <Input type="number" min={1} max={200} value={classForm.capacity} onChange={(e) => setClassForm({ ...classForm, capacity: Number(e.target.value) })} required />
            </Field>
          </div>
          <Field label="Class Teacher">
            <Select value={classForm.classTeacherId} onChange={(e) => setClassForm({ ...classForm, classTeacherId: e.target.value })}>
              <option value="">Unassigned</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setClassModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>{editingClass ? "Save Changes" : "Create Class"}</Button>
          </div>
        </form>
      </Modal>

      {/* Subject modal */}
      <Modal open={subjectModal} onClose={() => setSubjectModal(false)} title={editingSubject ? "Edit Subject" : "Add Subject"}>
        <form onSubmit={saveSubject} className="space-y-4">
          <Field label="Subject Name" required>
            <Input value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} placeholder="Mathematics" required />
          </Field>
          <Field label="Subject Code" required>
            <Input value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })} placeholder="MATH-G10A" required />
          </Field>
          <Field label="Class">
            <Select value={subjectForm.classId} onChange={(e) => setSubjectForm({ ...subjectForm, classId: e.target.value })}>
              <option value="">All classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)}</option>)}
            </Select>
          </Field>
          <Field label="Teacher">
            <Select value={subjectForm.teacherId} onChange={(e) => setSubjectForm({ ...subjectForm, teacherId: e.target.value })}>
              <option value="">Unassigned</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setSubjectModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>{editingSubject ? "Save Changes" : "Add Subject"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title={`Delete ${deleteTarget?.type ?? ""}?`}
        description={`Are you sure you want to remove "${deleteTarget?.label ?? ""}"? Related records may be affected.`}
      />
    </>
  );
}
