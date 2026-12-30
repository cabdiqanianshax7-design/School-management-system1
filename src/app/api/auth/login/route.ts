import { z } from "zod";
import { fail, logActivity, ok } from "@/lib/api";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: body.email.toLowerCase().trim() } });
    if (!user || !user.active || !verifyPassword(body.password, user.passwordHash)) {
      return fail("Invalid email or password", 401);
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
