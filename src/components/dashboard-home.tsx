"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DayCard } from "@/components/day-punch";
import { StatusBadge } from "@/components/status-badge";
import { Banner, PageHeader } from "@/components/ui";
import { STATUSES } from "@/lib/constants";
import { api } from "@/lib/client-api";
import { formatPhone } from "@/lib/format";
import type { LeadRow, LeadStatus, Role } from "@/lib/types";

type Stats = {
  leadCount: number;
  byStatus: Record<LeadStatus, number>;
  callsToday: number;
  teamSize: number;
  projectCount: number;
};

const intro: Record<Role, string> = {
  admin: "You manage every person, every project, and the full calling list.",
  team_leader: "You see your whole line, including team leaders who report to you.",
  executive: "Call each number, then mark interested, not interested, or visited.",
};

export function DashboardHome({ id, name, role }: { id: string; name: string; role: Role }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    Promise.all([
      api<Stats>("/api/stats"),
      api<{ leads: LeadRow[] }>("/api/leads?pageSize=5"),
    ])
      .then(([nextStats, nextLeads]) => {
        if (cancel) return;
        setStats(nextStats);
        setLeads(nextLeads.leads);
      })
      .catch((caught) => {
        if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load the desk.");
      });
    return () => {
      cancel = true;
    };
  }, []);

  const total = stats?.leadCount || 0;
  const cards = [
    { label: "Leads", value: stats ? String(stats.leadCount) : "—" },
    { label: "Calls today", value: stats ? String(stats.callsToday) : "—" },
    { label: "Projects", value: stats ? String(stats.projectCount) : "—" },
    ...(role === "executive" ? [] : [{ label: "People under you", value: stats ? String(stats.teamSize) : "—" }]),
  ];

  return (
    <div>
      <PageHeader eyebrow="Overview" title={`Hello, ${name.split(" ")[0]}`} text={intro[role]} />
      {role === "admin" ? (
        <Link href="/dashboard/attendance" className="mb-6 block rounded-3xl border border-line bg-card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-copper">Today</p>
          <h2 className="mt-1 font-serif text-2xl">Attendance</h2>
          <p className="mt-1 text-sm text-ink/70">See who logged in and who logged out today.</p>
        </Link>
      ) : (
        <DayCard userId={id} />
      )}
      {error ? <Banner>{error}</Banner> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article key={card.label} className="rounded-3xl border border-line bg-card p-5">
            <p className="text-sm text-ink/60">{card.label}</p>
            <p className="mt-2 font-serif text-4xl">{card.value}</p>
          </article>
        ))}
      </div>
      <section className="mt-6 rounded-3xl border border-line bg-card p-5">
        <h2 className="font-serif text-2xl">Status of the list</h2>
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-paper">
          {STATUSES.map((item) => (
            <div
              key={item.id}
              className={
                item.id === "new"
                  ? "bg-[#d9c7a1]"
                  : item.id === "interested"
                    ? "bg-leaf"
                    : item.id === "visited"
                      ? "bg-copper"
                      : "bg-clay"
              }
              style={{ width: total ? `${((stats?.byStatus[item.id] ?? 0) / total) * 100}%` : "0%" }}
            />
          ))}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {STATUSES.map((item) => (
            <p key={item.id} className="text-sm text-ink/75">
              <span className="font-medium text-ink">{stats?.byStatus[item.id] ?? 0}</span> {item.label}
            </p>
          ))}
        </div>
      </section>
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-2xl">Latest leads</h2>
          <Link href="/dashboard/leads" className="text-sm font-medium text-forest underline-offset-2 hover:underline">
            Open calling list
          </Link>
        </div>
        <div className="grid gap-3">
          {leads.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-line bg-card px-5 py-8 text-sm text-ink/60">
              No leads on your desk yet.
            </p>
          ) : (
            leads.map((lead) => (
              <article key={lead.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3">
                <div>
                  <p className="font-medium">{lead.name}</p>
                  <p className="text-sm text-ink/60">
                    {formatPhone(lead.phone)}
                    {lead.projectLabel ? ` · ${lead.projectLabel}` : ""}
                  </p>
                </div>
                <StatusBadge status={lead.status} />
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
