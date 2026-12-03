"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type ProfileFormProps = {
  fullName: string;
  phoneNumber: string;
};

export default function ProfileForm({ fullName, phoneNumber }: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(fullName);
  const [phone, setPhone] = useState(phoneNumber);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNameError("");
    setSaved(false);
    setPending(true);

    try {
      const response = await fetch("/api/account/personal-details", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: name, phoneNumber: phone }),
      });
      const result = await response.json();

      if (response.status === 400) {
        setNameError(result.error);
      } else if (response.ok) {
        setName(result.fullName);
        setPhone(result.phoneNumber ?? "");
        setSaved(true);
        router.refresh();
      } else {
        setError(result.error ?? "Could not save your details. Please try again.");
      }
    } catch {
      setError("Could not save your details. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={saveProfile} className="mt-6 grid max-w-lg gap-5 text-sm">
      <label className="grid gap-2">
        Full name
        <input
          name="fullName"
          autoComplete="name"
          aria-required="true"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "full-name-error" : undefined}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError("");
            setSaved(false);
          }}
          disabled={pending}
          className="border border-stone-400 px-3 py-2"
        />
        {nameError && <span id="full-name-error" role="alert" className="text-red-800">{nameError}</span>}
      </label>
      <label className="grid gap-2">
        Phone number (optional)
        <input
          name="phoneNumber"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setSaved(false);
          }}
          disabled={pending}
          className="border border-stone-400 px-3 py-2"
        />
      </label>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {saved && <p role="status">Your personal details were saved.</p>}
      <button type="submit" disabled={pending} className="justify-self-start bg-ink px-5 py-3 text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
