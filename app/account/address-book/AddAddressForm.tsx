"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { addressCountryCodes, addressCountryName } from "@/lib/address-countries";

const countries = addressCountryCodes
  .map((code) => ({ code, name: addressCountryName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

const fields = [
  { name: "fullName", label: "Recipient name", autoComplete: "shipping name", required: true },
  { name: "streetAddress", label: "Street address", autoComplete: "shipping street-address", required: true },
  { name: "postcode", label: "Postcode", autoComplete: "shipping postal-code" },
  { name: "city", label: "City", autoComplete: "shipping address-level2", required: true },
  { name: "region", label: "State, province or region (optional)", autoComplete: "shipping address-level1" },
  { name: "phoneNumber", label: "Phone number (optional)", autoComplete: "shipping tel", type: "tel" },
] as const;

export default function AddAddressForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [countryCode, setCountryCode] = useState("SE");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError("");
    setFieldErrors({});

    try {
      const response = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();

      if (response.ok) {
        setOpen(false);
        setSaved(true);
        router.refresh();
      } else if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      } else {
        setError(result.error ?? "Could not save your address. Please try again.");
      }
    } catch {
      setError("Could not save your address. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <div>
        <button type="button" className="bg-ink px-5 py-3 text-sm text-white" onClick={() => {
          setSaved(false);
          setCountryCode("SE");
          setError("");
          setFieldErrors({});
          setOpen(true);
        }}>
          Add address
        </button>
        {saved && <p role="status" className="mt-4 text-sm">Address saved.</p>}
      </div>
    );
  }

  return (
    <form method="post" noValidate onSubmit={saveAddress} className="border border-stone-300 bg-[#faf9f6] p-5 sm:p-8">
      <h2 className="mb-6 font-serif text-3xl">Add address</h2>
      <fieldset disabled={pending} className="grid max-w-lg gap-5 text-sm">
        <div className="grid gap-2">
          <label htmlFor="countryCode">Country or territory</label>
          <select
            id="countryCode"
            name="countryCode"
            autoComplete="shipping country"
            value={countryCode}
            onChange={(event) => {
              setCountryCode(event.target.value);
              setFieldErrors({});
            }}
            aria-invalid={Boolean(fieldErrors.countryCode)}
            aria-describedby={fieldErrors.countryCode ? "countryCode-error" : undefined}
            className="w-full border border-stone-400 px-3 py-2"
            required
          >
            {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select>
          {fieldErrors.countryCode && <p id="countryCode-error" role="alert" className="text-red-800">{fieldErrors.countryCode}</p>}
        </div>
        {fields.map((field) => {
          const message = fieldErrors[field.name];
          const swedishPostcode = field.name === "postcode" && countryCode === "SE";
          const optionalPostcode = field.name === "postcode" && !swedishPostcode;
          return (
            <div key={field.name} className="grid gap-2">
              <label htmlFor={field.name}>{field.label}{optionalPostcode && " (optional)"}</label>
              <input
                id={field.name}
                name={field.name}
                autoComplete={field.autoComplete}
                type={"type" in field ? field.type : "text"}
                inputMode={swedishPostcode ? "numeric" : undefined}
                required={"required" in field || swedishPostcode}
                aria-invalid={Boolean(message)}
                aria-describedby={message ? `${field.name}-error` : undefined}
                className="w-full border border-stone-400 px-3 py-2"
              />
              {message && <p id={`${field.name}-error`} role="alert" className="text-red-800">{message}</p>}
            </div>
          );
        })}
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <div className="flex flex-wrap gap-4">
          <button type="submit" className="bg-ink px-5 py-3 text-white disabled:opacity-60">
            {pending ? "Saving…" : "Save address"}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="px-3 py-3 underline">Cancel</button>
        </div>
      </fieldset>
    </form>
  );
}
