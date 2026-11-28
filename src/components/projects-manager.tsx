"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Banner, Button, Field, Input, Modal, PageHeader, Select, TextArea } from "@/components/ui";
import { PROJECT_STATUSES, PROJECT_TYPES, projectStatusLabel, projectTypeLabel } from "@/lib/constants";
import { api } from "@/lib/client-api";
import { formatInr } from "@/lib/format";
import type { ProjectRow, ProjectStatus, ProjectType, Role } from "@/lib/types";

type Draft = {
  id: string | null;
  name: string;
  location: string;
  city: string;
  type: ProjectType;
  priceFrom: string;
  status: ProjectStatus;
  description: string;
};

const emptyDraft: Draft = {
  id: null,
  name: "",
  location: "",
  city: "",
  type: "apartment",
  priceFrom: "",
  status: "active",
  description: "",
};

export function ProjectsManager({ role }: { role: Role }) {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const canEdit = role === "admin";

  async function load() {
    const data = await api<{ projects: ProjectRow[] }>("/api/projects");
    setProjects(data.projects);
  }

  useEffect(() => {
    let cancel = false;
    api<{ projects: ProjectRow[] }>("/api/projects")
      .then((data) => {
        if (!cancel) setProjects(data.projects);
      })
      .catch((caught) => {
        if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load projects.");
      });
    return () => {
      cancel = true;
    };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFormError("");
    const payload = { ...draft, priceFrom: Number(draft.priceFrom) };
    try {
      if (draft.id) {
        await api(`/api/projects/${draft.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await api("/api/projects", { method: "POST", body: JSON.stringify(payload) });
      }
      setDraft(null);
      await load();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Could not save the project.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(project: ProjectRow) {
    if (!window.confirm(`Remove ${project.name}?`)) return;
    setError("");
    try {
      await api(`/api/projects/${project.id}`, { method: "DELETE" });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove the project.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Inventory"
        title="Projects"
        text="These are the developments an executive can mark as the interested project on a call."
        action={canEdit ? <Button onClick={() => { setFormError(""); setDraft(emptyDraft); }}>Add project</Button> : null}
      />
      {error ? (
        <div className="mb-4">
          <Banner>{error}</Banner>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <article key={project.id} className="flex flex-col rounded-3xl border border-line bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-copper">
              {projectStatusLabel(project.status)} · {projectTypeLabel(project.type)}
            </p>
            <h2 className="mt-2 font-serif text-2xl">{project.name}</h2>
            <p className="mt-1 text-sm text-ink/65">
              {project.location}, {project.city}
            </p>
            <p className="mt-4 font-medium">From {formatInr(project.priceFrom)}</p>
            {project.description ? <p className="mt-2 text-sm leading-6 text-ink/70">{project.description}</p> : null}
            {canEdit ? (
              <div className="mt-5 flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFormError("");
                    setDraft({
                      id: project.id,
                      name: project.name,
                      location: project.location,
                      city: project.city,
                      type: project.type,
                      priceFrom: String(project.priceFrom),
                      status: project.status,
                      description: project.description,
                    });
                  }}
                >
                  Edit
                </Button>
                <Button variant="ghost" onClick={() => remove(project)}>
                  Remove
                </Button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {draft ? (
        <Modal title={draft.id ? "Edit project" : "Add project"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="grid gap-4">
            {formError ? <Banner>{formError}</Banner> : null}
            <Field label="Name">
              <Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Location">
                <Input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} required />
              </Field>
              <Field label="City">
                <Input value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} required />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type">
                <Select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as ProjectType })}>
                  {PROJECT_TYPES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select
                  value={draft.status}
                  onChange={(event) => setDraft({ ...draft, status: event.target.value as ProjectStatus })}
                >
                  {PROJECT_STATUSES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Starting price (INR)">
              <Input
                type="number"
                min={0}
                value={draft.priceFrom}
                onChange={(event) => setDraft({ ...draft, priceFrom: event.target.value })}
                required
              />
            </Field>
            <Field label="Description">
              <TextArea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
            </Field>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save project"}
            </Button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
