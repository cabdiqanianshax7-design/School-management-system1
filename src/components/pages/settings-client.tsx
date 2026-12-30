"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Shield, Activity, Plus, Pencil, Trash2, Save } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  TableWrap,
  apiRequest,
  useToast,
} from "@/components/ui-client";
import { formatDateTime, labelify, ROLE_LABELS } from "@/lib/utils";

type SettingsRow = {
  schoolName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  academicYear: string;
  currentTerm: string;
  currency: string;
};
type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  createdAt: Date;
};
type ActivityRow = {
  id: string;
  action: string;
  entity: string;
  description: string;
  createdAt: Date;
  user: { name: string } | null;
};

export function SettingsClient({
  settings,
  users,
  activity,
  currentUserId,
}: {
  settings: SettingsRow;
  users: UserRow[];
  activity: ActivityRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"school" | "users" | "activity">("school");
  const [busy, setBusy] = useState(false);

  const [schoolForm, setSchoolForm] = useState({ ...settings });

  const [userModal, setUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [userForm, setUserForm] = useState({ name: "", email: "", password: "", role: "TEACHER", active: true });
  const [deleteUser, setDeleteUser] = useState<UserRow | null>(null);

  async function saveSchool(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest("/api/settings", "PATCH", schoolForm);
      toast.success("School settings saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setBusy(false);
    }
  }

  function openUserCreate() {
    setEditingUser(null);
    setUserForm({ name: "", email: "", password: "", role: "TEACHER", active: true });
    setUserModal(true);
  }

  function openUserEdit(u: UserRow) {
    setEditingUser(u);
    setUserForm({ name: u.name, email: u.email, password: "", role: u.role, active: u.active });
    setUserModal(true);
  }

  async function saveUser(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingUser) {
        const payload: Record<string, unknown> = {
          name: userForm.name,
          role: userForm.role,
          active: userForm.active,
        };
        if (userForm.password) payload.password = userForm.password;
        await apiRequest(`/api/users/${editingUser.id}`, "PATCH", payload);
        toast.success("User updated");
      } else {
        await apiRequest("/api/users", "POST", userForm);
        toast.success("User created");
      }
      setUserModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save user");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(u: UserRow) {
    setBusy(true);
    try {
      await apiRequest(`/api/users/${u.id}`, "PATCH", { active: !u.active });
      toast.success(u.active ? "Account deactivated" : "Account activated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update user");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteUser) return;
    setBusy(true);
    try {
      await apiRequest(`/api/users/${deleteUser.id}`, "DELETE");
      toast.success("User removed");
      setDeleteUser(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete user");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Configure school details, academic year, and staff accounts" />

      <div className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
        {[
          { key: "school", label: "School Info", icon: Building2 },
          { key: "users", label: `Users & Roles (${users.length})`, icon: Shield },
          { key: "activity", label: "Activity Log", icon: Activity },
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

      {tab === "school" && (
        <Card className="p-6">
          <form onSubmit={saveSchool} className="max-w-3xl space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">School Profile</h2>
              <p className="text-xs text-slate-500">Shown across the portal and on printed reports</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="School Name" required>
                <Input value={schoolForm.schoolName} onChange={(e) => setSchoolForm({ ...schoolForm, schoolName: e.target.value })} required />
              </Field>
              <Field label="Tagline">
                <Input value={schoolForm.tagline} onChange={(e) => setSchoolForm({ ...schoolForm, tagline: e.target.value })} />
              </Field>
            </div>
            <Field label="Address">
              <Input value={schoolForm.address} onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Phone">
                <Input value={schoolForm.phone} onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })} />
              </Field>
              <Field label="Email">
                <Input type="email" value={schoolForm.email} onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })} />
              </Field>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h2 className="text-base font-semibold text-slate-900">Academic Year & Term</h2>
              <p className="text-xs text-slate-500">Used for enrollments, exams, and fee plans</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Academic Year" required>
                <Input value={schoolForm.academicYear} onChange={(e) => setSchoolForm({ ...schoolForm, academicYear: e.target.value })} placeholder="2026-2027" required />
              </Field>
              <Field label="Current Term" required>
                <Select value={schoolForm.currentTerm} onChange={(e) => setSchoolForm({ ...schoolForm, currentTerm: e.target.value })}>
                  <option value="Term 1">Term 1</option>
                  <option value="Term 2">Term 2</option>
                  <option value="Term 3">Term 3</option>
                </Select>
              </Field>
              <Field label="Currency Symbol" required>
                <Input value={schoolForm.currency} onChange={(e) => setSchoolForm({ ...schoolForm, currency: e.target.value })} maxLength={4} required />
              </Field>
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button type="submit" loading={busy}><Save className="h-4 w-4" /> Save Settings</Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "users" && (
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-800">Portal Accounts</p>
              <p className="text-xs text-slate-500">Admins manage everything · Teachers manage attendance & marks · Accountants manage fees</p>
            </div>
            <Button onClick={openUserCreate}><Plus className="h-4 w-4" /> Add User</Button>
          </div>
          <TableWrap>
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900">
                            {u.name} {u.id === currentUserId && <span className="text-xs font-normal text-brand-600">(you)</span>}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td"><Badge status="ACTIVE" label={ROLE_LABELS[u.role] ?? u.role} /></td>
                    <td className="table-td"><Badge status={u.active ? "ACTIVE" : "INACTIVE"} /></td>
                    <td className="table-td text-slate-500">{formatDateTime(u.createdAt)}</td>
                    <td className="table-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => openUserEdit(u)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600" title="Edit"><Pencil className="h-4 w-4" /></button>
                        {u.id !== currentUserId && (
                          <>
                            <Button
                              variant="ghost"
                              onClick={() => toggleActive(u)}
                              disabled={busy}
                              className="px-2 py-1 text-xs"
                            >
                              {u.active ? "Deactivate" : "Activate"}
                            </Button>
                            <button onClick={() => setDeleteUser(u)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 className="h-4 w-4" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      )}

      {tab === "activity" && (
        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <p className="text-xs text-slate-500">Audit trail of key actions across the system</p>
          </div>
          <div className="divide-y divide-slate-100">
            {activity.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3.5">
                <Avatar name={log.user?.name ?? "System"} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">{log.user?.name ?? "System"}</span>{" "}
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{labelify(log.action)}</span>{" "}
                    {log.description}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(log.createdAt)} · {log.entity}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={userModal} onClose={() => setUserModal(false)} title={editingUser ? "Edit User" : "Add User Account"}>
        <form onSubmit={saveUser} className="space-y-4">
          <Field label="Full Name" required>
            <Input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} required />
          </Field>
          <Field label="Email" required>
            <Input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} disabled={!!editingUser} required />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Role" required>
              <Select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                <option value="ADMIN">Administrator</option>
                <option value="TEACHER">Teacher</option>
                <option value="ACCOUNTANT">Accountant</option>
                <option value="STUDENT">Student (own results only)</option>
              </Select>
            </Field>
            {editingUser ? (
              <Field label="Status">
                <Select value={String(userForm.active)} onChange={(e) => setUserForm({ ...userForm, active: e.target.value === "true" })}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </Select>
              </Field>
            ) : (
              <Field label="Password" required hint="Minimum 6 characters">
                <Input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} minLength={6} required />
              </Field>
            )}
          </div>
          {editingUser && (
            <Field label="New Password (optional)" hint="Leave blank to keep the current password">
              <Input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} minLength={6} />
            </Field>
          )}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setUserModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>{editingUser ? "Save Changes" : "Create User"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteUser}
        onClose={() => setDeleteUser(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Delete user account?"
        description={`This will permanently remove ${deleteUser?.name ?? ""}'s account. Their activity log entries will remain. This cannot be undone.`}
      />
    </>
  );
}
