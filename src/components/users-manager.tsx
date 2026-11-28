"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Banner, Button, Field, Input, Modal, PageHeader, Select } from "@/components/ui";
import { ROLES, roleLabel } from "@/lib/constants";
import { api } from "@/lib/client-api";
import { collectSubtree } from "@/lib/tree";
import type { Role } from "@/lib/types";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  managerId: string | null;
  managerName: string | null;
  active: boolean;
  reportCount: number;
  leadCount: number;
};

type Draft = {
  id: string | null;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: Role;
  managerId: string;
  active: boolean;
};

const emptyDraft: Draft = {
  id: null,
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "executive",
  managerId: "",
  active: true,
};

export function UsersManager() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const data = await api<{ users: ManagedUser[] }>("/api/users");
    setUsers(data.users);
  }

  useEffect(() => {
    let cancel = false;
    api<{ users: ManagedUser[] }>("/api/users")
      .then((data) => {
        if (!cancel) setUsers(data.users);
      })
      .catch((caught) => {
        if (!cancel) setError(caught instanceof Error ? caught.message : "Could not load people.");
      });
    return () => {
      cancel = true;
    };
  }, []);

  const managers = useMemo(() => {
    if (!draft || draft.role === "admin") return [];
    const blocked = new Set(draft.id ? collectSubtree(draft.id, users) : []);
    return users.filter((person) => {
      if (!person.active || blocked.has(person.id)) return false;
      if (draft.role === "executive") return person.role === "team_leader";
      return person.role === "admin" || person.role === "team_leader";
    });
  }, [draft, users]);

  function openEdit(person: ManagedUser) {
    setFormError("");
    setDraft({
      id: person.id,
      name: person.name,
      email: person.email,
      phone: person.phone,
      password: "",
      role: person.role,
      managerId: person.managerId ?? "",
      active: person.active,
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.id && draft.password.length < 8) {
      setFormError("Use a password of at least 8 characters.");
      return;
    }
    setSaving(true);
    setFormError("");
    const payload = {
      name: draft.name,
      email: draft.email,
      phone: draft.phone,
      role: draft.role,
      managerId: draft.role === "admin" ? "" : draft.managerId,
      active: draft.active,
      ...(draft.password ? { password: draft.password } : {}),
    };
    try {
      if (draft.id) {
        await api(`/api/users/${draft.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await api("/api/users", { method: "POST", body: JSON.stringify(payload) });
      }
      setDraft(null);
      await load();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Could not save this person.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(person: ManagedUser) {
    setError("");
    try {
      await api(`/api/users/${person.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !person.active }),
      });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update this person.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Users"
        text="Admins create every account. Put a team leader under an admin or under another team leader. Put each executive under a team leader."
        action={
          <Button
            onClick={() => {
              setFormError("");
              setDraft(emptyDraft);
            }}
          >
            Add person
          </Button>
        }
      />
      {error ? (
        <div className="mb-4">
          <Banner>{error}</Banner>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-3xl border border-line bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-ink/55">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Reports to</th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">Direct reports</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {users.map((person) => (
              <tr key={person.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium">{person.name}</p>
                  <p className="text-ink/55">{person.email}</p>
                </td>
                <td className="px-4 py-3">
                  {roleLabel(person.role)}
                  {person.active ? "" : " · inactive"}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">{person.managerName || "—"}</td>
                <td className="hidden px-4 py-3 lg:table-cell">{person.reportCount}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => openEdit(person)}>
                      Edit
                    </Button>
                    <Button variant="ghost" onClick={() => toggle(person)}>
                      {person.active ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft ? (
        <Modal title={draft.id ? "Edit person" : "Add person"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="grid gap-4">
            {formError ? <Banner>{formError}</Banner> : null}
            <Field label="Name">
              <Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={draft.email}
                onChange={(event) => setDraft({ ...draft, email: event.target.value })}
                required
              />
            </Field>
            <Field label="Phone">
              <Input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
            </Field>
            <Field label={draft.id ? "New password" : "Password"}>
              <Input
                type="password"
                value={draft.password}
                onChange={(event) => setDraft({ ...draft, password: event.target.value })}
                placeholder={draft.id ? "Leave blank to keep the current password" : ""}
                required={!draft.id}
              />
            </Field>
            <Field label="Role">
              <Select
                value={draft.role}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    role: event.target.value as Role,
                    managerId: event.target.value === "admin" ? "" : draft.managerId,
                  })
                }
              >
                {ROLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
            {draft.role === "admin" ? (
              <p className="text-sm text-ink/60">Admins sit at the top and do not report to anyone.</p>
            ) : (
              <Field label="Reports to">
                <Select
                  value={draft.managerId}
                  onChange={(event) => setDraft({ ...draft, managerId: event.target.value })}
                  required
                >
                  <option value="">Choose a manager</option>
                  {managers.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} · {roleLabel(person.role)}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save person"}
            </Button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
