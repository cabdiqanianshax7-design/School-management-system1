import Link from "next/link";
import {
  Users,
  UserCheck,
  School,
  CalendarCheck2,
  Wallet,
  ArrowUpRight,
  Plus,
  ClipboardCheck,
  Receipt,
  Activity,
  TrendingUp,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar, Badge, Card, StatCard } from "@/components/ui";
import { formatDateTime, formatMoney, fullName, labelify } from "@/lib/utils";
import { todayISO } from "@/lib/api";

export const dynamic = "force-dynamic";

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export default async function DashboardPage() {
  const user = await requirePageUser();
  const today = todayISO();
  const [settings, studentsCount, teachersCount, classesCount, todayAttendance, allDates, invoices, recentActivity, recentStudents, classes] =
    await Promise.all([
      prisma.settings.findUnique({ where: { id: 1 } }),
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.teacher.count({ where: { status: "ACTIVE" } }),
      prisma.classRoom.count(),
      prisma.attendanceRecord.findMany({ where: { date: today }, select: { status: true } }),
      prisma.attendanceRecord.findMany({ select: { date: true, status: true }, orderBy: { date: "desc" } }),
      prisma.invoice.findMany({ select: { amount: true, paidAmount: true, status: true } }),
      prisma.activityLog.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true } } },
      }),
      prisma.student.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { classRef: true },
      }),
      prisma.classRoom.findMany({
        include: { _count: { select: { students: true } }, classTeacher: { select: { name: true } } },
        orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
      }),
    ]);

  const currency = settings?.currency ?? "$";
  const todayPresent = todayAttendance.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
  const todayRate = pct(todayPresent, todayAttendance.length);

  // Attendance trend for last 7 recorded dates
  const dateMap = new Map<string, { total: number; present: number }>();
  for (const r of allDates) {
    const entry = dateMap.get(r.date) ?? { total: 0, present: 0 };
    entry.total++;
    if (r.status === "PRESENT" || r.status === "LATE") entry.present++;
    dateMap.set(r.date, entry);
  }
  const trend = [...dateMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([date, v]) => ({ date, rate: pct(v.present, v.total) }));

  const billed = invoices.reduce((s, i) => s + i.amount, 0);
  const collected = invoices.reduce((s, i) => s + i.paidAmount, 0);
  const outstanding = Math.max(0, billed - collected);
  const collectionRate = pct(collected, billed);

  const statusCounts = {
    PAID: invoices.filter((i) => i.status === "PAID").length,
    PARTIAL: invoices.filter((i) => i.status === "PARTIAL").length,
    PENDING: invoices.filter((i) => i.status === "PENDING").length,
    OVERDUE: invoices.filter((i) => i.status === "OVERDUE").length,
  };

  const canWriteFees = user.role === "ADMIN" || user.role === "ACCOUNTANT";
  const canWriteAdmin = user.role === "ADMIN";

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-brand-800 p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-300">
              {settings?.academicYear ?? "2026-2027"} · {settings?.currentTerm ?? "Term 1"}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Good to see you, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-slate-300">
              Here&apos;s what&apos;s happening at {settings?.schoolName ?? "Northbridge Academy"} today.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canWriteAdmin && (
              <Link
                href="/students?new=1"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-500"
              >
                <Plus className="h-4 w-4" /> Add Student
              </Link>
            )}
            <Link
              href="/attendance"
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-medium text-white hover:bg-white/20"
            >
              <ClipboardCheck className="h-4 w-4" /> Mark Attendance
            </Link>
            {canWriteFees && (
              <Link
                href="/fees"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-medium text-white hover:bg-white/20"
              >
                <Receipt className="h-4 w-4" /> Record Payment
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Students" value={studentsCount} icon={Users} tone="brand" hint="Enrolled this academic year" />
        <StatCard label="Teaching Staff" value={teachersCount} icon={UserCheck} tone="violet" hint="Active faculty members" />
        <StatCard label="Classes" value={classesCount} icon={School} tone="amber" hint="Across all grade levels" />
        <StatCard
          label="Attendance Today"
          value={`${todayRate}%`}
          icon={CalendarCheck2}
          tone={todayRate >= 85 ? "emerald" : "rose"}
          hint={todayAttendance.length ? `${todayPresent} of ${todayAttendance.length} present` : "Not marked yet today"}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Attendance Trend</h2>
              <p className="mt-0.5 text-xs text-slate-500">Daily attendance rate across the last 7 school days</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" /> Live
            </span>
          </div>
          {trend.length ? (
            <div className="mt-6 flex h-48 items-end gap-3">
              {trend.map((t) => (
                <div key={t.date} className="group flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">{t.rate}%</span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-brand-600 to-brand-400 transition-all group-hover:from-brand-700 group-hover:to-brand-500"
                      style={{ height: `${Math.max(8, t.rate)}%` }}
                      title={`${t.date}: ${t.rate}%`}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {new Date(`${t.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-slate-500">No attendance records yet.</p>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Fee Collection</h2>
            <Wallet className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-1 text-xs text-slate-500">Term 1 tuition overview</p>
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">{formatMoney(collected, currency)}</span>
              <span className="text-sm font-semibold text-brand-600">{collectionRate}%</span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${collectionRate}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>Collected</span>
              <span>of {formatMoney(billed, currency)} billed</span>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {(["PAID", "PARTIAL", "PENDING", "OVERDUE"] as const).map((s) => (
              <div key={s} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
                <p className="text-[11px] font-medium text-slate-500">{labelify(s)}</p>
                <p className="mt-0.5 text-lg font-semibold text-slate-900">{statusCounts[s]}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <span>Outstanding balance</span>
            <span className="font-semibold">{formatMoney(outstanding, currency)}</span>
          </div>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Classes & Enrollment</h2>
            <Link href="/classes" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-th">Class</th>
                  <th className="table-th">Class Teacher</th>
                  <th className="table-th">Students</th>
                  <th className="table-th">Capacity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="table-td font-medium text-slate-900">
                      {c.name} {c.section && `– ${c.section}`}
                    </td>
                    <td className="table-td">{c.classTeacher?.name ?? "Unassigned"}</td>
                    <td className="table-td">
                      <span className="inline-flex items-center gap-2">
                        <span className="font-semibold">{c._count.students}</span>
                        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                          <span
                            className="block h-full rounded-full bg-brand-500"
                            style={{ width: `${Math.min(100, Math.round((c._count.students / c.capacity) * 100))}%` }}
                          />
                        </span>
                      </span>
                    </td>
                    <td className="table-td text-slate-500">{c.capacity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <Activity className="h-4 w-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100">
            {recentActivity.map((log) => (
              <div key={log.id} className="flex gap-3 px-5 py-3.5">
                <Avatar name={log.user?.name ?? "System"} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">{log.user?.name ?? "System"}</span>{" "}
                    <span className="text-slate-500">{log.action.toLowerCase()}</span> {log.description}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(log.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recently admitted */}
      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Recently Admitted Students</h2>
          <Link href="/students" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
            All students <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5">
          {recentStudents.map((s) => (
            <Link key={s.id} href={`/students/${s.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50 sm:border-b sm:border-slate-100 lg:border-b-0 lg:border-r lg:last:border-r-0">
              <Avatar name={fullName(s)} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{fullName(s)}</p>
                <p className="truncate text-xs text-slate-500">{s.admissionNo} · {s.classRef ? `${s.classRef.name} ${s.classRef.section}` : "Unassigned"}</p>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
