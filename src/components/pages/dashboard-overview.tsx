"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCheck,
  School,
  CalendarCheck2,
  ArrowUpRight,
  UserPlus,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Trash2,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui";

export type RecentStudent = {
  id: string;
  admissionNo: string;
  name: string;
  className: string;
  gender: string;
  status: string;
};

const STATS = [
  { label: "Total Students", value: "248", change: "+12.5%", icon: Users, color: "bg-sky-100 text-sky-600" },
  { label: "Total Teachers", value: "18", change: "+8.2%", icon: UserCheck, color: "bg-violet-100 text-violet-600" },
  { label: "Total Classes", value: "12", change: "+4.0%", icon: School, color: "bg-amber-100 text-amber-600" },
  { label: "Attendance Today", value: "234", change: "+5.3%", icon: CalendarCheck2, color: "bg-brand-100 text-brand-600" },
];

const ENROLLMENT = [
  { month: "Dec 2024", newStudents: 18, totalStudents: 198 },
  { month: "Jan 2025", newStudents: 22, totalStudents: 210 },
  { month: "Feb 2025", newStudents: 19, totalStudents: 218 },
  { month: "Mar 2025", newStudents: 26, totalStudents: 229 },
  { month: "Apr 2025", newStudents: 24, totalStudents: 237 },
  { month: "May 2025", newStudents: 31, totalStudents: 248 },
];
const CHART_MAX = 280;

const GRADES = [
  { label: "Grade 7", value: 42, color: "#22c55e" },
  { label: "Grade 8", value: 44, color: "#0ea5e9" },
  { label: "Grade 9", value: 40, color: "#f59e0b" },
  { label: "Grade 10", value: 45, color: "#8b5cf6" },
  { label: "Grade 11", value: 38, color: "#ec4899" },
  { label: "Grade 12", value: 39, color: "#14b8a6" },
];
const TOTAL_STUDENTS = GRADES.reduce((sum, g) => sum + g.value, 0);

const ACTIVITIES = [
  { title: "New student registered", detail: "Amina Hassan joined Grade 10 A", time: "10 min ago", icon: UserPlus, color: "bg-brand-100 text-brand-600" },
  { title: "Attendance marked", detail: "Grade 9 B · 28 present", time: "45 min ago", icon: ClipboardCheck, color: "bg-sky-100 text-sky-600" },
  { title: "New teacher added", detail: "Sarah Bennett · Mathematics", time: "2 hours ago", icon: UserCheck, color: "bg-violet-100 text-violet-600" },
  { title: "Exam result updated", detail: "Term 1 Assessment published", time: "Yesterday", icon: BookOpen, color: "bg-amber-100 text-amber-600" },
  { title: "New class created", detail: "Grade 12 B · Capacity 30", time: "2 days ago", icon: School, color: "bg-rose-100 text-rose-600" },
];

const QUICK_ACTIONS = [
  { label: "Add Student", hint: "New admission", href: "/students?new=1", icon: UserPlus, bg: "from-brand-500 to-brand-600" },
  { label: "Add Teacher", hint: "Hire staff", href: "/teachers?new=1", icon: UserCheck, bg: "from-sky-500 to-sky-600" },
  { label: "Create Class", hint: "New section", href: "/classes?new=1", icon: School, bg: "from-amber-500 to-orange-500" },
  { label: "Mark Attendance", hint: "Daily register", href: "/attendance", icon: ClipboardCheck, bg: "from-violet-500 to-purple-600" },
];

