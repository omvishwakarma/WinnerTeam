"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { DayPunch } from "@/components/day-punch";
import { InstallApp } from "@/components/install-app";
import { Logo } from "@/components/logo";
import { NotificationToggle } from "@/components/notification-toggle";
import { roleLabel } from "@/lib/constants";
import type { Role } from "@/lib/types";

type IconName = "home" | "calls" | "todo" | "team" | "people" | "projects" | "more";

const links: { href: string; label: string; short: string; icon: IconName; roles: Role[] }[] = [
  { href: "/dashboard", label: "Overview", short: "Home", icon: "home", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/leads", label: "Calling list", short: "Calls", icon: "calls", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/tasks", label: "To-do", short: "To-do", icon: "todo", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/team", label: "Team", short: "Team", icon: "team", roles: ["admin", "team_leader"] },
  { href: "/dashboard/projects", label: "Projects", short: "Projects", icon: "projects", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/users", label: "People", short: "People", icon: "people", roles: ["admin"] },
  { href: "/dashboard/attendance", label: "Attendance", short: "Attendance", icon: "team", roles: ["admin"] },
  { href: "/dashboard/alerts", label: "Alerts", short: "Alerts", icon: "todo", roles: ["admin"] },
  { href: "/dashboard/upload", label: "Bulk upload", short: "Upload", icon: "projects", roles: ["admin"] },
];

function isActive(href: string, pathname: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}

function Icon({ name }: { name: IconName }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6">
      {name === "home" ? <path {...common} d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" /> : null}
      {name === "calls" ? (
        <path
          {...common}
          d="M8 4h2l1.5 3.5-1.7 1a12 12 0 0 0 5.7 5.7l1-1.7L20 14v2a2 2 0 0 1-2.2 2A16 16 0 0 1 4 6.2 2 2 0 0 1 6 4z"
        />
      ) : null}
      {name === "todo" ? (
        <>
          <rect {...common} x="5" y="4" width="14" height="16" rx="2" />
          <path {...common} d="M8 9h8M8 13h8M8 17h5" />
        </>
      ) : null}
      {name === "team" ? (
        <>
          <circle {...common} cx="9" cy="9" r="2.2" />
          <circle {...common} cx="16" cy="10" r="1.8" />
          <path {...common} d="M4.5 18c.6-2.4 2.4-3.5 4.5-3.5s3.9 1.1 4.5 3.5M14 14.6c1.3-.4 2.6-.2 3.6.8.6.6 1 1.6 1.2 2.6" />
        </>
      ) : null}
      {name === "people" ? (
        <>
          <circle {...common} cx="12" cy="8" r="2.4" />
          <path {...common} d="M6 19c.8-3 2.8-4.5 6-4.5s5.2 1.5 6 4.5" />
        </>
      ) : null}
      {name === "projects" ? <path {...common} d="M4 20V9l8-5 8 5v11M9 20v-6h6v6" /> : null}
      {name === "more" ? (
        <>
          <circle cx="6" cy="12" r="1.3" fill="currentColor" />
          <circle cx="12" cy="12" r="1.3" fill="currentColor" />
          <circle cx="18" cy="12" r="1.3" fill="currentColor" />
        </>
      ) : null}
    </svg>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: { id: string; name: string; email: string; role: Role };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [morePath, setMorePath] = useState<string | null>(null);
  const moreOpen = morePath === pathname;
  const visible = links.filter((link) => link.roles.includes(user.role));
  const fourth =
    user.role === "admin"
      ? visible.find((link) => link.href === "/dashboard/users")
      : user.role === "team_leader"
        ? visible.find((link) => link.href === "/dashboard/team")
        : visible.find((link) => link.href === "/dashboard/projects");
  const tabs = [
    visible.find((link) => link.href === "/dashboard"),
    visible.find((link) => link.href === "/dashboard/leads"),
    visible.find((link) => link.href === "/dashboard/tasks"),
    fourth,
  ].filter((link) => link !== undefined);
  const tabHrefs = new Set(tabs.map((link) => link.href));
  const moreLinks = visible.filter((link) => !tabHrefs.has(link.href));
  const moreActive = moreOpen || moreLinks.some((link) => isActive(link.href, pathname));
  const title = visible.find((link) => isActive(link.href, pathname))?.short ?? "Home";

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const desktopNav = (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 pt-4">
        <div className="overflow-hidden rounded-2xl bg-white px-3 py-2">
          <Logo />
        </div>
      </div>
      <nav className="grid gap-1 px-3">
        {visible.map((link) => {
          const active = isActive(link.href, pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-xl px-3 py-2.5 text-sm ${active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-white/10 p-4">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs text-white/60">{user.email}</p>
        <p className="mt-1 text-xs text-white/80">{roleLabel(user.role)}</p>
        {user.role === "admin" ? null : <DayPunch userId={user.id} />}
        <NotificationToggle />
        <InstallApp tone="dark" />
        <button type="button" onClick={logout} className="mt-3 text-sm text-white/80 underline-offset-2 hover:underline">
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] bg-forest md:block">{desktopNav}</aside>
      <div className="md:pl-[260px]">
        <header className="sticky top-0 z-20 border-b border-line bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
          <div className="flex h-14 items-center px-4">
            <p className="font-serif text-2xl tracking-tight">{title}</p>
          </div>
        </header>
        <main className="px-4 py-5 pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:px-8 md:py-8">{children}</main>
      </div>

      {moreOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-[#1c1915]/45 md:hidden"
          aria-label="Close more"
          onClick={() => setMorePath(null)}
        />
      ) : null}
      <section
        className={`fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 max-h-[70vh] overflow-y-auto rounded-t-3xl border border-line bg-card px-4 pb-5 pt-3 shadow-2xl md:hidden ${moreOpen ? "block" : "hidden"}`}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        {moreLinks.length ? (
          <nav className="grid gap-1">
            {moreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-2xl px-3 py-3 text-sm font-medium ${isActive(link.href, pathname) ? "bg-moss text-forest" : "text-ink"}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ) : null}
        <div className={`${moreLinks.length ? "mt-3 border-t border-line pt-3" : ""}`}>
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-ink/60">
            {user.email} · {roleLabel(user.role)}
          </p>
          {user.role === "admin" ? null : <DayPunch userId={user.id} tone="light" />}
          <NotificationToggle tone="light" />
          <InstallApp />
          <button type="button" onClick={logout} className="mt-3 text-sm text-forest underline-offset-2 hover:underline">
            Sign out
          </button>
        </div>
      </section>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-forest pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="grid h-[4.25rem] grid-cols-5">
          {tabs.map((link) => {
            const active = isActive(link.href, pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? "text-white" : "text-white/55"}`}
              >
                <Icon name={link.icon} />
                {link.short}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMorePath(moreOpen ? null : pathname)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${moreActive ? "text-white" : "text-white/55"}`}
            aria-expanded={moreOpen}
          >
            <Icon name="more" />
            More
          </button>
        </div>
      </nav>
    </div>
  );
}
