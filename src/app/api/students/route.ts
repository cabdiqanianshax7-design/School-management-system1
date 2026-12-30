import { z } from "zod";
import { academicContext, logActivity, ok, withAuth } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  admissionNo: z.string().trim().min(2, "Admission number is required"),
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  gender: z.string().default("Other"),
  dateOfBirth: z.string().default(""),
  email: z.string().trim().default(""),
  phone: z.string().trim().default(""),
  guardianName: z.string().trim().min(1, "Guardian name is required"),
  guardianPhone: z.string().trim().min(1, "Guardian phone is required"),
  address: z.string().trim().default(""),
  admissionDate: z.string().default(""),
  status: z.string().default("ACTIVE"),
  classId: z.string().nullable().optional(),
});

export const GET = withAuth(async () => {
  const students = await prisma.student.findMany({
    include: { classRef: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  return ok(students);
});

export const POST = withAuth(["ADMIN"], async (user, request) => {
  const data = schema.parse(await request.json());
  const student = await prisma.student.create({ data });
  // Provision a student portal account (sees only their own results) when an email is supplied.
  if (data.email && data.status === "ACTIVE") {
    try {
      const studentUser = await prisma.user.create({
        data: {
          name: `${data.firstName} ${data.lastName}`,
          email: data.email.toLowerCase().trim(),
          passwordHash: hashPassword("Student@123"),
          role: "STUDENT",
        },
      });
      await prisma.student.update({ where: { id: student.id }, data: { userId: studentUser.id } });
    } catch {
      // Email already belongs to another account; student record remains valid.
    }
  }
  if (data.classId) {
    const ctx = await academicContext();
    await prisma.enrollment
      .create({
        data: {
          studentId: student.id,
          classId: data.classId,
          academicYear: ctx.academicYear,
          term: ctx.currentTerm,
        },
      })
      .catch(() => undefined);
  }
  await logActivity(user, "CREATE", "Student", `Admitted ${student.firstName} ${student.lastName} (${student.admissionNo})`);
  return ok(student, 201);
});
