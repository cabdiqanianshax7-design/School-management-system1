import { z } from "zod";
import { logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  employeeCode: z.string().trim().min(2, "Employee code is required"),
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().default(""),
  specialization: z.string().trim().default("General Studies"),
  joiningDate: z.string().default(""),
  status: z.string().default("ACTIVE"),
});

export const GET = withAuth(async () => ok(await prisma.teacher.findMany({ include: { classes: true, subjects: true } })));

export const POST = withAuth(["ADMIN"], async (user, request) => {
  const data = schema.parse(await request.json());
  const teacher = await prisma.teacher.create({ data });
  await logActivity(user, "CREATE", "Teacher", `Added ${teacher.name} (${teacher.employeeCode})`);
  return ok(teacher, 201);
});
