import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionUser, type SessionUser } from "./auth";
import { prisma } from "./prisma";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type Handler = (user: SessionUser, request: Request, context?: unknown) => Promise<Response>;

export function withAuth(handler: Handler): (request: Request, context?: unknown) => Promise<Response>;
export function withAuth(roles: string[], handler?: Handler): (request: Request, context?: unknown) => Promise<Response>;
export function withAuth(rolesOrHandler: string[] | Handler, maybeHandler?: Handler) {
  const roles = Array.isArray(rolesOrHandler) ? rolesOrHandler : undefined;
  const handler = Array.isArray(rolesOrHandler) ? maybeHandler : rolesOrHandler;
  return async (request: Request, context?: unknown): Promise<Response> => {
    const user = await getSessionUser();
    if (!user || !user.active) return fail("Authentication required", 401);
    // Student accounts may only use endpoints explicitly allowing STUDENT (their own results).
    if (user.role === "STUDENT" && (!roles || !roles.includes("STUDENT"))) {
      return fail("You do not have permission for this action", 403);
    }
    if (roles && !roles.includes(user.role)) return fail("You do not have permission for this action", 403);
    if (!handler) return ok({ user });
    try {
      return await handler(user, request, context);
    } catch (error) {
      if (error instanceof ZodError) {
        const first = error.issues[0];
        return fail(`${first.path.join(".") || "Input"}: ${first.message}`, 400);
      }
      console.error("[API ERROR]", error);
      return fail("Something went wrong. Please try again.", 500);
    }
  };
}

export async function logActivity(
  user: SessionUser | { id?: string },
  action: string,
  entity: string,
  description: string
) {
  await prisma.activityLog.create({
    data: {
      userId: user.id ?? null,
      action,
      entity,
      description,
    },
  });
}

export async function academicContext(): Promise<{ academicYear: string; currentTerm: string }> {
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  return {
    academicYear: settings?.academicYear ?? "2026-2027",
    currentTerm: settings?.currentTerm ?? "Term 1",
  };
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function generateInvoiceNo(): string {
  return `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
}

export function recalcInvoice(invoiceId: string) {
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
    const paid = await tx.payment.aggregate({
      where: { invoiceId },
      _sum: { amount: true },
    });
    const paidAmount = paid._sum.amount ?? 0;
    const status =
      paidAmount >= invoice.amount
        ? "PAID"
        : paidAmount > 0
          ? "PARTIAL"
          : invoice.dueDate && invoice.dueDate < todayISO()
            ? "OVERDUE"
            : "PENDING";
    return tx.invoice.update({
      where: { id: invoiceId },
      data: { paidAmount, status },
    });
  });
}
