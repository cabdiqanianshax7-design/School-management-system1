"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt, Wallet, CreditCard, Trash2, Banknote, Search, Pencil } from "lucide-react";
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
  SearchBox,
  Select,
  StatCard,
  TableWrap,
  apiRequest,
  useToast,
} from "@/components/ui-client";
import { formatDate, formatDateTime, formatMoney, fullName } from "@/lib/utils";

type InvoiceRow = {
  id: string;
  invoiceNo: string;
  studentId: string;
  title: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: string;
  createdAt: Date;
  student: { id: string; firstName: string; lastName: string; admissionNo: string; classId: string | null };
  feePlanId: string | null;
};
type FeePlanRow = {
  id: string;
  name: string;
  classId: string | null;
  amount: number;
  term: string;
  academicYear: string;
  dueDate: string;
  _count: { invoices: number };
};
type PaymentRow = {
  id: string;
  invoiceId: string;
  amount: number;
  method: string;
  reference: string;
  paidAt: Date;
  student: { firstName: string; lastName: string; admissionNo: string };
  invoice: { invoiceNo: string };
  receivedBy: { name: string } | null;
};
type StudentOption = { id: string; firstName: string; lastName: string; admissionNo: string; classId: string | null };
type ClassOption = { id: string; name: string; section: string };

const METHODS = ["Cash", "Bank Transfer", "Card", "Mobile Money"];

