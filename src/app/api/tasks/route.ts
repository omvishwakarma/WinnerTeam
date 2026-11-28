import { fail, ok, requireUser } from "@/lib/http";
import { assigneeNameMap, presentTask, readTaskInput } from "@/lib/tasks";
import { Task } from "@/models/Task";

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const query = auth.user.role === "admin" ? {} : { assignee: auth.user.id };
  const tasks = await Task.find(query).sort({ deadline: 1, createdAt: -1 }).lean();
  const names = await assigneeNameMap(tasks.map((task) => task.assignee));
  return ok({ tasks: tasks.map((task) => presentTask(task, names)) });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can add a task.", 403);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Enter the task.");
  const parsed = await readTaskInput(body as Record<string, unknown>, false);
  if (!parsed.ok) return fail(parsed.error);

  const task = await Task.create({
    title: parsed.title,
    note: parsed.note,
    assignee: parsed.assigneeId,
    deadline: parsed.deadline,
    status: parsed.status,
    createdBy: auth.user.id,
  });
  const names = await assigneeNameMap([task.assignee]);
  return ok({ task: presentTask(task, names) }, 201);
}
