import mongoose from "mongoose";
import { fail, ok, requireUser } from "@/lib/http";
import type { TaskStatus } from "@/lib/types";
import { Task } from "@/models/Task";
import { assigneeNameMap, presentTask, readTaskInput } from "@/lib/tasks";

const statuses = new Set<TaskStatus>(["open", "in_progress", "done"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) return fail("Task not found.", 404);
  const task = await Task.findById(id);
  if (!task) return fail("Task not found.", 404);

  const mine = String(task.assignee) === auth.user.id;
  if (auth.user.role !== "admin" && !mine) return fail("That task is not assigned to you.", 403);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Nothing to update.");
  const record = body as Record<string, unknown>;

  if (auth.user.role !== "admin") {
    const status = record.status as TaskStatus;
    if (!statuses.has(status)) return fail("Choose a status.");
    task.status = status;
  } else {
    const parsed = await readTaskInput(record, true);
    if (!parsed.ok) return fail(parsed.error);
    if ("title" in record) task.title = parsed.title;
    if ("note" in record) task.note = parsed.note;
    if ("assigneeId" in record) task.assignee = new mongoose.Types.ObjectId(parsed.assigneeId);
    if ("deadline" in record) task.deadline = parsed.deadline;
    if ("status" in record) task.status = parsed.status;
  }

  await task.save();
  const names = await assigneeNameMap([task.assignee]);
  return ok({ task: presentTask(task, names) });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can remove a task.", 403);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) return fail("Task not found.", 404);
  const task = await Task.findByIdAndDelete(id);
  if (!task) return fail("Task not found.", 404);
  return ok({ removed: true });
}
