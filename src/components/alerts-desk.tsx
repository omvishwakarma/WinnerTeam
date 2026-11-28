"use client";

import { useEffect, useState, type FormEvent } from "react";
import { NotificationToggle } from "@/components/notification-toggle";
import { Banner, Button, Field, Input, PageHeader, Select, TextArea } from "@/components/ui";
import { roleLabel } from "@/lib/constants";
import { api } from "@/lib/client-api";
import type { Role } from "@/lib/types";

type Person = { id: string; name: string; role: Role; active: boolean };
type Summary = { devices: number; people: number; byRole: Record<Role, number> };
type SendResult = { sent: number; failed: number; removed: number; targeted: number };

export function AlertsDesk() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("all");
  const [userId, setUserId] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    api<{ users: Person[] }>("/api/users")
      .then((data) => setPeople(data.users.filter((person) => person.active)))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load people."));
    api<Summary>("/api/push/send")
      .then(setSummary)
      .catch(() => undefined);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setResult("");
    try {
      const data = await api<SendResult>("/api/push/send", {
        method: "POST",
        body: JSON.stringify({ title, message, audience, userId }),
      });
      if (data.targeted === 0) {
        setResult("Nobody in that group has allowed notifications yet.");
      } else {
        setResult(
          `Sent to ${data.sent} device${data.sent === 1 ? "" : "s"}.${data.failed ? ` ${data.failed} could not be delivered.` : ""}${data.removed ? ` ${data.removed} expired subscription${data.removed === 1 ? "" : "s"} removed.` : ""}`,
        );
      }
      const next = await api<Summary>("/api/push/send");
      setSummary(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send the alert.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Alerts"
        title="Push notifications"
        text="Only an admin can send an alert. People receive it on devices where they have allowed notifications."
      />
      <div className="mb-5 max-w-xl">
        <NotificationToggle tone="light" />
      </div>
      {summary ? (
        <p className="mb-5 max-w-xl text-sm text-ink/70">
          {summary.people} {summary.people === 1 ? "person has" : "people have"} notifications on
          {summary.devices ? ` across ${summary.devices} device${summary.devices === 1 ? "" : "s"}` : ""}.
          {summary.people
            ? ` Admins ${summary.byRole.admin}, team leaders ${summary.byRole.team_leader}, executives ${summary.byRole.executive}.`
            : ""}
        </p>
      ) : null}
      <form onSubmit={submit} className="grid max-w-xl gap-4 rounded-3xl border border-line bg-card p-5">
        <Field label="Title">
          <Input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} placeholder="Site visit reminder" />
        </Field>
        <Field label="Message">
          <TextArea
            value={message}
            maxLength={240}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Call the new leads before 6 pm."
          />
        </Field>
        <Field label="Send to">
          <Select value={audience} onChange={(event) => setAudience(event.target.value)}>
            <option value="all">Everyone who allowed notifications</option>
            <option value="team_leader">Team leaders</option>
            <option value="executive">Executives</option>
            <option value="admin">Admins</option>
            <option value="person">One person</option>
          </Select>
        </Field>
        {audience === "person" ? (
          <Field label="Person">
            <Select value={userId} onChange={(event) => setUserId(event.target.value)}>
              <option value="">Choose a person</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name} · {roleLabel(person.role)}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {error ? <Banner>{error}</Banner> : null}
        {result ? <Banner tone="ok">{result}</Banner> : null}
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send alert"}
          </Button>
        </div>
      </form>
    </div>
  );
}
