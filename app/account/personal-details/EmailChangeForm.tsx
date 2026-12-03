"use client";

import { useState, type FormEvent } from "react";

export default function EmailChangeForm({ pendingEmail }: { pendingEmail?: string }) {
  const [requestedEmail, setRequestedEmail] = useState(pendingEmail);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function requestEmailChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/account/email-change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (response.ok) {
        setRequestedEmail(result.pendingEmail);
        form.reset();
      } else {
        setError(result.error);
      }
    } catch {
      setError("Could not request an email change. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={requestEmailChange} className="mt-6 grid max-w-lg gap-5 text-sm">
      {requestedEmail && (
        <p role="status" className="wrap-anywhere">
          Email change pending for {requestedEmail}. Follow the confirmation instructions in your email.
        </p>
      )}
      <label className="grid gap-2">
        New email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          disabled={submitting}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "email-change-error" : undefined}
          className="border border-stone-400 px-3 py-2"
        />
      </label>
      {error && <p id="email-change-error" role="alert" className="text-red-800">{error}</p>}
      <button type="submit" disabled={submitting} className="justify-self-start bg-ink px-5 py-3 text-white disabled:opacity-60">
        {submitting ? "Sending…" : "Request email change"}
      </button>
    </form>
  );
}
