"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Banner, Button, Field, Input, Select } from "@/components/ui";
import { normalizePhone } from "@/lib/format";

type ProjectOption = { id: string; name: string; city: string };

function emailOk(value: string) {
  const email = value.trim();
  if (!email) return true;
  return email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function PublicLeadForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [projectId, setProjectId] = useState("");
  const [budget, setBudget] = useState("");
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [tried, setTried] = useState(false);

  const nameInvalid = tried && (name.trim().length < 2 || name.trim().length > 80);
  const phoneDigits = normalizePhone(phone);
  const phoneInvalid = tried && (phoneDigits.length < 10 || phoneDigits.length > 15);
  const emailInvalid = tried && !emailOk(email);

  useEffect(() => {
    let cancel = false;
    fetch("/api/public/projects")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { projects?: ProjectOption[] } | null) => {
        if (!cancel && data?.projects) setProjects(data.projects);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    const digits = normalizePhone(phone);
    if (name.trim().length < 2 || digits.length < 10 || digits.length > 15 || !emailOk(email)) {
      setError("Check the fields marked in red.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const company = (event.currentTarget as HTMLFormElement).elements.namedItem("company");
      const response = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          location,
          projectId,
          budget,
          company: company instanceof HTMLInputElement ? company.value : "",
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not send your details.");
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send your details.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-8 rounded-3xl border border-line bg-card p-6">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-copper">Received</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">Thank you</h1>
        <p className="mt-3 text-sm leading-6 text-ink/70">
          Your details are with the team. Someone will call you on the number you shared.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-copper">Enquiry</p>
      <h1 className="mt-2 font-serif text-4xl tracking-tight">Tell us what you are looking for</h1>
      <p className="mt-2 text-sm leading-6 text-ink/65">Name and number are required. The other fields can wait.</p>
      <div className="mt-8 grid gap-4">
        {error ? <Banner>{error}</Banner> : null}
        <Field label="Name" required>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            required
            invalid={nameInvalid}
          />
        </Field>
        <Field label="Number" required>
          <Input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="tel"
            autoComplete="tel"
            required
            invalid={phoneInvalid}
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            invalid={emailInvalid}
          />
        </Field>
        <Field label="Location">
          <Input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            autoComplete="address-level2"
            maxLength={80}
            placeholder="Noida"
          />
        </Field>
        <Field label="Project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">No preference</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
                {project.city ? ` · ${project.city}` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Budget">
          <Input
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            maxLength={40}
            placeholder="80 lakh"
          />
        </Field>
        <input
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute left-[-9999px] h-0 w-0"
          defaultValue=""
        />
        <Button type="submit" disabled={pending} className="mt-2 w-full">
          {pending ? "Sending…" : "Send details"}
        </Button>
      </div>
    </form>
  );
}