export function FeesClient({
  invoices,
  feePlans,
  payments,
  students,
  classes,
  currency,
  defaultTerm = "Term 1",
  defaultAcademicYear = "2026-2027",
  canEdit,
  canDelete,
}: {
  invoices: InvoiceRow[];
  feePlans: FeePlanRow[];
  payments: PaymentRow[];
  students: StudentOption[];
  classes: ClassOption[];
  currency: string;
  defaultTerm?: string;
  defaultAcademicYear?: string;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"invoices" | "plans" | "payments">("invoices");
  const [busy, setBusy] = useState(false);

  // Filters
  const [invQuery, setInvQuery] = useState("");
  const [invStatus, setInvStatus] = useState("");
  const [payQuery, setPayQuery] = useState("");

  // Payment modal
  const [payInvoice, setPayInvoice] = useState<InvoiceRow | null>(null);
  const [payForm, setPayForm] = useState({ amount: "", method: "Cash", reference: "" });

  // Invoice create/edit modal
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceRow | null>(null);
  const [invoiceForm, setInvoiceForm] = useState({ studentId: "", title: "", amount: "", dueDate: "" });

  // Bulk generate modal
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkForm, setBulkForm] = useState({ classId: "", feePlanId: "" });

  // Fee plan modal
  const [planModal, setPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState({ name: "", classId: "", amount: "", term: defaultTerm, academicYear: defaultAcademicYear, dueDate: "" });

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = useState<{ type: "invoice" | "plan" | "payment"; id: string; label: string } | null>(null);

  const totalBilled = invoices.reduce((s, i) => s + i.amount, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
  const outstanding = Math.max(0, totalBilled - totalCollected);
  const overdue = invoices.filter((i) => i.status === "OVERDUE").reduce((s, i) => s + (i.amount - i.paidAmount), 0);

  const filteredInvoices = useMemo(() => {
    const q = invQuery.toLowerCase().trim();
    return invoices.filter((i) => {
      if (invStatus && i.status !== invStatus) return false;
      if (!q) return true;
      return `${fullName(i.student)} ${i.student.admissionNo} ${i.invoiceNo} ${i.title}`.toLowerCase().includes(q);
    });
  }, [invoices, invQuery, invStatus]);

  const filteredPayments = useMemo(() => {
    const q = payQuery.toLowerCase().trim();
    return payments.filter((p) => !q || `${fullName(p.student)} ${p.invoice.invoiceNo} ${p.method}`.toLowerCase().includes(q));
  }, [payments, payQuery]);

  function openPayment(inv: InvoiceRow) {
    setPayInvoice(inv);
    setPayForm({ amount: String(inv.amount - inv.paidAmount), method: "Cash", reference: "" });
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payInvoice) return;
    setBusy(true);
    try {
      await apiRequest("/api/payments", "POST", {
        invoiceId: payInvoice.id,
        amount: Number(payForm.amount),
        method: payForm.method,
        reference: payForm.reference,
      });
      toast.success("Payment recorded");
      setPayInvoice(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not record payment");
    } finally {
      setBusy(false);
    }
  }

  function openInvoiceCreate() {
    setEditingInvoice(null);
    setInvoiceForm({ studentId: "", title: "", amount: "", dueDate: "" });
    setInvoiceModal(true);
  }

  function openInvoiceEdit(inv: InvoiceRow) {
    setEditingInvoice(inv);
    setInvoiceForm({
      studentId: inv.studentId,
      title: inv.title,
      amount: String(inv.amount),
      dueDate: inv.dueDate,
    });
    setInvoiceModal(true);
  }

  async function submitInvoice(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...invoiceForm, amount: Number(invoiceForm.amount) };
      if (editingInvoice) {
        await apiRequest(`/api/invoices/${editingInvoice.id}`, "PATCH", {
          title: payload.title,
          amount: payload.amount,
          dueDate: payload.dueDate,
        });
        toast.success("Invoice updated");
      } else {
        await apiRequest("/api/invoices", "POST", payload);
        toast.success("Invoice created");
      }
      setInvoiceModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save invoice");
    } finally {
      setBusy(false);
    }
  }

  async function submitBulk(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ created: number }>("/api/invoices", "POST", { bulk: true, ...bulkForm });
      toast.success(`Generated ${res.created} new invoice${res.created === 1 ? "" : "s"}`);
      setBulkModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate invoices");
    } finally {
      setBusy(false);
    }
  }

  async function submitPlan(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest("/api/fee-plans", "POST", {
        ...planForm,
        classId: planForm.classId || null,
        amount: Number(planForm.amount),
      });
      toast.success("Fee plan created");
      setPlanModal(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create fee plan");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const endpoint =
        deleteTarget.type === "invoice"
          ? `/api/invoices/${deleteTarget.id}`
          : deleteTarget.type === "plan"
            ? `/api/fee-plans/${deleteTarget.id}`
            : `/api/payments?id=${deleteTarget.id}`;
      await apiRequest(endpoint, "DELETE");
      toast.success(`${deleteTarget.type === "plan" ? "Fee plan" : deleteTarget.type} removed`);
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
        title="Fees & Payments"
        subtitle="Manage fee plans, invoices, and payment collection"
        actions={
          canEdit && (
            <>
              <Button variant="secondary" onClick={() => setBulkModal(true)}><Receipt className="h-4 w-4" /> Bulk Generate</Button>
              <Button onClick={openInvoiceCreate}><Plus className="h-4 w-4" /> New Invoice</Button>
            </>
          )
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Billed" value={formatMoney(totalBilled, currency)} icon={Receipt} tone="brand" />
        <StatCard label="Collected" value={formatMoney(totalCollected, currency)} icon={Wallet} tone="emerald" />
        <StatCard label="Outstanding" value={formatMoney(outstanding, currency)} icon={CreditCard} tone="amber" />
        <StatCard label="Overdue" value={formatMoney(overdue, currency)} icon={Banknote} tone="rose" />
      </div>

      <div className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
        {[
          { key: "invoices", label: `Invoices (${invoices.length})` },
          { key: "plans", label: `Fee Plans (${feePlans.length})` },
          { key: "payments", label: `Payments (${payments.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* INVOICES */}
      {tab === "invoices" && (
        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
            <SearchBox value={invQuery} onChange={setInvQuery} placeholder="Search invoice, student..." className="flex-1" />
            <Select value={invStatus} onChange={(e) => setInvStatus(e.target.value)} className="sm:w-44">
              <option value="">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="PARTIAL">Partial</option>
              <option value="PENDING">Pending</option>
              <option value="OVERDUE">Overdue</option>
            </Select>
          </div>
          {filteredInvoices.length === 0 ? (
            <EmptyState icon={Receipt} title="No invoices found" description="Create an invoice or generate them in bulk for a class." />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Invoice</th>
                    <th className="table-th">Student</th>
                    <th className="table-th">Amount</th>
                    <th className="table-th">Paid</th>
                    <th className="table-th">Balance</th>
                    <th className="table-th">Due Date</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((i) => {
                    const balance = Math.max(0, i.amount - i.paidAmount);
                    return (
                      <tr key={i.id} className="hover:bg-slate-50/60">
                        <td className="table-td">
                          <p className="font-mono text-xs font-semibold text-slate-900">{i.invoiceNo}</p>
                          <p className="max-w-[180px] truncate text-xs text-slate-500">{i.title}</p>
                        </td>
                        <td className="table-td">
                          <p className="font-medium text-slate-900">{fullName(i.student)}</p>
                          <p className="text-xs text-slate-500">{i.student.admissionNo}</p>
                        </td>
                        <td className="table-td font-medium">{formatMoney(i.amount, currency)}</td>
                        <td className="table-td text-emerald-700">{formatMoney(i.paidAmount, currency)}</td>
                        <td className="table-td font-semibold text-slate-900">{formatMoney(balance, currency)}</td>
                        <td className="table-td text-slate-600">{formatDate(i.dueDate)}</td>
                        <td className="table-td"><Badge status={i.status} /></td>
                        <td className="table-td text-right">
                          {canEdit && (
                            <div className="inline-flex items-center gap-1">
                              {balance > 0 && (
                                <Button variant="secondary" onClick={() => openPayment(i)} className="px-2.5 py-1.5 text-xs">
                                  Pay
                                </Button>
                              )}
                              <button onClick={() => openInvoiceEdit(i)} className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600" title="Edit"><Pencil className="h-4 w-4" /></button>
                              {canDelete && (
                                <button onClick={() => setDeleteTarget({ type: "invoice", id: i.id, label: i.invoiceNo })} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 className="h-4 w-4" /></button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}

      {/* FEE PLANS */}
      {tab === "plans" && (
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-medium text-slate-700">Tuition & fee structures by class</p>
            {canEdit && <Button onClick={() => setPlanModal(true)}><Plus className="h-4 w-4" /> Add Fee Plan</Button>}
          </div>
          {feePlans.length === 0 ? (
            <EmptyState icon={Receipt} title="No fee plans" description="Define a fee plan to generate invoices." />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Plan Name</th>
                    <th className="table-th">Class</th>
                    <th className="table-th">Amount</th>
                    <th className="table-th">Term / Year</th>
                    <th className="table-th">Due Date</th>
                    <th className="table-th">Invoices</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {feePlans.map((p) => {
                    const cls = classes.find((c) => c.id === p.classId);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/60">
                        <td className="table-td font-semibold text-slate-900">{p.name}</td>
                        <td className="table-td">{cls ? `${cls.name} ${cls.section}` : "All classes"}</td>
                        <td className="table-td font-semibold">{formatMoney(p.amount, currency)}</td>
                        <td className="table-td text-slate-600">{p.term} · {p.academicYear}</td>
                        <td className="table-td">{formatDate(p.dueDate)}</td>
                        <td className="table-td">{p._count.invoices}</td>
                        <td className="table-td text-right">
                          {canEdit && (
                            <button onClick={() => setDeleteTarget({ type: "plan", id: p.id, label: p.name })} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}

      {/* PAYMENTS */}
      {tab === "payments" && (
        <Card>
          <div className="border-b border-slate-100 p-4">
            <SearchBox value={payQuery} onChange={setPayQuery} placeholder="Search payments by student, invoice or method..." />
          </div>
          {filteredPayments.length === 0 ? (
            <EmptyState icon={Wallet} title="No payments recorded" description="Record a payment from an invoice to see it here." />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <th className="table-th">Date</th>
                    <th className="table-th">Student</th>
                    <th className="table-th">Invoice</th>
                    <th className="table-th">Amount</th>
                    <th className="table-th">Method</th>
                    <th className="table-th">Received By</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="table-td text-slate-600">{formatDateTime(p.paidAt)}</td>
                      <td className="table-td font-medium text-slate-900">{fullName(p.student)}</td>
                      <td className="table-td font-mono text-xs text-slate-600">{p.invoice.invoiceNo}</td>
                      <td className="table-td font-semibold text-emerald-700">{formatMoney(p.amount, currency)}</td>
                      <td className="table-td">{p.method}</td>
                      <td className="table-td text-slate-600">{p.receivedBy?.name ?? "—"}</td>
                      <td className="table-td text-right">
                        {canEdit && (
                          <button onClick={() => setDeleteTarget({ type: "payment", id: p.id, label: `Payment of ${formatMoney(p.amount, currency)}` })} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Reverse payment"><Trash2 className="h-4 w-4" /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
          <div className="flex items-center gap-1.5 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            <Search className="h-3.5 w-3.5" /> Showing {filteredPayments.length} of {payments.length} payments
          </div>
        </Card>
      )}

      {/* Payment modal */}
      <Modal open={!!payInvoice} onClose={() => setPayInvoice(null)} title="Record Payment" size="sm">
        {payInvoice && (
          <form onSubmit={submitPayment} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-semibold text-slate-900">{fullName(payInvoice.student)}</p>
              <p className="text-xs text-slate-500">{payInvoice.invoiceNo} · {payInvoice.title}</p>
              <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
                <span className="text-slate-600">Outstanding balance</span>
                <span className="font-bold text-slate-900">{formatMoney(payInvoice.amount - payInvoice.paidAmount, currency)}</span>
              </div>
            </div>
            <Field label="Amount" required>
              <Input type="number" step="0.01" min="0.01" max={payInvoice.amount - payInvoice.paidAmount} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} required />
            </Field>
            <Field label="Payment Method">
              <Select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </Field>
            <Field label="Reference (optional)">
              <Input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="Receipt / transaction ID" />
            </Field>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setPayInvoice(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>Record Payment</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Invoice modal */}
      <Modal open={invoiceModal} onClose={() => setInvoiceModal(false)} title={editingInvoice ? "Edit Invoice" : "Create Invoice"}>
        <form onSubmit={submitInvoice} className="space-y-4">
          {!editingInvoice && (
            <Field label="Student" required>
              <Select value={invoiceForm.studentId} onChange={(e) => setInvoiceForm({ ...invoiceForm, studentId: e.target.value })} required>
                <option value="">Select a student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{fullName(s)} ({s.admissionNo})</option>)}
              </Select>
            </Field>
          )}
          <Field label="Title" required>
            <Input value={invoiceForm.title} onChange={(e) => setInvoiceForm({ ...invoiceForm, title: e.target.value })} placeholder="Term 1 Tuition" required />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Amount" required>
              <Input type="number" step="0.01" min="0" value={invoiceForm.amount} onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })} required />
            </Field>
            <Field label="Due Date">
              <Input type="date" value={invoiceForm.dueDate} onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setInvoiceModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>{editingInvoice ? "Save Changes" : "Create Invoice"}</Button>
          </div>
        </form>
      </Modal>

      {/* Bulk generate modal */}
      <Modal open={bulkModal} onClose={() => setBulkModal(false)} title="Generate Invoices in Bulk" size="sm">
        <form onSubmit={submitBulk} className="space-y-4">
          <p className="text-sm text-slate-600">Create an invoice for every active student in a class based on an existing fee plan. Existing invoices are skipped.</p>
          <Field label="Class" required>
            <Select value={bulkForm.classId} onChange={(e) => setBulkForm({ ...bulkForm, classId: e.target.value })} required>
              <option value="">Select class</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
            </Select>
          </Field>
          <Field label="Fee Plan" required>
            <Select value={bulkForm.feePlanId} onChange={(e) => setBulkForm({ ...bulkForm, feePlanId: e.target.value })} required>
              <option value="">Select fee plan</option>
              {feePlans.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.amount, currency)})</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setBulkModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Generate Invoices</Button>
          </div>
        </form>
      </Modal>

      {/* Fee plan modal */}
      <Modal open={planModal} onClose={() => setPlanModal(false)} title="Add Fee Plan">
        <form onSubmit={submitPlan} className="space-y-4">
          <Field label="Plan Name" required>
            <Input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Term 2 Tuition – Grade 10 A" required />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Class">
              <Select value={planForm.classId} onChange={(e) => setPlanForm({ ...planForm, classId: e.target.value })}>
                <option value="">All classes</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
              </Select>
            </Field>
            <Field label="Amount" required>
              <Input type="number" step="0.01" min="0" value={planForm.amount} onChange={(e) => setPlanForm({ ...planForm, amount: e.target.value })} required />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Term">
              <Select value={planForm.term} onChange={(e) => setPlanForm({ ...planForm, term: e.target.value })}>
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </Select>
            </Field>
            <Field label="Academic Year">
              <Input value={planForm.academicYear} onChange={(e) => setPlanForm({ ...planForm, academicYear: e.target.value })} />
            </Field>
            <Field label="Due Date">
              <Input type="date" value={planForm.dueDate} onChange={(e) => setPlanForm({ ...planForm, dueDate: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setPlanModal(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Create Fee Plan</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title={deleteTarget?.type === "payment" ? "Reverse payment?" : `Delete ${deleteTarget?.type ?? ""}?`}
        description={
          deleteTarget?.type === "payment"
            ? `This will reverse ${deleteTarget.label} and recalculate the invoice balance.`
            : `Are you sure you want to remove "${deleteTarget?.label ?? ""}"? This cannot be undone.`
        }
      />
    </>
  );
}
