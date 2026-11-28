"use client";

import { useEffect, useSyncExternalStore } from "react";
import { formatClock } from "@/lib/day";
import { api } from "@/lib/client-api";

type Mine = { loginAt: string; logoutAt: string | null } | null;
type PunchState = { mine: Mine | undefined; message: string; pending: boolean };

let userId = "";
let state: PunchState = { mine: undefined, message: "", pending: false };
const listeners = new Set<() => void>();

function emit(next: PunchState) {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function load(id: string) {
  if (userId === id) return;
  userId = id;
  emit({ mine: undefined, message: "", pending: false });
  api<{ mine: Mine }>(`/api/attendance`)
    .then((data) => {
      if (userId !== id) return;
      emit({ mine: data.mine, message: "", pending: false });
    })
    .catch((caught) => {
      if (userId !== id) return;
      emit({
        mine: null,
        message: caught instanceof Error ? caught.message : "Could not load today.",
        pending: false,
      });
    });
}

async function punch(action: "login" | "logout") {
  const id = userId;
  emit({ ...state, message: "", pending: true });
  try {
    const data = await api<{ loginAt: string; logoutAt: string | null }>("/api/attendance", {
      method: "POST",
      body: JSON.stringify({ action }),
    });
    if (userId !== id) return;
    emit({ mine: { loginAt: data.loginAt, logoutAt: data.logoutAt }, message: "", pending: false });
  } catch (caught) {
    if (userId !== id) return;
    emit({
      ...state,
      pending: false,
      message: caught instanceof Error ? caught.message : "Could not save attendance.",
    });
  }
}

export function DayCard({ userId: id }: { userId: string }) {
  const current = useSyncExternalStore(subscribe, () => state, () => state);

  useEffect(() => {
    load(id);
  }, [id]);

  const action =
    current.mine === undefined ? null : current.mine === null ? "login" : current.mine.logoutAt ? null : "logout";

  return (
    <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-card p-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-copper">Today</p>
        <h2 className="mt-1 font-serif text-2xl">Daily attendance</h2>
        <p className="mt-1 text-sm text-ink/70">
          {current.mine
            ? `Logged in at ${formatClock(current.mine.loginAt)}${current.mine.logoutAt ? `. Logged out at ${formatClock(current.mine.logoutAt)}.` : ". You are still logged in."}`
            : current.mine === null
              ? "Log in when you start work, and log out when you finish."
              : "Checking today’s attendance."}
        </p>
        {current.message ? <p className="mt-2 text-sm text-clay">{current.message}</p> : null}
      </div>
      {action ? (
        <button
          type="button"
          disabled={current.pending}
          onClick={() => punch(action)}
          className="rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {action === "login" ? "Log in for today" : "Log out for today"}
        </button>
      ) : current.mine?.logoutAt ? (
        <p className="rounded-full bg-moss px-4 py-2 text-sm font-medium text-forest">Day finished</p>
      ) : null}
    </section>
  );
}

export function DayPunch({ userId: id, tone = "dark" }: { userId: string; tone?: "dark" | "light" }) {
  const current = useSyncExternalStore(subscribe, () => state, () => state);

  useEffect(() => {
    load(id);
  }, [id]);

  const action =
    current.mine === undefined ? null : current.mine === null ? "login" : current.mine.logoutAt ? null : "logout";

  return (
    <div className="mt-4">
      <p className={`text-xs ${tone === "dark" ? "text-white/70" : "text-ink/65"}`}>
        {current.mine
          ? `In ${formatClock(current.mine.loginAt)}${current.mine.logoutAt ? ` · Out ${formatClock(current.mine.logoutAt)}` : ""}`
          : current.mine === null
            ? "Not logged in today"
            : "Today"}
      </p>
      {action ? (
        <button
          type="button"
          disabled={current.pending}
          onClick={() => punch(action)}
          className={`mt-2 w-full rounded-full px-3 py-2 text-sm font-medium disabled:opacity-60 ${tone === "dark" ? "bg-white text-forest" : "bg-forest text-white"}`}
        >
          {action === "login" ? "Log in for today" : "Log out for today"}
        </button>
      ) : null}
      {current.message ? (
        <p className={`mt-2 text-xs leading-5 ${tone === "dark" ? "text-white/75" : "text-ink/65"}`}>{current.message}</p>
      ) : null}
    </div>
  );
}
