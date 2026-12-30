export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatMoney(amount: number, currency = "$"): string {
  return `${currency}${Number(amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value?: string | Date | null): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value.includes("T") ? value : `${value}T00:00:00`) : value;
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function gradeForMarks(marks: number, maxMarks = 100): string {
  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
  if (pct >= 90) return "A";
  if (pct >= 80) return "B";
  if (pct >= 70) return "C";
  if (pct >= 60) return "D";
  if (pct >= 50) return "E";
  return "F";
}

export function gradeColor(grade: string): string {
  const map: Record<string, string> = {
    A: "bg-emerald-50 text-emerald-700 border-emerald-200",
    B: "bg-blue-50 text-blue-700 border-blue-200",
    C: "bg-indigo-50 text-indigo-700 border-indigo-200",
    D: "bg-amber-50 text-amber-700 border-amber-200",
    E: "bg-orange-50 text-orange-700 border-orange-200",
    F: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return map[grade] ?? "bg-slate-50 text-slate-700 border-slate-200";
}

export function statusTone(status: string): string {
  const s = status.toUpperCase();
  if (["ACTIVE", "PAID", "PRESENT", "APPROVED"].includes(s))
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (["PENDING", "LATE", "PARTIAL", "ON_LEAVE"].includes(s))
    return "bg-amber-50 text-amber-700 border-amber-200";
  if (["ABSENT", "OVERDUE", "INACTIVE", "F"].includes(s))
    return "bg-rose-50 text-rose-700 border-rose-200";
  if (["EXCUSED", "GRADUATED"].includes(s)) return "bg-slate-100 text-slate-600 border-slate-200";
  return "bg-blue-50 text-blue-700 border-blue-200";
}

export function labelify(value: string): string {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function classNameOf(name: string, section: string): string {
  return section ? `${name} – ${section}` : name;
}

export function fullName(student: { firstName: string; lastName: string }): string {
  return `${student.firstName} ${student.lastName}`.trim();
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrator",
  TEACHER: "Teacher",
  ACCOUNTANT: "Accountant",
  STUDENT: "Student",
};
