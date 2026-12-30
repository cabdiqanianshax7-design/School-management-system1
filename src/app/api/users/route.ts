import { z } from "zod";
import { hashPassword, linkStudentAccount } from "@/lib/auth";
import { logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["ADMIN", "TEACHER", "ACCOUNTANT", "STUDENT"]),
  active: z.boolean().default(true),
});

export const POST = withAuth(["ADMIN"], async (user, request) => {
  const { password, ...fields } = schema.parse(await request.json());
  const email = fields.email.toLowerCase();
  const created = await prisma.user.create({
    data: { ...fields, email, passwordHash: hashPassword(password) },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  });
  // Link to the matching student record so this account can view only their own results.
  if (created.role === "STUDENT") {
    await linkStudentAccount(created.id, email, created.name);
  }
  await logActivity(user, "CREATE", "User", `Created ${created.role} account for ${created.name}`);
  return ok(created, 201);
});
