"use client";

import { useState, type FormEvent } from "react";
import { Banner, Button, PageHeader } from "@/components/ui";
import { api } from "@/lib/client-api";

type Result = {
  created: number;
  failedCount: number;
  failed: { row: number; message: string }[];
};

export function UploadPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Choose a CSV file first.");
      return;
    }
    setPending(true);
    setError("");
    setResult(null);
    const body = new FormData();
    body.set("file", file);
    try {
      const data = await api<Result>("/api/upload", { method: "POST", body });
      setResult(data);
      setFile(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Import"
        title="Bulk upload"
        text="Upload a CSV with name, number, status, interested project, executive email, and remark. Matching project names and executive emails are linked. Unknown project names are kept as text."
        action={
          <a href="/leads-template.csv" className="rounded-full border border-line bg-card px-4 py-2.5 text-sm font-medium">
            Download template
          </a>
        }
      />
      <form onSubmit={submit} className="max-w-xl rounded-3xl border border-line bg-card p-5">
        <div className="grid gap-3 text-sm text-ink/70">
          <p>Headers: name, number, status, interested_project, assigned_email, remark</p>
          <p>Status values: new, interested, not interested, visited</p>
          <p>assigned_email must belong to an active executive. Leave it blank to keep the row unassigned.</p>
        </div>
        <label className="mt-5 block rounded-2xl border border-dashed border-line bg-paper px-4 py-8 text-center">
          <span className="text-sm font-medium">{file ? file.name : "Choose a .csv file"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="mt-3 block w-full text-sm"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>
        {error ? (
          <div className="mt-4">
            <Banner>{error}</Banner>
          </div>
        ) : null}
        {result ? (
          <div className="mt-4">
            <Banner tone="ok">
              Added {result.created} lead{result.created === 1 ? "" : "s"}.
              {result.failedCount ? ` ${result.failedCount} row${result.failedCount === 1 ? "" : "s"} skipped.` : ""}
            </Banner>
            {result.failed.length ? (
              <ul className="mt-3 grid gap-1 text-sm text-clay">
                {result.failed.map((item) => (
                  <li key={`${item.row}-${item.message}`}>
                    Row {item.row}: {item.message}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <Button type="submit" className="mt-5" disabled={pending}>
          {pending ? "Uploading…" : "Upload leads"}
        </Button>
      </form>
    </div>
  );
}
