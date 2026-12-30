import { ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { classNameOf, formatDate, formatMoney, fullName, gradeForMarks } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Column = { key: string; label: string; align?: "right" | "center"; badge?: boolean };
type ReportPayload = {
  type: string;
  title: string;
  subtitle: string;
  columns: Column[];
  rows: Record<string, string | number>[];
  summary: { label: string; value: string }[];
  generatedAt: string;
  school: {
    name: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    academicYear: string;
    currentTerm: string;
    currency: string;
  };
};

export const GET = withAuth(async (_user, request) => {
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "students";
  const classId = url.searchParams.get("classId") || undefined;
  const status = url.searchParams.get("status") || undefined;
  const examId = url.searchParams.get("examId") || undefined;
  const from = url.searchParams.get("from") || undefined;
  const to = url.searchParams.get("to") || undefined;

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const school = {
    name: settings?.schoolName ?? "Northbridge Academy",
    tagline: settings?.tagline ?? "Excellence in Learning",
    address: settings?.address ?? "",
    phone: settings?.phone ?? "",
    email: settings?.email ?? "",
    academicYear: settings?.academicYear ?? "2026-2027",
    currentTerm: settings?.currentTerm ?? "Term 1",
    currency: settings?.currency ?? "$",
  };

  const base: Omit<ReportPayload, "type" | "title" | "subtitle" | "columns" | "rows" | "summary"> = {
    generatedAt: formatDate(new Date()),
    school,
  };

  if (type === "students") {
    const [students, attendanceGroups, invoiceGroups] = await Promise.all([
      prisma.student.findMany({
        where: { ...(classId ? { classId } : {}), ...(status ? { status } : {}) },
        include: { classRef: true },
        orderBy: [{ classRef: { gradeLevel: "asc" } }, { lastName: "asc" }, { firstName: "asc" }],
      }),
      prisma.attendanceRecord.groupBy({ by: ["studentId"], _count: { _all: true } }),
      prisma.invoice.groupBy({ by: ["studentId"], _sum: { amount: true, paidAmount: true } }),
    ]);
    const attMap = new Map(attendanceGroups.map((g) => [g.studentId, g._count._all]));
    const invMap = new Map(invoiceGroups.map((g) => [g.studentId, g._sum]));
    const rows = students.map((s) => {
      const inv = invMap.get(s.id);
      const billed = inv?.amount ?? 0;
      const paid = inv?.paidAmount ?? 0;
      return {
        admissionNo: s.admissionNo,
        name: fullName(s),
        class: s.classRef ? classNameOf(s.classRef.name, s.classRef.section) : "Unassigned",
        gender: s.gender,
        guardian: s.guardianName,
        phone: s.guardianPhone,
        attendance: attMap.get(s.id) ?? 0,
        balance: formatMoney(Math.max(0, billed - paid), school.currency),
        status: s.status,
      };
    });
    const active = students.filter((s) => s.status === "ACTIVE").length;
    return ok<ReportPayload>({
      ...base,
      type,
      title: "Student Directory",
      subtitle: `${students.length} students · ${school.academicYear}`,
      columns: [
        { key: "admissionNo", label: "Admission No." },
        { key: "name", label: "Student" },
        { key: "class", label: "Class" },
        { key: "gender", label: "Gender" },
        { key: "guardian", label: "Guardian" },
        { key: "phone", label: "Phone" },
        { key: "attendance", label: "Att. Records", align: "right" },
        { key: "balance", label: "Fee Balance", align: "right" },
        { key: "status", label: "Status", badge: true },
      ],
      rows,
      summary: [
        { label: "Total Students", value: String(students.length) },
        { label: "Active", value: String(active) },
        { label: "Female", value: String(students.filter((s) => s.gender === "Female").length) },
        { label: "Male", value: String(students.filter((s) => s.gender === "Male").length) },
      ],
    });
  }

  if (type === "attendance") {
    const records = await prisma.attendanceRecord.findMany({
      where: {
        ...(classId ? { classId } : {}),
        ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
      },
      include: { student: { select: { firstName: true, lastName: true, admissionNo: true } }, classRef: true },
      orderBy: { date: "desc" },
    });
    const grouped = new Map<
      string,
      { name: string; admissionNo: string; class: string; total: number; present: number; absent: number; late: number; excused: number }
    >();
    for (const r of records) {
      const entry = grouped.get(r.studentId) ?? {
        name: fullName(r.student),
        admissionNo: r.student.admissionNo,
        class: r.classRef ? classNameOf(r.classRef.name, r.classRef.section) : "—",
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
      };
      entry.total++;
      if (r.status === "PRESENT") entry.present++;
      else if (r.status === "ABSENT") entry.absent++;
      else if (r.status === "LATE") entry.late++;
      else if (r.status === "EXCUSED") entry.excused++;
      grouped.set(r.studentId, entry);
    }
    const rows = [...grouped.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((v) => ({
        admissionNo: v.admissionNo,
        name: v.name,
        class: v.class,
        total: v.total,
        present: v.present,
        absent: v.absent,
        late: v.late,
        excused: v.excused,
        rate: `${v.total ? Math.round(((v.present + v.late) / v.total) * 100) : 0}%`,
      }));
    const totalPresent = records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
    return ok<ReportPayload>({
      ...base,
      type,
      title: "Attendance Summary",
      subtitle: from || to ? `${from ?? "Beginning"} to ${to ?? "Today"}` : "All recorded attendance",
      columns: [
        { key: "admissionNo", label: "Admission No." },
        { key: "name", label: "Student" },
        { key: "class", label: "Class" },
        { key: "total", label: "Total", align: "right" },
        { key: "present", label: "Present", align: "right" },
        { key: "absent", label: "Absent", align: "right" },
        { key: "late", label: "Late", align: "right" },
        { key: "excused", label: "Excused", align: "right" },
        { key: "rate", label: "Rate", align: "right" },
      ],
      rows,
      summary: [
        { label: "Total Marks", value: String(records.length) },
        { label: "Present / Late", value: String(totalPresent) },
        { label: "Absent", value: String(records.filter((r) => r.status === "ABSENT").length) },
        { label: "Overall Rate", value: `${records.length ? Math.round((totalPresent / records.length) * 100) : 0}%` },
      ],
    });
  }

  if (type === "exams") {
    const exams = await prisma.exam.findMany({ orderBy: { date: "desc" }, take: 50 });
    const selected = examId ? exams.find((e) => e.id === examId) ?? exams[0] : exams[0];
    if (!selected) {
      return ok<ReportPayload>({
        ...base,
        type,
        title: "Exam Performance",
        subtitle: "No examinations recorded yet",
        columns: [],
        rows: [],
        summary: [],
      });
    }
    const effectiveClassId = classId || selected.classId || undefined;
    const results = await prisma.result.findMany({
      where: { examId: selected.id },
      include: { subject: true, student: true },
    });
    const [students, subjects] = await Promise.all([
      prisma.student.findMany({
        where: {
          ...(effectiveClassId ? { classId: effectiveClassId } : {}),
          ...(!effectiveClassId && results.length ? { id: { in: [...new Set(results.map((r) => r.studentId))] } } : {}),
        },
        include: { classRef: true },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      }),
      prisma.subject.findMany({
        where: effectiveClassId ? { classId: effectiveClassId } : {},
        orderBy: { code: "asc" },
      }),
    ]);
    const marksByStudent = new Map<string, Map<string, number>>();
    for (const r of results) {
      const studentMarks = marksByStudent.get(r.studentId) ?? new Map<string, number>();
      studentMarks.set(r.subject.name, r.marks);
      marksByStudent.set(r.studentId, studentMarks);
    }
    const subjectNames = [...new Set([
      ...results.map((r) => r.subject.name),
      ...(results.length === 0 ? subjects.map((s) => s.name) : []),
    ])].sort();
    const maxTotal = subjectNames.length * selected.maxMarks;
    const rows = students.map((s) => {
      const row: Record<string, string | number> = {
        admissionNo: s.admissionNo,
        name: fullName(s),
        class: s.classRef ? classNameOf(s.classRef.name, s.classRef.section) : "Unassigned",
      };
      const studentMarks = marksByStudent.get(s.id);
      let total = 0;
      let count = 0;
      for (const name of subjectNames) {
        const marks = studentMarks?.get(name);
        if (marks !== undefined) {
          total += marks;
          count++;
          row[name] = marks;
        } else {
          row[name] = "—";
        }
      }
      const pct = count * selected.maxMarks > 0 ? Math.round((total / (count * selected.maxMarks)) * 100) : 0;
      row.total = total;
      row.percentage = `${pct}%`;
      row.grade = gradeForMarks(pct);
      return row;
    });
    const percentages = rows.map((r) => Number(String(r.percentage).replace("%", "")));
    return ok<ReportPayload>({
      ...base,
      type,
      title: "Exam Results Report",
      subtitle: `${selected.name} · ${selected.term} ${selected.academicYear}`,
      columns: [
        { key: "admissionNo", label: "Admission No." },
        { key: "name", label: "Student" },
        { key: "class", label: "Class" },
        ...subjectNames.map((name) => ({ key: name, label: name, align: "right" as const })),
        { key: "total", label: `Total / ${maxTotal}`, align: "right" },
        { key: "percentage", label: "Percent", align: "right" },
        { key: "grade", label: "Grade", align: "center" },
      ],
      rows,
      summary: [
        { label: "Students", value: String(rows.length) },
        { label: "Subjects", value: String(subjectNames.length) },
        { label: "Average", value: `${percentages.length ? Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length) : 0}%` },
        { label: "Max Marks / Subject", value: String(selected.maxMarks) },
      ],
    });
  }

  if (type === "fees") {
    const invoices = await prisma.invoice.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(from || to ? { createdAt: { ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}), ...(to ? { lte: new Date(`${to}T23:59:59`) } : {}) } } : {}),
        ...(classId ? { student: { classId } } : {}),
      },
      include: { student: { include: { classRef: true } } },
      orderBy: { createdAt: "desc" },
    });
    const billed = invoices.reduce((s, i) => s + i.amount, 0);
    const paid = invoices.reduce((s, i) => s + i.paidAmount, 0);
    return ok<ReportPayload>({
      ...base,
      type,
      title: "Fee Collection Report",
      subtitle: `${invoices.length} invoices · ${school.academicYear}`,
      columns: [
        { key: "invoiceNo", label: "Invoice" },
        { key: "student", label: "Student" },
        { key: "class", label: "Class" },
        { key: "title", label: "Description" },
        { key: "amount", label: "Billed", align: "right" },
        { key: "paidAmount", label: "Paid", align: "right" },
        { key: "balance", label: "Balance", align: "right" },
        { key: "dueDate", label: "Due Date" },
        { key: "status", label: "Status", badge: true },
      ],
      rows: invoices.map((i) => ({
        invoiceNo: i.invoiceNo,
        student: fullName(i.student),
        class: i.student.classRef ? classNameOf(i.student.classRef.name, i.student.classRef.section) : "Unassigned",
        title: i.title,
        amount: formatMoney(i.amount, school.currency),
        paidAmount: formatMoney(i.paidAmount, school.currency),
        balance: formatMoney(Math.max(0, i.amount - i.paidAmount), school.currency),
        dueDate: formatDate(i.dueDate),
        status: i.status,
      })),
      summary: [
        { label: "Total Billed", value: formatMoney(billed, school.currency) },
        { label: "Collected", value: formatMoney(paid, school.currency) },
        { label: "Outstanding", value: formatMoney(Math.max(0, billed - paid), school.currency) },
        { label: "Collection Rate", value: `${billed ? Math.round((paid / billed) * 100) : 0}%` },
      ],
    });
  }

  // teachers
  const [teachers, classes, subjects] = await Promise.all([
    prisma.teacher.findMany({ where: status ? { status } : {}, orderBy: { name: "asc" } }),
    prisma.classRoom.findMany({ select: { id: true, name: true, section: true, classTeacherId: true } }),
    prisma.subject.findMany({ select: { id: true, teacherId: true } }),
  ]);
  const rows = teachers.map((t) => ({
    employeeCode: t.employeeCode,
    name: t.name,
    email: t.email,
    phone: t.phone || "—",
    specialization: t.specialization,
    classes: classes
      .filter((c) => c.classTeacherId === t.id)
      .map((c) => classNameOf(c.name, c.section))
      .join(", ") || "—",
    subjects: subjects.filter((s) => s.teacherId === t.id).length,
    status: t.status,
  }));
  return ok<ReportPayload>({
    ...base,
    type: "teachers",
    title: "Staff Directory",
    subtitle: `${teachers.length} faculty members · ${school.academicYear}`,
    columns: [
      { key: "employeeCode", label: "Employee Code" },
      { key: "name", label: "Teacher" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      { key: "specialization", label: "Specialization" },
      { key: "classes", label: "Class Teacher" },
      { key: "subjects", label: "Subjects", align: "right" },
      { key: "status", label: "Status", badge: true },
    ],
    rows,
    summary: [
      { label: "Total Staff", value: String(teachers.length) },
      { label: "Active", value: String(teachers.filter((t) => t.status === "ACTIVE").length) },
      { label: "On Leave", value: String(teachers.filter((t) => t.status === "ON_LEAVE").length) },
      { label: "Class Assignments", value: String(classes.filter((c) => c.classTeacherId).length) },
    ],
  });
});
