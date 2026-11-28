import { fail, ok } from "@/lib/http";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in again.", 401);
  return ok({ user });
}
