import { loadPeople, visibleIds } from "@/lib/directory";
import { ok, requireUser } from "@/lib/http";
import { scopeMatch } from "@/lib/records";
import type { LeadStatus } from "@/lib/types";
import { Lead } from "@/models/Lead";
import { Project } from "@/models/Project";

function startOfTodayInKolkata() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "01";
  return new Date(`${value("year")}-${value("month")}-${value("day")}T00:00:00+05:30`);
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const people = await loadPeople();
  const scope = visibleIds(auth.user, people);
  const match = scopeMatch(scope);
  const grouped = await Lead.aggregate<{ _id: LeadStatus; count: number }>([
    { $match: match },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const byStatus: Record<LeadStatus, number> = {
    new: 0,
    interested: 0,
    not_interested: 0,
    visited: 0,
  };
  for (const row of grouped) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  const calls = await Lead.aggregate<{ count: number }>([
    { $match: match },
    { $unwind: "$calls" },
    { $match: { "calls.at": { $gte: startOfTodayInKolkata() } } },
    { $count: "count" },
  ]);

  const teamSize =
    auth.user.role === "executive"
      ? 0
      : scope
        ? Math.max(0, scope.length - 1)
        : people.filter((person) => person.id !== auth.user.id).length;

  return ok({
    leadCount: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
    byStatus,
    callsToday: calls[0]?.count ?? 0,
    teamSize,
    projectCount: await Project.countDocuments(),
  });
}
