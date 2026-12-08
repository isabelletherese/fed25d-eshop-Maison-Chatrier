"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import AddressForm, { type AddressValues } from "./AddressForm";

type AddressCardProps = {
  addressId: string;
  isPreferred: boolean;
  isOnlyAddress: boolean;
  address: AddressValues;
  children: ReactNode;
};

export default function AddressCard({ addressId, isPreferred, isOnlyAddress, address, children }: AddressCardProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const [savingPreference, startPreferenceChange] = useTransition();
  const [preferenceError, setPreferenceError] = useState("");

  function changePreference(isPreferred: boolean) {
    setPreferenceError("");
    startPreferenceChange(async () => {
      try {
        const response = await fetch(`/api/account/addresses/${addressId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPreferred }),
        });
        if (!response.ok) throw new Error("Preference save failed");
        router.refresh();
      } catch {
        setPreferenceError("Could not save your preference. Please try again.");
      }
    });
  }

  async function deleteAddress() {
    setDeleting(true);
    setError("");

    try {
      const response = await fetch(`/api/account/addresses/${addressId}`, { method: "DELETE" });
      if (response.ok) {
        router.refresh();
        return;
      }
      const result = await response.json();
      setError(result.error ?? "Could not delete your address. Please try again.");
    } catch {
      setError("Could not delete your address. Please try again.");
    }
    setDeleting(false);
  }

  return (
    <li className="border border-stone-300 bg-[#faf9f6] p-5 text-sm wrap-anywhere sm:p-6">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-2xl">{address.fullName}</h2>
        {!editing && (
          <button type="button" className="shrink-0 text-xs hover:underline" onClick={() => {
            setUpdated(false);
            setEditing(true);
          }}>
            Edit <span aria-hidden="true">↗</span>
          </button>
        )}
      </div>
      {children}
      <label className="mt-4 flex w-fit items-center gap-2">
        <input
          type="checkbox"
          checked={isPreferred}
          disabled={savingPreference || isOnlyAddress}
          onChange={(event) => changePreference(event.target.checked)}
          className="size-4 accent-ink"
        />
        Preferred address
      </label>
      {preferenceError && <p role="alert" className="mt-2 text-red-800">{preferenceError}</p>}
      {updated && <p role="status" className="mt-3">Address updated.</p>}
      {editing && (
        <div className="mt-5 border-t border-stone-300 pt-5">
          <div hidden={confirming}>
            <AddressForm
              addressId={addressId}
              initialValues={address}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setUpdated(true);
                setEditing(false);
              }}
              onDelete={() => {
                setError("");
                setConfirming(true);
              }}
            />
          </div>
          {confirming && (
            <div role="group" aria-label="Confirm address deletion">
              <p>Delete this saved address?</p>
              <div className="mt-3 flex flex-wrap gap-4">
                <button type="button" disabled={deleting} onClick={deleteAddress} className="bg-ink px-4 py-2 text-white disabled:opacity-60">
                  {deleting ? "Deleting…" : "Delete address"}
                </button>
                <button type="button" disabled={deleting} onClick={() => setConfirming(false)} className="underline">Cancel</button>
              </div>
              {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
