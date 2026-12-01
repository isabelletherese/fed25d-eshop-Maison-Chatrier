"use client";

import { useState, type FormEvent } from "react";

export default function SignUpForm({ returnTo }: { returnTo?: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password"), returnTo }),
      });
      const result = await response.json();
      if (response.ok) setMessage(result.message);
      else setError(result.error);
    } catch {
      setError("Could not create your account. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (message) return <p role="status">{message}</p>;

  return (
    <form method="post" onSubmit={signUp} className="grid gap-5 text-sm">
      <label className="grid gap-2">
        Email
        <input name="email" type="email" autoComplete="email" required className="border border-stone-400 px-3 py-2" />
      </label>
      <label className="grid gap-2">
        Password
        <input name="password" type="password" autoComplete="new-password" required className="border border-stone-400 px-3 py-2" />
      </label>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button disabled={pending} className="bg-ink px-4 py-3 text-white disabled:opacity-60">
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
