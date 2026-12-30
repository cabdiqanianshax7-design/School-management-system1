import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

let seed = 42;
function rand(): number {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

const FIRST_NAMES = [
  "Amina", "Daniel", "Fatima", "Lucas", "Hassan", "Grace", "Omar", "Maya",
  "Ibrahim", "Sophia", "Maryam", "Ethan", "Zainab", "Noah", "Aisha", "Liam",
  "Khadija", "Oliver", "Sara", "Mohamed", "Chloe", "Yusuf", "Hannah", "Adam",
  "Layla", "Henry", "Nadia", "Jack", "Rania", "Leo", "Samira", "Mason",
  "Halima", "Elijah", "Sahra", "Benjamin",
];
const LAST_NAMES = [
  "Hassan", "Muller", "Ali", "Bennett", "Farah", "Keller", "Omar", "Patel",
  "Abdi", "Rivera", "Nur", "Carter", "Haddad", "Brooks", "Dahir", "Reed",
  "Khan", "Foster", "Said", "Morales", "Sharma", "Ismail", "Walsh", "Jama",
  "Turner", "Ahmed", "Price", "Garcia", "Kadir", "Morgan",
];
const GUARDIANS = ["Mohamed Ali", "Amina Hassan", "Peter Bennett", "Farah Omar", "David Carter", "Nadia Said", "Hassan Abdi", "Grace Muller"];
const SUBJECTS = [
  { name: "Mathematics", code: "MATH" },
  { name: "English Language", code: "ENG" },
  { name: "Integrated Science", code: "SCI" },
  { name: "History & Civics", code: "HIST" },
  { name: "Computer Science", code: "CS" },
];

async function main() {
  console.log("Seeding database...");
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.feePlan.deleteMany();
  await prisma.result.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.student.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.classRoom.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.settings.deleteMany();

  await prisma.settings.create({
    data: {
      id: 1,
      schoolName: "Ilays Academy",
      tagline: "Excellence in Learning",
      address: "12 Maple Avenue, Springfield",
      phone: "+1 (555) 201-4400",
      email: "office@ilays.edu",
      academicYear: "2026-2027",
      currentTerm: "Term 1",
      currency: "$",
    },
  });

  const admin = await prisma.user.create({
    data: {
      name: "Alex Morgan",
      email: "admin@school.edu",
      passwordHash: hashPassword("Admin@123"),
      role: "ADMIN",
    },
  });
  const teacherUser = await prisma.user.create({
    data: {
      name: "Sarah Bennett",
      email: "teacher@school.edu",
      passwordHash: hashPassword("Teacher@123"),
      role: "TEACHER",
    },
  });
  const accountant = await prisma.user.create({
    data: {
      name: "David Brooks",
      email: "accountant@school.edu",
      passwordHash: hashPassword("Accountant@123"),
      role: "ACCOUNTANT",
    },
  });

  const teacherSpecs = [
    { employeeCode: "TCH-1001", name: "Sarah Bennett", email: "s.bennett@ilays.edu", specialization: "Mathematics", phone: "+1 (555) 201-4411", userId: teacherUser.id },
    { employeeCode: "TCH-1002", name: "James Carter", email: "j.carter@ilays.edu", specialization: "English Literature", phone: "+1 (555) 201-4412" },
    { employeeCode: "TCH-1003", name: "Amina Yusuf", email: "a.yusuf@ilays.edu", specialization: "Biology & Chemistry", phone: "+1 (555) 201-4413" },
    { employeeCode: "TCH-1004", name: "Robert Keller", email: "r.keller@ilays.edu", specialization: "History & Civics", phone: "+1 (555) 201-4414" },
    { employeeCode: "TCH-1005", name: "Priya Sharma", email: "p.sharma@ilays.edu", specialization: "Computer Science", phone: "+1 (555) 201-4415" },
    { employeeCode: "TCH-1006", name: "Hassan Abdi", email: "h.abdi@ilays.edu", specialization: "Physics", phone: "+1 (555) 201-4416" },
    { employeeCode: "TCH-1007", name: "Emily Walsh", email: "e.walsh@ilays.edu", specialization: "Early Years", phone: "+1 (555) 201-4417", status: "ON_LEAVE" },
    { employeeCode: "TCH-1008", name: "Grace Rivera", email: "g.rivera@ilays.edu", specialization: "Art & Design", phone: "+1 (555) 201-4418" },
  ];
  const teachers = [];
  for (const t of teacherSpecs) {
    teachers.push(await prisma.teacher.create({ data: { joiningDate: "2022-09-01", ...t } }));
  }

  const classSpecs = [
    { name: "Grade 9", section: "A", gradeLevel: 9, capacity: 30, classTeacherId: teachers[1].id },
    { name: "Grade 9", section: "B", gradeLevel: 9, capacity: 30, classTeacherId: teachers[3].id },
    { name: "Grade 10", section: "A", gradeLevel: 10, capacity: 30, classTeacherId: teachers[0].id },
    { name: "Grade 10", section: "B", gradeLevel: 10, capacity: 30, classTeacherId: teachers[5].id },
    { name: "Grade 11", section: "A", gradeLevel: 11, capacity: 28, classTeacherId: teachers[2].id },
    { name: "Grade 12", section: "A", gradeLevel: 12, capacity: 28, classTeacherId: teachers[4].id },
  ];
  const classes = [];
  for (const c of classSpecs) {
    classes.push(await prisma.classRoom.create({ data: { ...c, academicYear: "2026-2027" } }));
  }

  const subjectByClass: Record<string, { id: string; name: string }[]> = {};
  for (const cls of classes) {
    subjectByClass[cls.id] = [];
    for (let i = 0; i < SUBJECTS.length; i++) {
      const s = SUBJECTS[i];
      const created = await prisma.subject.create({
        data: {
          name: s.name,
          code: `${s.code}-${cls.name.replace("Grade ", "G")}${cls.section}`,
          classId: cls.id,
          teacherId: teachers[(i + cls.gradeLevel) % teachers.length].id,
        },
      });
      subjectByClass[cls.id].push({ id: created.id, name: created.name });
    }
  }

  const students = [];
  for (let i = 0; i < 36; i++) {
    const cls = classes[i % classes.length];
    const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const gender = i % 2 === 0 ? "Female" : "Male";
    const student = await prisma.student.create({
      data: {
        admissionNo: `ADM-${String(2601 + i)}`,
        firstName,
        lastName,
        gender,
        dateOfBirth: `${2007 + (i % 5)}-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 27)).padStart(2, "0")}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@student.ilays.edu`,
        phone: `+1 (555) 3${String(100 + i).padStart(3, "0")}-${String(1000 + i).padStart(4, "0")}`,
        guardianName: GUARDIANS[i % GUARDIANS.length],
        guardianPhone: `+1 (555) 7${String(200 + i).padStart(3, "0")}-${String(2000 + i).padStart(4, "0")}`,
        address: `${10 + i} Oak Street, Springfield`,
        admissionDate: "2026-09-01",
        status: i === 34 ? "INACTIVE" : "ACTIVE",
        classId: cls.id,
      },
    });
    students.push(student);
    await prisma.enrollment.create({
      data: {
        studentId: student.id,
        classId: cls.id,
        academicYear: "2026-2027",
        term: "Term 1",
      },
    });
  }

  // Student portal accounts — each student sees only their own results
  const demoStudent = students.find((s) => s.status === "ACTIVE")!;
  const studentPassword = hashPassword("Student@123");
  for (const student of students) {
    if (student.status !== "ACTIVE") continue;
    const email = student.id === demoStudent.id ? "student@school.edu" : student.email;
    if (!email) continue;
    const user = await prisma.user.create({
      data: {
        name: `${student.firstName} ${student.lastName}`,
        email,
        passwordHash: studentPassword,
        role: "STUDENT",
      },
    });
    await prisma.student.update({ where: { id: student.id }, data: { userId: user.id } });
  }

  // Attendance for last 12 weekdays
  const dates: string[] = [];
  const cursor = new Date();
  while (dates.length < 12) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) dates.push(isoDate(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }
  dates.reverse();
  for (const date of dates) {
    for (const student of students) {
      if (student.status !== "ACTIVE") continue;
      const r = rand();
      const status = r < 0.86 ? "PRESENT" : r < 0.94 ? "LATE" : r < 0.98 ? "ABSENT" : "EXCUSED";
      await prisma.attendanceRecord.create({
        data: {
          studentId: student.id,
          classId: student.classId!,
          date,
          status,
          markedById: teacherUser.id,
        },
      });
    }
  }

  // Exams & results
  const examSpecs = [
    { name: "Term 1 Midterm Examination", term: "Term 1", date: dates[5], maxMarks: 100 },
    { name: "Term 1 Assessment", term: "Term 1", date: dates[10], maxMarks: 100 },
  ];
  for (const spec of examSpecs) {
    const exam = await prisma.exam.create({
      data: { ...spec, academicYear: "2026-2027" },
    });
    for (const student of students) {
      if (student.status !== "ACTIVE") continue;
      for (const subj of subjectByClass[student.classId!]) {
        const marks = Math.round(42 + rand() * 56);
        const grade = marks >= 90 ? "A" : marks >= 80 ? "B" : marks >= 70 ? "C" : marks >= 60 ? "D" : marks >= 50 ? "E" : "F";
        await prisma.result.create({
          data: { examId: exam.id, studentId: student.id, subjectId: subj.id, marks, grade },
        });
      }
    }
  }

  // Fee plans and invoices
  const feePlans = [];
  for (const cls of classes) {
    const amount = 350 + (cls.gradeLevel - 9) * 75;
    const plan = await prisma.feePlan.create({
      data: {
        name: `Term 1 Tuition – ${cls.name} ${cls.section}`,
        classId: cls.id,
        amount,
        term: "Term 1",
        academicYear: "2026-2027",
        dueDate: "2026-11-15",
      },
    });
    feePlans.push(plan);
  }

  let invoiceCounter = 1001;
  for (const student of students) {
    const plan = feePlans.find((p) => p.classId === student.classId)!;
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNo: `INV-${invoiceCounter++}`,
        studentId: student.id,
        feePlanId: plan.id,
        title: plan.name,
        amount: plan.amount,
        dueDate: "2026-11-15",
        status: "PENDING",
      },
    });
    const r = rand();
    if (r < 0.58) {
      await prisma.payment.create({
        data: {
          invoiceId: invoice.id,
          studentId: student.id,
          amount: plan.amount,
          method: pick(["Cash", "Bank Transfer", "Card", "Mobile Money"]),
          paidAt: new Date(Date.now() - Math.floor(rand() * 25) * 86400000),
          receivedById: accountant.id,
        },
      });
      await prisma.invoice.update({ where: { id: invoice.id }, data: { paidAmount: plan.amount, status: "PAID" } });
    } else if (r < 0.76) {
      const partial = Math.round(plan.amount * 0.5);
      await prisma.payment.create({
        data: {
          invoiceId: invoice.id,
          studentId: student.id,
          amount: partial,
          method: pick(["Cash", "Mobile Money"]),
          paidAt: new Date(Date.now() - Math.floor(rand() * 20) * 86400000),
          receivedById: accountant.id,
        },
      });
      await prisma.invoice.update({ where: { id: invoice.id }, data: { paidAmount: partial, status: "PARTIAL" } });
    } else {
      await prisma.invoice.update({ where: { id: invoice.id }, data: { status: "OVERDUE" } });
    }
  }

  await prisma.activityLog.createMany({
    data: [
      { userId: admin.id, action: "CREATE", entity: "Academic Year", description: "Set up academic year 2026-2027, Term 1" },
      { userId: admin.id, action: "CREATE", entity: "Class", description: "Created 6 classes across Grades 9–12" },
      { userId: teacherUser.id, action: "UPDATE", entity: "Attendance", description: "Marked attendance for 12 school days" },
      { userId: accountant.id, action: "PAYMENT", entity: "Invoice", description: "Recorded tuition payments for Term 1" },
    ],
  });

  console.log("Seed complete:");
  console.log("  Admin:      admin@school.edu / Admin@123");
  console.log("  Teacher:    teacher@school.edu / Teacher@123");
  console.log("  Accountant: accountant@school.edu / Accountant@123");
  console.log("  Student:    student@school.edu / Student@123");
  console.log(`  ${students.length} students, ${teachers.length} teachers, ${classes.length} classes`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
