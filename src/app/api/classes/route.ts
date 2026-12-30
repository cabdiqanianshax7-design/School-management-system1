import { z } from "zod";
import { academicContext, logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(1, "Class name is required"),
  section: z.string().trim().default(""),
  gradeLevel: z.coerce.number().int().min(1).max(20).default(1),
  capacity: z.coerce.number().int().min(1).max(200).default(30),
  academicYear: z.string().trim().optional(),
  classTeacherId: z.string().nullable().optional(),
});

export const GET = withAuth(async () =>
  ok(await prisma.classRoom.findMany({ include: { classTeacher: true, _count: { select: { students: true, subjects: true } } } }))
);

export const POST = withAuth(["ADMIN"], async (user, request) => {
  const data = schema.parse(await request.json());
  const ctx = await academicContext();
  const cls = await prisma.classRoom.create({ data: { ...data, academicYear: data.academicYear || ctx.academicYear } });
  await logActivity(user, "CREATE", "Class", `Created ${cls.name} ${cls.section}`.trim());
  return ok(cls, 201);
});
