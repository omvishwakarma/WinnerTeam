"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Banner, Button, Field, Input, Modal, PageHeader, Select, TextArea } from "@/components/ui";
import { roleLabel, TASK_STATUSES, taskStatusLabel } from "@/lib/constants";
import { api } from "@/lib/client-api";
import { formatDay, kolkataDay } from "@/lib/day";
import type { Role, TaskStatus } from "@/lib/types";

type TaskRow = {
  id: string;
  title: string;
  note: string;
  assigneeId: string;
  assigneeName: string;
  deadline: string;
  status: TaskStatus;
};

type Person = { id: string; name: string; role: Role; active: boolean };

type Draft = {
  id: string | null;
  title: string;
  note: string;
  assigneeId: string;
  deadline: string;
  status: TaskStatus;
};

const emptyDraft: Draft = {
  id: null,
  title: "",
  note: "",
  assigneeId: "",
  deadline: "",
  status: "open",
};

export function TaskBoard({ role }: { role: Role }) {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<"all" | TaskStatus | "overdue">("all");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const today = kolkataDay();
  const admin = role === "admin";

  function loadTasks() {
    return api<{ tasks: TaskRow[] }>("/api/tasks").then((data) => setTasks(data.tasks));
  }

  useEffect(() => {
    loadTasks().catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load the to-do list."));
    if (!admin) return;
    api<{ users: Person[] }>("/api/users")
      .then((data) => setPeople(data.users.filter((person) => person.active)))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load people."));
  }, [admin]);

  const visible = tasks.filter((task) => {
    if (filter === "overdue") return task.status !== "done" && task.deadline < today;
    if (filter === "all") return true;
    return task.status === filter;
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFormError("");
    const payload = {
      title: draft.title,
      note: draft.note,
      assigneeId: draft.assigneeId,
      deadline: draft.deadline,
      status: draft.status,
    };
    try {
      if (draft.id) {
        await api(`/api/tasks/${draft.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await api("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
      }
      setDraft(null);
      await loadTasks();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Could not save the task.");
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(task: TaskRow, status: TaskStatus) {
    setError("");
    const previous = tasks;
    setTasks(tasks.map((item) => (item.id === task.id ? { ...item, status } : item)));
    try {
      await api(`/api/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    } catch (caught) {
      setTasks(previous);
      setError(caught instanceof Error ? caught.message : "Could not update the status.");
    }
  }

  async function remove(task: TaskRow) {
    if (!window.confirm(`Remove “${task.title}”?`)) return;
    setError("");
    try {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      await loadTasks();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove the task.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="To-do"
        title="To-do list"
        text={
          admin
            ? "Create a task, assign it to a person, and set the deadline and status."
            : "These are the tasks assigned to you. Update the status as you work."
        }
        action={
          admin ? (
            <Button
              onClick={() => {
                setFormError("");
                setDraft(emptyDraft);
              }}
            >
              Add task
            </Button>
          ) : null
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {(["all", "open", "in_progress", "done", "overdue"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-full px-3 py-1.5 text-sm ${filter === item ? "bg-forest text-white" : "border border-line bg-card text-ink"}`}
          >
            {item === "all" ? "All" : item === "overdue" ? "Overdue" : taskStatusLabel(item)}
          </button>
        ))}
      </div>
      {error ? (
        <div className="mb-4">
          <Banner>{error}</Banner>
        </div>
      ) : null}
      {visible.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line bg-card px-5 py-8 text-sm text-ink/60">
          {admin ? "No tasks in this view yet." : "Nothing is assigned to you in this view."}
        </p>
      ) : (
        <div className="grid gap-3">
          {visible.map((task) => {
            const overdue = task.status !== "done" && task.deadline < today;
            return (
              <article key={task.id} className="rounded-3xl border border-line bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl">{task.title}</h2>
                    <p className="mt-1 text-sm text-ink/65">
                      {admin ? `${task.assigneeName} · ` : ""}
                      Due {formatDay(task.deadline)}
                      {overdue ? " · Overdue" : ""}
                    </p>
                    {task.note ? <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">{task.note}</p> : null}
                  </div>
                  <Select
                    className="max-w-44"
                    value={task.status}
                    onChange={(event) => setStatus(task, event.target.value as TaskStatus)}
                    aria-label={`Status for ${task.title}`}
                  >
                    {TASK_STATUSES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </div>
                {admin ? (
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setFormError("");
                        setDraft({
                          id: task.id,
                          title: task.title,
                          note: task.note,
                          assigneeId: task.assigneeId,
                          deadline: task.deadline,
                          status: task.status,
                        });
                      }}
                    >
                      Edit
                    </Button>
                    <Button variant="ghost" onClick={() => remove(task)}>
                      Remove
                    </Button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
      {draft ? (
        <Modal title={draft.id ? "Edit task" : "Add task"} subtitle="Assign one person and a deadline." onClose={() => setDraft(null)}>
          <form onSubmit={save} className="grid gap-4">
            <Field label="Task">
              <Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </Field>
            <Field label="Note">
              <TextArea value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
            </Field>
            <Field label="Assign to">
              <Select value={draft.assigneeId} onChange={(event) => setDraft({ ...draft, assigneeId: event.target.value })}>
                <option value="">Choose a person</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} · {roleLabel(person.role)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Deadline">
              <Input type="date" value={draft.deadline} onChange={(event) => setDraft({ ...draft, deadline: event.target.value })} />
            </Field>
            <Field label="Status">
              <Select
                value={draft.status}
                onChange={(event) => setDraft({ ...draft, status: event.target.value as TaskStatus })}
              >
                {TASK_STATUSES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
            {formError ? <Banner>{formError}</Banner> : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save task"}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
