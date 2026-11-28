import { loadPeople } from "@/lib/directory";
import { isDayKey, kolkataDay } from "@/lib/day";
import { fail, ok, requireUser } from "@/lib/http";
import type { Role } from "@/lib/types";
import { Attendance } from "@/models/Attendance";

const staff = new Set<Role>(["team_leader", "executive"]);

function present(record: { loginAt: Date; logoutAt: Date | null } | null) {
  if (!record) return null;
  return {
    loginAt: record.loginAt.toISOString(),
    logoutAt: record.logoutAt ? record.logoutAt.toISOString() : null,
  };
}

export async function GET(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const requested = new URL(request.url).searchParams.get("date") ?? "";
  const day = requested ? requested : kolkataDay();
  if (!isDayKey(day) || day > kolkataDay()) return fail("Choose a valid day.");

  const mineRecord =
    auth.user.role === "admin"
      ? null
      : await Attendance.findOne({ user: auth.user.id, day }).lean();

  if (auth.user.role !== "admin") {
    return ok({ day, mine: present(mineRecord) });
  }

  const people = (await loadPeople()).filter((person) => person.active && staff.has(person.role));
  const records = await Attendance.find({
    day,
    user: { $in: people.map((person) => person.id) },
  }).lean();
  const byUser = new Map(records.map((record) => [String(record.user), record]));

  const rows = people
    .map((person) => {
      const record = byUser.get(person.id);
      const loginAt = record ? record.loginAt.toISOString() : null;
      const logoutAt = record?.logoutAt ? record.logoutAt.toISOString() : null;
      const status = !loginAt ? "absent" : logoutAt ? "done" : "working";
      return { id: person.id, name: person.name, role: person.role, loginAt, logoutAt, status };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return ok({
    day,
    mine: null,
    rows,
    counts: {
      working: rows.filter((row) => row.status === "working").length,
      done: rows.filter((row) => row.status === "done").length,
      absent: rows.filter((row) => row.status === "absent").length,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (!staff.has(auth.user.role)) return fail("Only team leaders and executives mark daily attendance.", 403);

  const body = await request.json().catch(() => null);
  const action = body?.action === "login" || body?.action === "logout" ? body.action : "";
  if (!action) return fail("Choose login or logout.");

  const day = kolkataDay();
  const existing = await Attendance.findOne({ user: auth.user.id, day });

  if (action === "login") {
    if (existing) return fail("You already logged in today.");
    try {
      const created = await Attendance.create({ user: auth.user.id, day, loginAt: new Date() });
      return ok({ day, ...present(created) });
    } catch {
      return fail("You already logged in today.");
    }
  }

  if (!existing) return fail("Log in for today before you log out.");
  if (existing.logoutAt) return fail("You already logged out today.");
  existing.logoutAt = new Date();
  await existing.save();
  return ok({ day, ...present(existing) });
}
