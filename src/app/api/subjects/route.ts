import { z } from "zod";
import { logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(1, "Subject name is required"),
  code: z.string().trim().min(1, "Subject code is required"),
  classId: z.string().nullable().optional(),
  teacherId: z.string().nullable().optional(),
});

export const GET = withAuth(async () =>
  ok(await prisma.subject.findMany({ include: { classRef: true, teacher: true }, orderBy: { code: "asc" } }))
);

export const POST = withAuth(["ADMIN"], async (user, request) => {
  const data = schema.parse(await request.json());
  const subject = await prisma.subject.create({ data });
  await logActivity(user, "CREATE", "Subject", `Added ${subject.name} (${subject.code})`);
  return ok(subject, 201);
});
