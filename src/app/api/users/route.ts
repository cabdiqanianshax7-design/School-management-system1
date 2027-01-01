import { fail, withAuth } from "@/lib/api";

// New account registration is disabled. Existing accounts can still be edited,
// deactivated, or deleted in Settings, and student accounts are provisioned
// automatically from student admissions.
export const POST = withAuth(["ADMIN"], async () =>
  fail("Registering new accounts is disabled in this system", 403)
);
