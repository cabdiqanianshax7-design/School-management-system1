import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

export const GET = async () => {
  const user = await getSessionUser();
  if (!user || !user.active) return fail("Not authenticated", 401);
  return ok({ user });
};
