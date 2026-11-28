"use client";

import { useEffect, useState } from "react";
import { Banner, Field, Input, PageHeader } from "@/components/ui";
import { roleLabel } from "@/lib/constants";
import { api } from "@/lib/client-api";
import { formatClock, kolkataDay } from "@/lib/day";
import type { Role } from "@/lib/types";

type Status = "working" | "done" | "absent";
type Row = {
  id: string;
  name: string;
  role: Role;
  loginAt: string | null;
  logoutAt: string | null;
  status: Status;
};
type Report = {
  day: string;
  rows: Row[];
  counts: { working: number; done: number; absent: number };
};

const statusLabel: Record<Status, string> = {
  working: "Working",
  done: "Done",
  absent: "Not in",
};

export function AttendanceBoard() {
  const today = kolkataDay();
  const [date, setDate] = useState(today);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Report>(`/api/attendance?date=${date}`)
      .then((data) => {
        setReport(data);
        setError("");
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load attendance."));
  }, [date]);

  return (
    <div>
      <PageHeader
        eyebrow="Attendance"
        title="Daily attendance"
        text="Team leaders and executives log in at the start of the day and log out when they finish. This list is that record."
      />
      <div className="mb-5 max-w-xs">
        <Field label="Day">
          <Input type="date" max={today} value={date} onChange={(event) => setDate(event.target.value || today)} />
        </Field>
      </div>
      {error ? <Banner>{error}</Banner> : null}
      {report ? (
        <p className="mb-4 text-sm text-ink/70">
          {report.counts.working} working · {report.counts.done} done · {report.counts.absent} not in
        </p>
      ) : null}
      <div className="grid gap-3 md:hidden">
        {report?.rows.map((row) => (
          <article key={row.id} className="rounded-3xl border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{row.name}</p>
                <p className="text-sm text-ink/60">{roleLabel(row.role)}</p>
              </div>
              <StatusPill status={row.status} />
            </div>
            <p className="mt-3 text-sm text-ink/70">
              In {formatClock(row.loginAt)} · Out {formatClock(row.logoutAt)}
            </p>
          </article>
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-3xl border border-line bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-ink/60">
            <tr>
              <th className="px-4 py-3 font-medium">Person</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">In</th>
              <th className="px-4 py-3 font-medium">Out</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {report?.rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3">{roleLabel(row.role)}</td>
                <td className="px-4 py-3">{formatClock(row.loginAt)}</td>
                <td className="px-4 py-3">{formatClock(row.logoutAt)}</td>
                <td className="px-4 py-3">
                  <StatusPill status={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: Status }) {
  const tone =
    status === "working"
      ? "bg-moss text-forest"
      : status === "done"
        ? "bg-[#efe7d6] text-ink"
        : "bg-paper text-ink/60";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{statusLabel[status]}</span>;
}
