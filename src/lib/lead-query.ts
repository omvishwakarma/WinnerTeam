import mongoose from "mongoose";
import { escapeRegex } from "@/lib/format";
import { isStatus, leadContext, scopeMatch } from "@/lib/records";
import type { SessionUser } from "@/lib/types";

export async function leadListFilter(url: URL, user: SessionUser) {
  const q = url.searchParams.get("q")?.trim() ?? "";
  const status = url.searchParams.get("status") ?? "all";
  const projectId = url.searchParams.get("projectId") ?? "all";
  const assignee = url.searchParams.get("assignee") ?? "all";

  const { names, scope } = await leadContext(user);
  const filter: Record<string, unknown> = { ...scopeMatch(scope) };

  if (status !== "all") {
    if (!isStatus(status)) return { ok: false as const, error: "Choose a valid status.", status: 400 };
    filter.status = status;
  }
  if (projectId !== "all") {
    if (!mongoose.isValidObjectId(projectId)) {
      return { ok: true as const, empty: true as const, filter, names };
    }
    filter.interestedProject = new mongoose.Types.ObjectId(projectId);
  }
  if (assignee === "unassigned") {
    if (user.role !== "admin") return { ok: false as const, error: "Only an admin can view unassigned leads.", status: 403 };
    filter.assignedTo = null;
  } else if (assignee !== "all") {
    if (!mongoose.isValidObjectId(assignee)) {
      return { ok: true as const, empty: true as const, filter, names };
    }
    if (scope && !scope.includes(assignee)) {
      return { ok: true as const, empty: true as const, filter, names };
    }
    filter.assignedTo = new mongoose.Types.ObjectId(assignee);
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { name: pattern },
      { phone: pattern },
      { projectLabel: pattern },
      { remark: pattern },
      { budget: pattern },
      { email: pattern },
      { location: pattern },
    ];
  }

  return { ok: true as const, empty: false as const, filter, names };
}
