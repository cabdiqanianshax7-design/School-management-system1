import { redirect } from "next/navigation";
import { GraduationCap, Users, CalendarCheck2, Wallet, BarChart3 } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LoginForm } from "@/components/login-form";
import { ToastProvider } from "@/components/ui-client";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user?.active) redirect("/dashboard");

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const schoolName = settings?.schoolName ?? "Northbridge Academy";
  const tagline = settings?.tagline ?? "Excellence in Learning";

  const highlights = [
    { icon: Users, text: "Student & staff records in one place" },
    { icon: CalendarCheck2, text: "Fast daily attendance & exam results" },
    { icon: Wallet, text: "Fee plans, invoices & payment tracking" },
    { icon: BarChart3, text: "Real-time insights for school leadership" },
  ];

  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        {/* Brand panel */}
        <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 shadow-lg">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold">{schoolName}</p>
              <p className="text-xs text-slate-400">{tagline}</p>
            </div>
          </div>
          <div className="relative max-w-md">
            <h2 className="text-4xl font-bold leading-tight tracking-tight">
              Everything your school needs, beautifully organized.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              A unified platform for administrators, teachers, and finance staff to run daily operations with clarity
              and confidence.
            </p>
            <div className="mt-8 space-y-3">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.text} className="flex items-center gap-3 text-sm text-slate-200">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-brand-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    {item.text}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} {schoolName}. All rights reserved.</p>
        </div>

        {/* Form panel */}
        <div className="flex flex-1 items-center justify-center bg-white px-6 py-12">
          <LoginForm />
        </div>
      </div>
    </ToastProvider>
  );
}
