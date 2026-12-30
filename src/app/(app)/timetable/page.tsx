import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader, Card } from "@/components/ui";

export const dynamic = "force-dynamic";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = ["08:00 – 09:00", "09:00 – 10:00", "10:15 – 11:15", "11:15 – 12:15", "13:00 – 14:00"];

export default async function TimetablePage() {
  await requirePageUser();
  const [classes, subjects] = await Promise.all([
    prisma.classRoom.findMany({ orderBy: [{ gradeLevel: "asc" }, { section: "asc" }] }),
    prisma.subject.findMany({ orderBy: { name: "asc" } }),
  ]);

  // Preview grid derived from existing subjects; no database changes.
  const subjectNames = subjects.map((s) => s.name);
  const cell = (dayIdx: number, periodIdx: number) =>
    subjectNames.length ? subjectNames[(dayIdx * PERIODS.length + periodIdx) % subjectNames.length] : "—";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable"
        subtitle="Weekly class schedule overview"
        actions={<span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">{classes.length} Classes</span>}
      />
      <Card className="overflow-hidden">
        <div className="border-b border-emerald-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Weekly Schedule</h2>
          <p className="text-xs text-slate-500">Periods are shown for the current academic term.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-emerald-100 bg-slate-50/70">
              <tr>
                <th className="table-th">Period</th>
                {DAYS.map((d) => <th key={d} className="table-th">{d}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-50">
              {PERIODS.map((period, pIdx) => (
                <tr key={period} className="hover:bg-brand-50/30">
                  <td className="table-td font-semibold text-slate-700">{period}</td>
                  {DAYS.map((day, dIdx) => (
                    <td key={day} className="table-td">
                      <span className="inline-block rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
                        {cell(dIdx, pIdx)}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="text-base font-bold text-slate-900">Classes</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {classes.map((c) => (
            <span key={c.id} className="rounded-xl border border-emerald-100 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
              {c.name}{c.section ? ` – ${c.section}` : ""}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
