"use client";

import { useState } from "react";

export default function SignOutButton({ className = "underline" }: { className?: string }) {
  const [error, setError] = useState(false);

  async function signOut() {
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (response.ok) {
        window.location.reload();
        return;
      }
    } catch {
      // Show the same retry message when the request cannot reach the server.
    }
    setError(true);
  }

  return (
    <>
      <button type="button" onClick={signOut} className={className}>Sign out</button>
      {error && <p role="alert">Could not sign out. Please try again.</p>}
    </>
  );
}
