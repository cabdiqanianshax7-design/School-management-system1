import { z } from "zod";
import { fail, logActivity, ok } from "@/lib/api";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  identifier: z.string().trim().min(1, "Enter your username, email or admission number").optional(),
  email: z.string().trim().min(1).optional(),
  password: z.string().min(1, "Password is required"),
});

/** Find a user by email, student name, or admission number (case-insensitive). */
async function findUser(identifier: string) {
  const norm = identifier.toLowerCase();
  const users = await prisma.user.findMany({
    include: { student: { select: { admissionNo: true } } },
  });
  const byEmail = users.filter((u) => u.email.toLowerCase() === norm);
  if (byEmail.length === 1) return byEmail[0];
  if (byEmail.length > 1) return null;
  const byAdmission = users.filter((u) => u.student?.admissionNo.toLowerCase() === norm);
  if (byAdmission.length === 1) return byAdmission[0];
  if (byAdmission.length > 1) return null;
  const byName = users.filter((u) => u.name.toLowerCase() === norm);
  if (byName.length === 1) return byName[0];
  return null;
}

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const identifier = body.identifier || body.email || "";
    if (!identifier) return fail("Enter your username, email or admission number", 400);
    const user = await findUser(identifier);
    if (!user || !user.active || !verifyPassword(body.password, user.passwordHash)) {
      return fail("Invalid username/email or password", 401);
    }
    await setSessionCookie(user.id);
    await logActivity(user, "LOGIN", "User", `${user.name} signed in`);
    return ok({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    if (error instanceof z.ZodError) return fail(error.issues[0].message, 400);
    console.error("[LOGIN ERROR]", error);
    return fail("Unable to sign in", 500);
  }
}
