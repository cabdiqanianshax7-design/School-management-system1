"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, UserCheck } from "lucide-react";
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
import { classNameOf } from "@/lib/utils";

export type TeacherRow = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  joiningDate: string;
  status: string;
  classes: { id: string; name: string; section: string }[];
  subjects: { id: string; name: string }[];
};

const EMPTY = {
  employeeCode: "",
  name: "",
  email: "",
  phone: "",
  specialization: "",
  joiningDate: new Date().toISOString().slice(0, 10),
  status: "ACTIVE",
};

export function TeachersClient({
  teachers,
  canEdit,
  openNew = false,
}: {
  teachers: TeacherRow[];
  canEdit: boolean;
  openNew?: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<TeacherRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (openNew && canEdit) {
      setEditing(null);
      setForm({ ...EMPTY, employeeCode: `TCH-${1000 + teachers.length + 1}` });
      setModalOpen(true);
      router.replace("/teachers", { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNew, canEdit, router]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return teachers.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (!q) return true;
      return `${t.name} ${t.employeeCode} ${t.email} ${t.specialization}`.toLowerCase().includes(q);
    });
  }, [teachers, query, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY, employeeCode: `TCH-${1000 + teachers.length + 1}` });
    setModalOpen(true);
  }

  function openEdit(t: TeacherRow) {
    setEditing(t);
    setForm({
      employeeCode: t.employeeCode,
      name: t.name,
      email: t.email,
      phone: t.phone,
      specialization: t.specialization,
      joiningDate: t.joiningDate,
      status: t.status,
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/api/teachers/${editing.id}`, "PATCH", form);
        toast.success("Teacher updated");
      } else {
        await apiRequest("/api/teachers", "POST", form);
        toast.success("Teacher added");
      }
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save teacher");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/api/teachers/${deleting.id}`, "DELETE");
      toast.success("Teacher removed");
      setDeleting(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete teacher");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Teachers & Staff"
        subtitle={`${teachers.length} faculty members · Manage assignments and contact details`}
        actions={canEdit && <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Teacher</Button>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <SearchBox value={query} onChange={setQuery} placeholder="Search by name, code, specialization..." className="flex-1" />
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-44">
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="No teachers found"
            description={query || statusFilter ? "Try adjusting your filters." : "Add your first faculty member."}
            action={canEdit && !query && !statusFilter ? <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Teacher</Button> : undefined}
          />
        ) : (
          <TableWrap>
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-th">Teacher</th>
                  <th className="table-th">Employee Code</th>
                  <th className="table-th">Specialization</th>
                  <th className="table-th">Assigned Classes</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <Avatar name={t.name} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900">{t.name}</p>
                          <p className="text-xs text-slate-500">{t.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td font-mono text-xs text-slate-600">{t.employeeCode}</td>
                    <td className="table-td">{t.specialization}</td>
                    <td className="table-td">
                      {t.classes.length ? (
                        <div className="flex flex-wrap gap-1">
                          {t.classes.map((c) => (
                            <span key={c.id} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                              {classNameOf(c.name, c.section)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-td"><Badge status={t.status} /></td>
                    <td className="table-td text-right">
                      {canEdit && (
                        <div className="inline-flex items-center gap-1">
                          <button onClick={() => openEdit(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600" title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => setDeleting(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Teacher" : "Add Teacher"}
        subtitle={editing ? `Updating ${editing.name}` : "Enter the staff member's details"}
      >
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Employee Code" required>
              <Input value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} required />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Email" required>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Specialization" className="sm:col-span-2">
              <Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Mathematics" />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </Field>
          </div>
          <Field label="Joining Date">
            <Input type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save Changes" : "Add Teacher"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        title="Remove teacher?"
        description={`This will remove ${deleting?.name ?? ""} and unassign them from any classes or subjects. This cannot be undone.`}
      />
    </>
  );
}
