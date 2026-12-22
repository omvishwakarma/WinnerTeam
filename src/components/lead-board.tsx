"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Banner, Button, Field, Input, Modal, PageHeader, Select, TextArea } from "@/components/ui";
import { CALL_OUTCOMES, STATUSES } from "@/lib/constants";
import { api } from "@/lib/client-api";
import { formatPhone, formatWhen, telHref } from "@/lib/format";
import { readPhotoFile } from "@/lib/read-photo";
import type { LeadRow, LeadStatus, ProjectRow, RemarkEntry, Role } from "@/lib/types";

type Person = { id: string; name: string; role: Role; active: boolean };

function initialOutcome(status: LeadStatus) {
  return status === "new" ? "" : status;
}

export function LeadBoard({ role }: { role: Role }) {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [projectId, setProjectId] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<LeadRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [exporting, setExporting] = useState("");

  const executives = people.filter((person) => person.role === "executive" && person.active);

  useEffect(() => {
    let cancel = false;
    api<{ projects: ProjectRow[] }>("/api/projects")
      .then((data) => {
        if (!cancel) setProjects(data.projects);
      })
      .catch((caught) => {
        if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load projects.");
      });
    if (role !== "executive") {
      api<{ users: Person[] }>("/api/users")
        .then((data) => {
          if (!cancel) setPeople(data.users);
        })
        .catch((caught) => {
          if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load the team.");
        });
    }
    return () => {
      cancel = true;
    };
  }, [role]);

  useEffect(() => {
    let cancel = false;
    const handle = window.setTimeout(() => {
      const params = new URLSearchParams({
        q: query,
        status,
        projectId,
        assignee,
        page: String(page),
        pageSize: String(pageSize),
      });
      setLoading(true);
      api<{ leads: LeadRow[]; total: number; pageSize: number }>(`/api/leads?${params.toString()}`)
        .then((data) => {
          if (cancel) return;
          setLeads(data.leads);
          setTotal(data.total);
          setPageSize(data.pageSize);
          setError("");
        })
        .catch((caught) => {
          if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load leads.");
        })
        .finally(() => {
          if (!cancel) setLoading(false);
        });
    }, 200);
    return () => {
      cancel = true;
      window.clearTimeout(handle);
    };
  }, [query, status, projectId, assignee, page, pageSize, refreshKey]);

  function patchLead(next: LeadRow) {
    setLeads((current) => current.map((lead) => (lead.id === next.id ? next : lead)));
    setSheet((current) => (current?.id === next.id ? next : current));
  }

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  async function exportLeads(format: "xlsx" | "pdf") {
    setExporting(format);
    setError("");
    try {
      const params = new URLSearchParams({ q: query, status, projectId, assignee, format });
      const response = await fetch(`/api/leads/export?${params.toString()}`);
      if (response.status === 401) {
        // Full navigation clears in-memory state once the session cookie is gone.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
        return;
      }
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not export the leads.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = format === "pdf" ? "leads.pdf" : "leads.xlsx";
      link.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not export the leads.");
    } finally {
      setExporting("");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Calling list"
        title={role === "executive" ? "Your numbers" : "Lead list"}
        text="Open a row, dial the number, then save interested, not interested, visited, and a remark."
        action={<Button onClick={() => setAdding(true)}>Add lead</Button>}
      />
      {error ? (
        <div className="mb-4">
          <Banner>{error}</Banner>
        </div>
      ) : null}
      <div className="mb-4 grid gap-3 rounded-3xl border border-line bg-card p-4 lg:grid-cols-[1.4fr_repeat(3,minmax(0,1fr))]">
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search name, number, project, remark"
          aria-label="Search leads"
        />
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
        <Select
          value={projectId}
          onChange={(event) => {
            setProjectId(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by project"
        >
          <option value="all">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </Select>
        {role === "executive" ? (
          <div />
        ) : (
          <Select
            value={assignee}
            onChange={(event) => {
              setAssignee(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by executive"
          >
            <option value="all">All executives</option>
            {role === "admin" ? <option value="unassigned">Unassigned</option> : null}
            {executives.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="rounded-2xl border border-line bg-card px-4 py-2 text-sm">
          <span className="font-medium text-ink">{loading ? "—" : total}</span>
          <span className="text-ink/65"> {total === 1 ? "lead" : "leads"}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" disabled={Boolean(exporting) || total === 0} onClick={() => exportLeads("xlsx")}>
            {exporting === "xlsx" ? "Preparing…" : "Export Excel"}
          </Button>
          <Button variant="ghost" disabled={Boolean(exporting) || total === 0} onClick={() => exportLeads("pdf")}>
            {exporting === "pdf" ? "Preparing…" : "Export PDF"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:hidden">
        {leads.map((lead) => (
          <article key={lead.id} className="rounded-3xl border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <LeadPhoto id={lead.id} show={lead.hasImage} className="h-16 w-16" />
                <div className="min-w-0">
                  <h2 className="font-medium">{lead.name}</h2>
                  <p className="mt-1 text-sm text-ink/70">{formatPhone(lead.phone)}</p>
                </div>
              </div>
              <StatusBadge status={lead.status} />
            </div>
            <p className="mt-3 text-sm">{lead.projectLabel || "No project yet"}</p>
            {lead.email ? <p className="mt-1 text-sm text-ink/70">{lead.email}</p> : null}
            {lead.location ? <p className="mt-1 text-sm text-ink/70">{lead.location}</p> : null}
            {lead.budget ? <p className="mt-1 text-sm text-ink/70">Budget {lead.budget}</p> : null}
            {lead.source === "form" ? <p className="mt-1 text-sm text-copper">Website form</p> : null}
            {role !== "executive" ? <p className="mt-1 text-sm text-ink/60">{lead.assignedToName}</p> : null}
            {lead.remark ? <p className="mt-2 text-sm text-ink/75">{lead.remark}</p> : null}
            <Button className="mt-4 w-full" onClick={() => setSheet(lead)}>
              Call
            </Button>
          </article>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-3xl border border-line bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-ink/55">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Number</th>
              <th className="px-4 py-3 font-medium">Project</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {role !== "executive" ? <th className="px-4 py-3 font-medium">Executive</th> : null}
              <th className="px-4 py-3 font-medium">Remark</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">
                  <span className="flex items-center gap-3">
                    <LeadPhoto id={lead.id} show={lead.hasImage} className="h-10 w-10" />
                    {lead.name}
                  </span>
                </td>
                <td className="px-4 py-3">{formatPhone(lead.phone)}</td>
                <td className="px-4 py-3">
                  {lead.projectLabel || "—"}
                  {lead.email ? <span className="mt-1 block text-ink/60">{lead.email}</span> : null}
                  {lead.location ? <span className="mt-1 block text-ink/60">{lead.location}</span> : null}
                  {lead.budget ? <span className="mt-1 block text-ink/60">Budget {lead.budget}</span> : null}
                  {lead.source === "form" ? <span className="mt-1 block text-copper">Website form</span> : null}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={lead.status} />
                </td>
                {role !== "executive" ? <td className="px-4 py-3">{lead.assignedToName}</td> : null}
                <td className="max-w-56 truncate px-4 py-3 text-ink/70">{lead.remark || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <Button onClick={() => setSheet(lead)}>Call</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && leads.length === 0 ? (
        <p className="mt-4 rounded-3xl border border-dashed border-line bg-card px-5 py-10 text-center text-sm text-ink/60">
          No leads match this view.
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink/65">
        <p>{loading ? "Loading leads…" : `Showing ${from}–${to} of ${total}`}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2">
            <span>Show</span>
            <span className="w-24">
              <Select
                value={String(pageSize)}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Leads per page"
              >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
                <option value="100">100</option>
              </Select>
            </span>
          </label>
          <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Previous
          </Button>
          <Button variant="ghost" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>
            Next
          </Button>
        </div>
      </div>

      {sheet ? (
        <CallSheet
          lead={sheet}
          projects={projects}
          executives={executives}
          role={role}
          onClose={() => setSheet(null)}
          onChange={patchLead}
        />
      ) : null}
      {adding ? (
        <AddLead
          role={role}
          projects={projects}
          executives={executives}
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            setPage(1);
            setQuery("");
            setStatus("all");
            setProjectId("all");
            setAssignee("all");
            setRefreshKey((current) => current + 1);
          }}
        />
      ) : null}
    </div>
  );
}

function CallSheet({
  lead,
  projects,
  executives,
  role,
  onClose,
  onChange,
}: {
  lead: LeadRow;
  projects: ProjectRow[];
  executives: Person[];
  role: Role;
  onClose: () => void;
  onChange: (lead: LeadRow) => void;
}) {
  const [outcome, setOutcome] = useState(initialOutcome(lead.status));
  const [remark, setRemark] = useState(lead.remark);
  const [projectId, setProjectId] = useState(lead.projectId ?? "");
  const [assignee, setAssignee] = useState(lead.assignedToId ?? "");
  const [history, setHistory] = useState<RemarkEntry[]>([]);
  const [calls, setCalls] = useState(lead.callCount);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancel = false;
    api<{ remarks: RemarkEntry[] }>(`/api/leads/${lead.id}`)
      .then((data) => {
        if (!cancel) setHistory(data.remarks);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [lead.id]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!outcome) {
      setError("Choose interested, not interested, or visited.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, string> = { status: outcome, remark };
      if (projectId !== (lead.projectId ?? "")) payload.projectId = projectId;
      if (role !== "executive" && assignee !== (lead.assignedToId ?? "")) payload.assignedToId = assignee;
      const data = await api<{ lead: LeadRow; remarks: RemarkEntry[] }>(`/api/leads/${lead.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setHistory(data.remarks);
      onChange(data.lead);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the update.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={lead.name} subtitle="Dial, then record what the caller said." onClose={onClose}>
      <form onSubmit={save} className="grid gap-4">
        {error ? <Banner>{error}</Banner> : null}
        <LeadPhoto id={lead.id} show={lead.hasImage} className="h-48 w-full" />
        <a
          href={telHref(lead.phone)}
          className="rounded-2xl bg-forest px-4 py-4 text-center text-lg font-medium text-white"
          onClick={() => {
            void api<{ callCount: number; lastCallAt: string }>(`/api/leads/${lead.id}/call`, { method: "POST" })
              .then((result) => {
                setCalls(result.callCount);
                onChange({ ...lead, callCount: result.callCount, lastCallAt: result.lastCallAt });
              })
              .catch(() => undefined);
          }}
        >
          Dial {formatPhone(lead.phone)}
        </a>
        <p className="text-xs text-ink/55">
          {calls === 1 ? "1 call" : `${calls} calls`} · last {formatWhen(lead.lastCallAt)}
        </p>
        {lead.email ? <p className="text-sm">{lead.email}</p> : null}
        {lead.location ? <p className="text-sm">{lead.location}</p> : null}
        {lead.budget ? <p className="text-sm">Budget {lead.budget}</p> : null}
        {lead.source === "form" ? <p className="text-sm text-copper">Came in from the website form.</p> : null}
        <div className="grid gap-2 sm:grid-cols-3">
          {CALL_OUTCOMES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={outcome === item.id}
              onClick={() => setOutcome(item.id)}
              className={`rounded-2xl border px-3 py-3 text-sm font-medium ${outcome === item.id ? "border-forest bg-moss text-forest" : "border-line bg-white"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Field label="Interested project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">No linked project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>
        {role !== "executive" ? (
          <Field label="Assign to executive">
            <Select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
              {role === "admin" ? <option value="">Unassigned</option> : null}
              {executives.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="Remark">
          <TextArea
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
            maxLength={500}
            placeholder="Site visit on Sunday, wants a 2BHK"
          />
        </Field>
        {history.length ? (
          <div className="grid gap-2">
            <p className="text-sm font-medium">Earlier notes</p>
            {history.slice(0, 4).map((entry, index) => (
              <p key={`${entry.at}-${index}`} className="rounded-xl bg-paper px-3 py-2 text-sm text-ink/75">
                <span className="font-medium text-ink">{entry.byName}</span> · {formatWhen(entry.at)}
                {entry.text ? ` — ${entry.text}` : ""}
              </p>
            ))}
          </div>
        ) : null}
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save update"}
        </Button>
      </form>
    </Modal>
  );
}

function LeadPhoto({ id, show, className }: { id: string; show: boolean; className: string }) {
  if (!show) return null;
  return (
    // Same-origin photo. The browser sends the session cookie; next/image would not add a useful optimization here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/leads/${id}/image`} alt="" className={`shrink-0 rounded-2xl object-cover ${className}`} />
  );
}

function AddLead({
  role,
  projects,
  executives,
  onClose,
  onCreated,
}: {
  role: Role;
  projects: ProjectRow[];
  executives: Person[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [projectId, setProjectId] = useState("");
  const [remark, setRemark] = useState("");
  const [assignee, setAssignee] = useState(role === "team_leader" ? executives[0]?.id ?? "" : "");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);

  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setReading(true);
    setError("");
    try {
      setImage(await readPhotoFile(file));
    } catch (caught) {
      setImage("");
      setError(caught instanceof Error ? caught.message : "That photo could not be read.");
    } finally {
      setReading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          name,
          phone,
          projectId,
          remark,
          ...(image ? { image } : {}),
          ...(role === "executive" ? {} : { assignedToId: assignee }),
        }),
      });
      onCreated();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add the lead.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Capture a lead" subtitle="Name and number are enough to put someone on the list." onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        {error ? <Banner>{error}</Banner> : null}
        <Field label="Name">
          <Input value={name} onChange={(event) => setName(event.target.value)} required />
        </Field>
        <Field label="Number">
          <Input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" required />
        </Field>
        <Field label="Interested project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">No project yet</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>
        {role !== "executive" ? (
          <Field label="Assign to executive">
            <Select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
              {role === "admin" ? <option value="">Leave unassigned</option> : null}
              {executives.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="Remark">
          <TextArea value={remark} onChange={(event) => setRemark(event.target.value)} maxLength={500} />
        </Field>
        <div>
          <p className="mb-1.5 text-sm font-medium text-ink">
            Photo <span className="font-normal text-ink/50">optional</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="soft" onClick={() => cameraRef.current?.click()} disabled={reading}>
              Take photo
            </Button>
            <Button type="button" variant="ghost" onClick={() => libraryRef.current?.click()} disabled={reading}>
              Choose image
            </Button>
            {image ? (
              <Button type="button" variant="ghost" onClick={() => setImage("")} disabled={reading}>
                Remove
              </Button>
            ) : null}
          </div>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={onPhoto}
          />
          <input ref={libraryRef} type="file" accept="image/*" className="sr-only" onChange={onPhoto} />
          {image ? (
            // Preview of a photo the user just picked. The stored copy is served from the app.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="Selected lead photo" className="mt-3 h-40 w-full rounded-2xl object-cover" />
          ) : (
            <p className="mt-2 text-xs leading-5 text-ink/55">
              {reading ? "Reading the photo…" : "On a phone, Take photo opens the camera."}
            </p>
          )}
        </div>
        <Button type="submit" disabled={saving || reading}>
          {saving ? "Saving…" : "Add lead"}
        </Button>
      </form>
    </Modal>
  );
}
