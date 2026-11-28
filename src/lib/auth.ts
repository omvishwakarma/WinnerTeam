import { cookies } from "next/headers";
import { dbConnect } from "@/lib/db";
import { readToken, SESSION_COOKIE } from "@/lib/jwt";
import { User } from "@/models/User";
import type { Role, SessionUser } from "@/lib/types";

const roles = new Set<Role>(["admin", "team_leader", "executive"]);

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let session: Awaited<ReturnType<typeof readToken>> | null = null;
  try {
    session = await readToken(token);
  } catch {
    return null;
  }
  if (!session) return null;

  try {
    await dbConnect();
    const user = await User.findById(session.id).lean();
    if (!user || !user.active || !roles.has(user.role)) return null;
    return {
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      role: user.role,
      managerId: user.manager ? String(user.manager) : null,
    };
  } catch {
    return null;
  }
}
