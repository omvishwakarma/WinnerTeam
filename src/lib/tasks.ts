import mongoose from "mongoose";
import { isDayKey } from "@/lib/day";
import type { TaskStatus } from "@/lib/types";
import { User } from "@/models/User";

const statuses = new Set<TaskStatus>(["open", "in_progress", "done"]);

export function presentTask(
  task: {
    _id: mongoose.Types.ObjectId;
    title: string;
    note: string;
    assignee: mongoose.Types.ObjectId;
    deadline: string;
    status: TaskStatus;
  },
  names: Map<string, string>,
) {
  return {
    id: String(task._id),
    title: task.title,
    note: task.note,
    assigneeId: String(task.assignee),
    assigneeName: names.get(String(task.assignee)) ?? "Former user",
    deadline: task.deadline,
    status: task.status,
  };
}

export async function assigneeNameMap(ids: mongoose.Types.ObjectId[]) {
  const users = await User.find({ _id: { $in: ids } }).select("name").lean();
  return new Map(users.map((user) => [String(user._id), user.name]));
}

export async function readTaskInput(body: Record<string, unknown>, partial: boolean) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 400) : "";
  const assigneeId = typeof body.assigneeId === "string" ? body.assigneeId : "";
  const deadline = typeof body.deadline === "string" ? body.deadline : "";
  const status = (typeof body.status === "string" ? body.status : "open") as TaskStatus;

  if (!partial || "title" in body) {
    if (title.length < 2 || title.length > 120) return { ok: false as const, error: "Enter a task title." };
  }
  if (!partial || "assigneeId" in body) {
    if (!mongoose.isValidObjectId(assigneeId)) return { ok: false as const, error: "Choose a person." };
    const person = await User.findById(assigneeId).select("active").lean();
    if (!person || !person.active) return { ok: false as const, error: "Choose an active person." };
  }
  if (!partial || "deadline" in body) {
    if (!isDayKey(deadline)) return { ok: false as const, error: "Choose a deadline." };
  }
  if ((partial && "status" in body) || !partial) {
    if (!statuses.has(status)) return { ok: false as const, error: "Choose a status." };
  }

  return { ok: true as const, title, note, assigneeId, deadline, status };
}
