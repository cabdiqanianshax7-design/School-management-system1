import { z } from "zod";
import { logActivity, ok, withAuth } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  schoolName: z.string().trim().min(2).optional(),
  tagline: z.string().trim().optional(),
  address: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email().optional(),
  academicYear: z.string().trim().min(4).optional(),
  currentTerm: z.string().trim().min(1).optional(),
  currency: z.string().trim().min(1).max(4).optional(),
});

export const PATCH = withAuth(["ADMIN"], async (user, request) => {
  const data = schema.parse(await request.json());
  const settings = await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1, ...data },
    update: data,
  });
  await logActivity(user, "UPDATE", "Settings", "Updated school settings");
  return ok(settings);
});
