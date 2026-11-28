import mongoose from "mongoose";
import { loadPeople, toObjectIds, visibleIds } from "@/lib/directory";
import { fail, ok, requireUser } from "@/lib/http";
import { adminRoots, buildTree } from "@/lib/tree";
import { Lead } from "@/models/Lead";

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role === "executive") return fail("Team view is for admins and team leaders.", 403);

  const people = await loadPeople();
  const ids = visibleIds(auth.user, people);
  const visible = ids ? people.filter((person) => ids.includes(person.id)) : people;
  const match = ids ? { assignedTo: { $in: toObjectIds(ids) } } : { assignedTo: { $ne: null } };
  const rows = await Lead.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    { $match: match },
    { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((row) => [String(row._id), row.count]));
  const roots = auth.user.role === "admin" ? adminRoots(visible) : [auth.user.id];

  return ok({ tree: buildTree(visible, counts, roots) });
}
