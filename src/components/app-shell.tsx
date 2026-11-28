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

const links: { href: string; label: string; roles: Role[] }[] = [
  { href: "/dashboard", label: "Overview", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/leads", label: "Calling list", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/team", label: "Team", roles: ["admin", "team_leader"] },
  { href: "/dashboard/projects", label: "Projects", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/tasks", label: "To-do", roles: ["admin", "team_leader", "executive"] },
  { href: "/dashboard/users", label: "People", roles: ["admin"] },
  { href: "/dashboard/attendance", label: "Attendance", roles: ["admin"] },
  { href: "/dashboard/alerts", label: "Alerts", roles: ["admin"] },
  { href: "/dashboard/upload", label: "Bulk upload", roles: ["admin"] },
];

export function AppShell({
  user,
  children,
}: {
  user: { id: string; name: string; email: string; role: Role };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const nav = (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 pt-4">
        <div className="overflow-hidden rounded-2xl bg-white px-3 py-2">
          <Logo />
        </div>
      </div>
      <nav className="grid gap-1 px-3">
        {links
          .filter((link) => link.roles.includes(user.role))
          .map((link) => {
            const active = link.href === "/dashboard" ? pathname === link.href : pathname.startsWith(link.href);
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
        <button
          type="button"
          onClick={logout}
          className="mt-3 text-sm text-white/80 underline-offset-2 hover:underline"
        >
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] bg-forest md:block">{nav}</aside>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-[#1c1915]/45 md:hidden"
          aria-label="Close menu"
          onClick={() => setOpenPath(null)}
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] bg-forest transition md:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        {nav}
      </aside>
      <div className="md:pl-[260px]">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/95 px-4 py-3 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setOpenPath(pathname)}
            className="rounded-full border border-line bg-card px-3 py-1.5 text-sm"
          >
            Menu
          </button>
          <Logo className="h-auto w-40" />
          <span className="w-14" />
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
