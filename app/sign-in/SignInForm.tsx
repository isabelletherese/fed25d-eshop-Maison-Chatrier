"use client";

import { useState, type FormEvent } from "react";

export default function SignInForm({ returnTo }: { returnTo?: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password"), returnTo }),
      });
      const result = await response.json();
      if (response.ok) {
        window.location.assign(result.returnTo);
        return;
      }
      setError(result.error);
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={signIn} className="grid gap-5 text-sm">
      <label className="grid gap-2">
        Email
        <input name="email" type="email" autoComplete="email" required className="border border-stone-400 px-3 py-2" />
      </label>
      <label className="grid gap-2">
        Password
        <input name="password" type="password" autoComplete="current-password" required className="border border-stone-400 px-3 py-2" />
      </label>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button disabled={pending} className="bg-ink px-4 py-3 text-white disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