const AVATAR_COLORS = [
  "from-emerald-400 to-teal-600",
  "from-sky-400 to-blue-600",
  "from-violet-400 to-purple-600",
  "from-amber-400 to-orange-600",
  "from-pink-400 to-rose-600",
];

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function CalendarCard() {
  const [viewDate, setViewDate] = useState(() => new Date(2025, 4, 1)); // May 2025
  const [selected, setSelected] = useState<string>("2025-05-14");

  const { cells, monthLabel } = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();
    const result: { day: number; iso: string; current: boolean }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevDays - i);
      result.push({ day: d.getDate(), iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, current: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      result.push({ day: d, iso: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`, current: true });
    }
    let next = 1;
    while (result.length % 7 !== 0 || result.length < 35) {
      const d = new Date(year, month + 1, next++);
      result.push({ day: d.getDate(), iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, current: false });
    }
    return {
      cells: result,
      monthLabel: viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    };
  }, [viewDate]);

  function shiftMonth(delta: number) {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));
  }

  return (
    <section className="rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-[0_4px_24px_rgba(6,78,59,0.06)]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">School Calendar</h2>
          <p className="text-xs text-slate-500">Important dates &amp; events</p>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => shiftMonth(-1)} aria-label="Previous month" className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[110px] text-center text-xs font-semibold text-slate-700">{monthLabel}</span>
          <button onClick={() => shiftMonth(1)} aria-label="Next month" className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c) => {
          const isSelected = c.iso === selected;
          return (
            <button
              key={c.iso}
              onClick={() => setSelected(c.iso)}
              className={`flex h-9 items-center justify-center rounded-xl text-xs font-medium transition-all ${
                isSelected
                  ? "bg-brand-500 font-bold text-white shadow-md shadow-brand-500/30"
                  : c.current
                    ? "text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                    : "text-slate-300"
              }`}
            >
              {c.day}
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
          <span className="text-slate-600">Selected date</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="text-slate-600">School events &amp; exams</span>
        </div>
      </div>
    </section>
  );
}

export function DashboardOverview({
  recentStudents,
  currentDate,
  schoolName,
}: {
  recentStudents: RecentStudent[];
  currentDate: string;
  schoolName: string;
}) {
  const [page, setPage] = useState(1);

  const circumference = 2 * Math.PI * 74;
  let offset = 0;
  const doughnutSegments = GRADES.map((g) => {
    const length = (g.value / TOTAL_STUDENTS) * circumference;
    const seg = { ...g, dasharray: `${length - 3} ${circumference - length + 3}`, dashoffset: -offset };
    offset += length;
    return seg;
  });

  return (
    <div className="space-y-6">
      {/* Welcome section */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Welcome back, Admin!</h1>
          <p className="mt-1 text-sm text-slate-500">Here&apos;s what&apos;s happening at your school today.</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-emerald-100 bg-white px-4 py-2.5 text-xs font-medium text-slate-600 shadow-sm sm:self-auto">
          <CalendarCheck2 className="h-4 w-4 text-brand-600" />
          {currentDate}
        </div>
      </div>

      {/* Statistics cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-[0_4px_24px_rgba(6,78,59,0.06)] transition-transform hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${s.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">
                  <ArrowUpRight className="h-3 w-3" /> {s.change}
                </span>
              </div>
              <p className="mt-4 text-[32px] font-bold leading-none tracking-tight text-slate-900">{s.value}</p>
              <p className="mt-2 text-sm font-medium text-slate-600">{s.label}</p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                <ArrowUpRight className="h-3 w-3 text-brand-500" /> vs last month
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Student Enrollment bar chart */}
        <section className="rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-[0_4px_24px_rgba(6,78,59,0.06)] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Student Enrollment</h2>
              <p className="text-xs text-slate-500">New admissions &amp; total students · Dec 2024 – May 2025</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-500" /> New Students</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand-800" /> Total Students</span>
            </div>
          </div>
          <div className="mt-6">
            <div className="relative flex h-[240px] gap-3">
              <div className="flex h-full flex-col justify-between pb-7 text-[10px] text-slate-400">
                {[280, 210, 140, 70, 0].map((n) => <span key={n}>{n}</span>)}
              </div>
              <div className="relative flex flex-1 items-end justify-around gap-2 border-b border-slate-200 pb-7">
                {[0, 25, 50, 75, 100].map((p) => (
                  <div key={p} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-100" style={{ bottom: `${p}%` }} />
                ))}
                {ENROLLMENT.map((m) => (
                  <div key={m.month} className="group relative z-10 flex h-full flex-1 items-end justify-center gap-1.5">
                    <div
                      title={`${m.month} · New Students: ${m.newStudents}`}
                      className="w-4 rounded-t-md bg-gradient-to-t from-brand-500 to-brand-400 transition-opacity group-hover:opacity-80 sm:w-6"
                      style={{ height: `${(m.newStudents / CHART_MAX) * 100}%` }}
                    />
                    <div
                      title={`${m.month} · Total Students: ${m.totalStudents}`}
                      className="w-4 rounded-t-md bg-gradient-to-t from-brand-900 to-brand-700 transition-opacity group-hover:opacity-80 sm:w-6"
                      style={{ height: `${(m.totalStudents / CHART_MAX) * 100}%` }}
                    />
                    <span className="absolute -bottom-6 whitespace-nowrap text-[10.5px] font-medium text-slate-500">{m.month}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Students by Class doughnut chart */}
        <section className="rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-[0_4px_24px_rgba(6,78,59,0.06)]">
          <h2 className="text-base font-bold text-slate-900">Students by Class</h2>
          <p className="text-xs text-slate-500">Distribution across Grade 7 – Grade 12</p>
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
            <div className="relative h-[180px] w-[180px] shrink-0">
              <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
                <circle cx="90" cy="90" r="74" fill="none" stroke="#f1f5f9" strokeWidth="24" />
                {doughnutSegments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="90"
                    cy="90"
                    r="74"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="24"
                    strokeDasharray={seg.dasharray}
                    strokeDashoffset={seg.dashoffset}
                    className="transition-all hover:opacity-85"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">{TOTAL_STUDENTS}</span>
                <span className="text-[10.5px] font-medium text-slate-500">Total Students</span>
              </div>
            </div>
            <div className="w-full flex-1 space-y-2">
              {GRADES.map((g) => (
                <div key={g.label} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-600">
                    <i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: g.color }} /> {g.label}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {g.value} <span className="ml-1 font-normal text-slate-400">({Math.round((g.value / TOTAL_STUDENTS) * 100)}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Students table + Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-emerald-100/80 bg-white shadow-[0_4px_24px_rgba(6,78,59,0.06)] lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Students</h2>
              <p className="text-xs text-slate-500">Latest student admissions</p>
            </div>
            <Link href="/students" className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th w-12">#</th>
                  <th className="table-th">Photo</th>
                  <th className="table-th">Name</th>
                  <th className="table-th">Class</th>
                  <th className="table-th">Gender</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentStudents.map((s, i) => (
                  <tr key={s.id} className="hover:bg-brand-50/30">
                    <td className="table-td text-slate-400">{i + 1}</td>
                    <td className="table-td">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white shadow-sm ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                        {initials(s.name)}
                      </span>
                    </td>
                    <td className="table-td">
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="text-[11px] text-slate-400">{s.admissionNo}</p>
                    </td>
                    <td className="table-td">{s.className}</td>
                    <td className="table-td text-slate-600">{s.gender}</td>
                    <td className="table-td"><Badge status={s.status} /></td>
                    <td className="table-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`/students/${s.id}`} title="View" className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-700">
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link href={`/students?edit=${s.id}`} title="Edit" className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600">
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <Link href={`/students?delete=${s.id}`} title="Delete" className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>Showing 1 to {recentStudents.length} of {recentStudents.length} students</span>
            <div className="flex items-center gap-1">
              <button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40">
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button className="rounded-lg bg-brand-500 px-3 py-1 font-semibold text-white">{page}</button>
              <button disabled className="rounded-lg border border-slate-200 px-2.5 py-1 opacity-40">
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Recent Activities */}
        <section className="rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-[0_4px_24px_rgba(6,78,59,0.06)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
              <p className="text-xs text-slate-500">Latest school updates</p>
            </div>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-semibold text-brand-700">Live</span>
          </div>
          <div className="mt-5 space-y-4">
            {ACTIVITIES.map((a) => {
              const Icon = a.icon;
              return (
                <div key={a.title} className="flex items-start gap-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${a.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900">{a.title}</p>
                    <p className="truncate text-[11px] text-slate-500">{a.detail}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{a.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Quick Actions + School Calendar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-emerald-100/80 bg-white p-5 shadow-[0_4px_24px_rgba(6,78,59,0.06)] lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
          <p className="text-xs text-slate-500">Common tasks at your fingertips</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {QUICK_ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.label}
                  href={a.href}
                  className={`group flex flex-col justify-between rounded-2xl bg-gradient-to-br ${a.bg} p-4 text-white shadow-md transition-transform hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Plus className="h-4 w-4 opacity-70 transition-transform group-hover:rotate-90" />
                  </div>
                  <div className="mt-5">
                    <p className="text-sm font-bold">{a.label}</p>
                    <p className="text-[11px] text-white/80">{a.hint}</p>
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-100 bg-brand-50/60 px-4 py-3">
            <GraduationCap className="h-5 w-5 shrink-0 text-brand-700" />
            <p className="text-xs text-brand-900">
              <strong>{schoolName}</strong> · Academic overview for the current term. All figures in this overview are updated regularly.
            </p>
          </div>
        </section>

        <CalendarCard />
      </div>
    </div>
  );
}
