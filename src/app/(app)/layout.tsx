import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ToastProvider } from "@/components/ui-client";
import { AppShell } from "@/components/shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(undefined, { allowStudent: true });
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  return (
    <ToastProvider>
      <AppShell
        user={{ id: user.id, name: user.name, email: user.email, role: user.role }}
        schoolName={settings?.schoolName ?? "Ilays Academy"}
        academicYear={settings?.academicYear ?? "2026-2027"}
      >
        {children}
      </AppShell>
    </ToastProvider>
  );
}
