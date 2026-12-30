"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  School,
  CalendarCheck2,
  ClipboardList,
  CalendarDays,
  FileBarChart2,
  Wallet,
  Settings,
  GraduationCap,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Search,
  Bell,
  UserRound,
} from "lucide-react";
import { Avatar } from "./ui";
import { apiRequest, useToast } from "./ui-client";
import { ROLE_LABELS } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; roles?: string[] };

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: Users },
  { href: "/teachers", label: "Teachers", icon: UserCheck },
  { href: "/classes", label: "Classes", icon: School },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck2 },
  { href: "/exams", label: "Exams", icon: ClipboardList },
  { href: "/timetable", label: "Timetable", icon: CalendarDays },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/fees", label: "Fees & Payments", icon: Wallet, roles: ["ADMIN", "ACCOUNTANT"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["ADMIN"] },
];

const STUDENT_NAV: NavItem[] = [
  { href: "/my-results", label: "My Results", icon: ClipboardList },
];

const NOTIFICATIONS = [
  { title: "New student registered", time: "10 min ago", tone: "bg-emerald-100 text-emerald-700" },
  { title: "Attendance marked for Grade 10", time: "45 min ago", tone: "bg-sky-100 text-sky-700" },
  { title: "Exam results updated", time: "2 hours ago", tone: "bg-amber-100 text-amber-700" },
];

function SidebarWaves() {
  return (
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full"
      viewBox="0 0 260 260"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M0,150 C70,100 140,210 260,130 L260,260 L0,260 Z" fill="#0f5c43" opacity="0.55" />
      <path d="M0,185 C90,130 160,235 260,170 L260,260 L0,260 Z" fill="#147252" opacity="0.55" />
      <path d="M0,220 C80,185 170,255 260,205 L260,260 L0,260 Z" fill="#1b8a62" opacity="0.45" />
    </svg>
  );
}

export function AppShell({
  user,
  schoolName,
  academicYear,
  children,
}: {
  user: { id: string; name: string; email: string; role: string };
  schoolName: string;
  academicYear: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isStudent = user.role === "STUDENT";
  const visibleItems = isStudent
    ? STUDENT_NAV
    : NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(user.role));
  const matchedItems = search.trim()
    ? visibleItems.filter((i) => i.label.toLowerCase().includes(search.trim().toLowerCase()))
    : [];

  const activeLabel =
    visibleItems.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))?.label ??
    (isStudent ? "My Results" : "Dashboard");

  async function logout() {
    setLoggingOut(true);
    try {
      await apiRequest("/api/auth/logout", "POST");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
      setLoggingOut(false);
    }
  }

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#063a2a] via-[#074633] to-[#052f23] text-emerald-50">
      <SidebarWaves />
      <div className="relative z-10 flex h-20 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-emerald-950/40">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold leading-tight text-white">School Management System</p>
          <p className="mt-0.5 truncate text-[10.5px] text-emerald-200/80">Smart Education. Better Future.</p>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="relative z-10 flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {visibleItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={item.label}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-brand-500 text-white shadow-lg shadow-brand-950/30"
                  : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-white" : "text-emerald-300"}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="relative z-10 border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5">
          <Avatar name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user.name}</p>
            <p className="truncate text-[10.5px] text-emerald-200/80">{ROLE_LABELS[user.role] ?? user.role}</p>
          </div>
          <button
            onClick={logout}
            disabled={loggingOut}
            title="Logout"
            aria-label="Logout"
            className="rounded-lg p-1.5 text-emerald-100 hover:bg-rose-500/80 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f8f5]">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block ${
          collapsed ? "w-[80px]" : "w-[260px]"
        }`}
      >
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-emerald-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[260px] shadow-2xl">{sidebar}</aside>
        </div>
      )}

      {/* Main column */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${
          collapsed ? "lg:pl-[80px]" : "lg:pl-[260px]"
        }`}
      >
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between gap-4 border-b border-emerald-100 bg-white px-4 shadow-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (window.innerWidth < 1024) setMobileOpen(true);
                else setCollapsed((v) => !v);
              }}
              className="rounded-lg p-2 text-slate-600 hover:bg-emerald-50 hover:text-brand-700"
              aria-label="Toggle menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {!isStudent && (
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matchedItems[0]) {
                    router.push(matchedItems[0].href);
                    setSearch("");
                  }
                }}
                placeholder="Search students, teachers, classes..."
                className="w-72 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 xl:w-80"
              />
              {search.trim() && (
                <div className="absolute left-0 top-full z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {matchedItems.length ? (
                    matchedItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.href}
                          onClick={() => {
                            router.push(item.href);
                            setSearch("");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-emerald-50"
                        >
                          <Icon className="h-4 w-4 text-brand-600" /> {item.label}
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-3 py-2 text-xs text-slate-500">No matching page</p>
                  )}
                </div>
              )}
            </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isStudent && (
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenu(false);
                }}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-slate-600 hover:bg-emerald-50 hover:text-brand-700"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  3
                </span>
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                    <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Notifications</p>
                    {NOTIFICATIONS.map((n) => (
                      <div key={n.title} className="flex items-start gap-3 rounded-lg px-3 py-2 hover:bg-slate-50">
                        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.tone.split(" ")[0]}`} />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-800">{n.title}</p>
                          <p className="text-[10.5px] text-slate-400">{n.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            )}

            <div className="relative">
              <button
                onClick={() => {
                  setUserMenu((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl p-1 pr-2 text-left hover:bg-emerald-50"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold text-slate-900">{user.name}</p>
                  <p className="text-[10.5px] text-slate-500">{ROLE_LABELS[user.role] ?? user.role}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
              {userMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenu(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <span className="mt-1.5 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                        {ROLE_LABELS[user.role] ?? user.role}
                      </span>
                    </div>
                    <button
                      onClick={logout}
                      disabled={loggingOut}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      {loggingOut ? "Signing out..." : "Sign out"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
