"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InstallApp } from "@/components/install-app";
import { Logo } from "@/components/logo";
import { Banner, Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/client-api";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-forest px-12 py-12 text-white lg:flex">
        <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white px-4 py-3">
          <Logo priority />
        </div>
        <div className="max-w-md">
          <p className="font-serif text-5xl leading-[1.05] tracking-tight">
            The calling desk for a real estate team.
          </p>
          <p className="mt-5 text-base leading-7 text-white/75">
            Admins load projects and numbers. Team leaders can sit under other team leaders.
            Executives call the list and mark what happened.
          </p>
        </div>
        <div className="grid max-w-sm gap-2 text-sm text-white/80">
          <p>Aditi Rao · Admin</p>
          <p className="pl-4">Priya Shah · Team leader</p>
          <p className="pl-8">Ankit Verma · Executive</p>
          <p className="pl-8">Rahul Desai · Team leader</p>
          <p className="pl-12">Neha Kapoor · Executive</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <form onSubmit={onSubmit} className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo priority />
          </div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-copper">Sign in</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">Open your desk</h1>
          <p className="mt-2 text-sm leading-6 text-ink/65">
            Use the account an admin created for you. Executives land on their own calling list.
          </p>
          <div className="mt-8 grid gap-4">
            {error ? <Banner>{error}</Banner> : null}
            <Field label="Email">
              <Input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Field>
            <Button type="submit" disabled={pending} className="mt-2 w-full">
              {pending ? "Signing in…" : "Sign in"}
            </Button>
            <InstallApp />
            <p className="text-center text-sm text-ink/60">
              Looking for a home?{" "}
              <Link href="/form" className="font-medium text-forest underline-offset-2 hover:underline">
                Send your details
              </Link>
            </p>
          </div>
        </form>
      </section>
    </main>
  );
}
