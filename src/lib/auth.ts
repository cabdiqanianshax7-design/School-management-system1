import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "sms_session";
const SECRET = process.env.SESSION_SECRET || "ilays-dev-secret-do-not-use-in-prod";
const SESSION_DAYS = 7;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expected, "hex");
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function sign(value: string): string {
  return crypto.createHmac("sha256", SECRET).update(value).digest("base64url");
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.userId !== "string" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Date.now()) return null;
    return parsed.userId;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
}

export async function requirePageUser(
  allowedRoles?: string[],
  options?: { allowStudent?: boolean }
): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || !user.active) redirect("/login");
  if (user.role === "STUDENT" && !allowedRoles?.includes("STUDENT") && !options?.allowStudent) {
    redirect("/my-results");
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect(user.role === "STUDENT" ? "/my-results" : "/dashboard");
  }
  return user;
}

/** Returns the Student record id linked to this user account, if any. */
export async function linkedStudentId(userId: string): Promise<string | null> {
  const student = await prisma.student.findUnique({
    where: { userId },
    select: { id: true },
  });
  return student?.id ?? null;
}

/** Links a STUDENT user account to their Student record by email, or unique full name. */
export async function linkStudentAccount(userId: string, email: string, name: string): Promise<void> {
  const byEmail = await prisma.student.findFirst({
    where: { email: { equals: email } },
    select: { id: true, userId: true },
  });
  if (byEmail && !byEmail.userId) {
    await prisma.student.update({ where: { id: byEmail.id }, data: { userId } });
    return;
  }
  const [firstName, ...rest] = name.trim().split(/\s+/);
  const lastName = rest.join(" ");
  if (!firstName || !lastName) return;
  const matches = await prisma.student.findMany({
    where: { firstName: { equals: firstName }, lastName: { equals: lastName }, userId: null },
    select: { id: true },
  });
  if (matches.length === 1) {
    await prisma.student.update({ where: { id: matches[0].id }, data: { userId } });
  }
}


