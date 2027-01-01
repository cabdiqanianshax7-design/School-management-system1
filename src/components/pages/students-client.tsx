"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Users, Search, Eye } from "lucide-react";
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
import { classNameOf, fullName } from "@/lib/utils";

export type StudentRow = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  admissionDate: string;
  status: string;
  classId: string | null;
};

export type ClassOption = { id: string; name: string; section: string; capacity: number };

const EMPTY_FORM = {
  admissionNo: "",
  firstName: "",
  lastName: "",
  gender: "Female",
  dateOfBirth: "",
  email: "",
  phone: "",
  guardianName: "",
  guardianPhone: "",
  address: "",
  admissionDate: new Date().toISOString().slice(0, 10),
  status: "ACTIVE",
  classId: "",
};

export function StudentsClient({
  students,
  classes,
  canEdit,
  openNew = false,
  initialEditId,
  initialDeleteId,
}: {
  students: StudentRow[];
  classes: ClassOption[];
  canEdit: boolean;
  openNew?: boolean;
  initialEditId?: string;
  initialDeleteId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(openNew);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<StudentRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (!canEdit) return;
    if (initialDeleteId) {
      const target = students.find((s) => s.id === initialDeleteId);
      if (target) setDeleting(target);
      router.replace("/students", { scroll: false });
    } else if (initialEditId) {
      const target = students.find((s) => s.id === initialEditId);
      if (target) openEdit(target);
      router.replace("/students", { scroll: false });
    } else if (openNew) {
      setEditing(null);
      setForm({ ...EMPTY_FORM });
      setModalOpen(true);
      router.replace("/students", { scroll: false });
    }
    // Only react to the initial URL intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNew, initialEditId, initialDeleteId, canEdit, router]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return students.filter((s) => {
      if (classFilter && s.classId !== classFilter) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      if (!q) return true;
      return [
        fullName(s),
        s.admissionNo,
        s.email,
        s.guardianName,
        s.guardianPhone,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [students, query, classFilter, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  }

  function openEdit(s: StudentRow) {
    setEditing(s);
    setForm({
      admissionNo: s.admissionNo,
      firstName: s.firstName,
      lastName: s.lastName,
      gender: s.gender,
      dateOfBirth: s.dateOfBirth ?? "",
      email: s.email ?? "",
      phone: s.phone ?? "",
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      address: s.address ?? "",
      admissionDate: s.admissionDate ?? "",
      status: s.status,
      classId: s.classId ?? "",
    });
    setModalOpen(true);
  }

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, classId: form.classId || null };
      if (editing) {
        await apiRequest(`/api/students/${editing.id}`, "PATCH", payload);
        toast.success("Student details updated");
      } else {
        await apiRequest("/api/students", "POST", payload);
        toast.success("Student admitted successfully");
      }
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save student");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/api/students/${deleting.id}`, "DELETE");
      toast.success("Student removed");
      setDeleting(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete student");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={`${students.length} total records · Manage admissions, profiles, and class assignments`}
        actions={
          canEdit && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Student
            </Button>
          )
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Search by name, admission no, guardian..."
            className="flex-1"
          />
          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="sm:w-48">
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)}</option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-40">
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="GRADUATED">Graduated</option>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            description={query || classFilter || statusFilter ? "Try adjusting your search or filters." : "Admit your first student to get started."}
            action={canEdit && !query && !classFilter && !statusFilter ? <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Student</Button> : undefined}
          />
        ) : (
          <TableWrap>
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-th">Student</th>
                  <th className="table-th">Admission No.</th>
                  <th className="table-th">Class</th>
                  <th className="table-th">Guardian</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => {
                  const cls = classes.find((c) => c.id === s.classId);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="table-td">
                        <Link href={`/students/${s.id}`} className="flex items-center gap-3 group">
                          <Avatar name={fullName(s)} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-900 group-hover:text-brand-600">{fullName(s)}</p>
                            <p className="text-xs text-slate-500">{s.gender} · {s.email || "No email"}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="table-td font-mono text-xs text-slate-600">{s.admissionNo}</td>
                      <td className="table-td">{cls ? classNameOf(cls.name, cls.section) : <span className="text-slate-400">Unassigned</span>}</td>
                      <td className="table-td">
                        <p className="text-slate-700">{s.guardianName}</p>
                        <p className="text-xs text-slate-500">{s.guardianPhone}</p>
                      </td>
                      <td className="table-td"><Badge status={s.status} /></td>
                      <td className="table-td text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link href={`/students/${s.id}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600" title="View profile">
                            <Eye className="h-4 w-4" />
                          </Link>
                          {canEdit && (
                            <>
                              <button onClick={() => openEdit(s)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600" title="Edit">
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button onClick={() => setDeleting(s)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>Showing {filtered.length} of {students.length} students</span>
          <span className="inline-flex items-center gap-1"><Search className="h-3.5 w-3.5" /> Live search</span>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Student" : "Admit New Student"}
        subtitle={editing ? `Updating ${fullName(editing)}` : "Fill in the student's details and guardian information"}
        size="lg"
      >
        <form onSubmit={save} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Admission No." required>
              <Input value={form.admissionNo} onChange={(e) => setField("admissionNo", e.target.value)} placeholder="ADM-2601" required />
            </Field>
            <Field label="First Name" required>
              <Input value={form.firstName} onChange={(e) => setField("firstName", e.target.value)} required />
            </Field>
            <Field label="Last Name" required>
              <Input value={form.lastName} onChange={(e) => setField("lastName", e.target.value)} required />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Gender">
              <Select value={form.gender} onChange={(e) => setField("gender", e.target.value)}>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
            <Field label="Date of Birth">
              <Input type="date" value={form.dateOfBirth} onChange={(e) => setField("dateOfBirth", e.target.value)} />
            </Field>
            <Field label="Admission Date">
              <Input type="date" value={form.admissionDate} onChange={(e) => setField("admissionDate", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Student Email">
              <Input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} placeholder="student@school.edu" />
            </Field>
            <Field label="Student Phone">
              <Input value={form.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="+1 (555) 000-0000" />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Guardian Name" required>
              <Input value={form.guardianName} onChange={(e) => setField("guardianName", e.target.value)} required />
            </Field>
            <Field label="Guardian Phone" required>
              <Input value={form.guardianPhone} onChange={(e) => setField("guardianPhone", e.target.value)} required />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Class" className="sm:col-span-1">
              <Select value={form.classId} onChange={(e) => setField("classId", e.target.value)}>
                <option value="">Unassigned</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{classNameOf(c.name, c.section)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setField("status", e.target.value)}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="GRADUATED">Graduated</option>
              </Select>
            </Field>
            <Field label="Address">
              <Input value={form.address} onChange={(e) => setField("address", e.target.value)} placeholder="Street, City" />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save Changes" : "Admit Student"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        title="Remove student?"
        description={`This will permanently delete ${deleting ? fullName(deleting) : ""} along with their attendance, results, and invoices. This action cannot be undone.`}
      />
    </>
  );
}
