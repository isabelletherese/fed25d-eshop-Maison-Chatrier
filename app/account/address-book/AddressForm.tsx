"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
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

export type AddressValues = {
  fullName: string;
  streetAddress: string;
  postcode: string;
  city: string;
  phoneNumber: string;
  countryCode: string;
  region: string;
};

type AddressFormProps = {
  addressId?: string;
  initialValues?: AddressValues;
  onCancel: () => void;
  onSaved: () => void;
  onDelete?: () => void;
};

export default function AddressForm({ addressId, initialValues, onCancel, onSaved, onDelete }: AddressFormProps) {
  const router = useRouter();
  const [countryCode, setCountryCode] = useState(initialValues?.countryCode ?? "SE");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const formId = useId();
  const countryId = `${formId}-countryCode`;

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError("");
    setFieldErrors({});

    try {
      const response = await fetch(addressId ? `/api/account/addresses/${addressId}` : "/api/account/addresses", {
        method: addressId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();

      if (response.ok) {
        onSaved();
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

  return (
    <form method="post" noValidate onSubmit={saveAddress} aria-label={addressId ? "Edit address" : "Add address"}>
      <h3 className="mb-6 font-serif text-3xl">{addressId ? "Edit address" : "Add address"}</h3>
      <fieldset disabled={pending} className="grid max-w-lg gap-5 text-sm">
        <div className="grid gap-2">
          <label htmlFor={countryId}>Country or territory</label>
          <select
            id={countryId}
            name="countryCode"
            autoComplete="shipping country"
            value={countryCode}
            onChange={(event) => {
              setCountryCode(event.target.value);
              setFieldErrors({});
            }}
            aria-invalid={Boolean(fieldErrors.countryCode)}
            aria-describedby={fieldErrors.countryCode ? `${countryId}-error` : undefined}
            className="w-full border border-stone-400 px-3 py-2"
            required
          >
            {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select>
          {fieldErrors.countryCode && <p id={`${countryId}-error`} role="alert" className="text-red-800">{fieldErrors.countryCode}</p>}
        </div>
        {fields.map((field) => {
          const message = fieldErrors[field.name];
          const inputId = `${formId}-${field.name}`;
          const swedishPostcode = field.name === "postcode" && countryCode === "SE";
          const optionalPostcode = field.name === "postcode" && !swedishPostcode;
          return (
            <div key={field.name} className="grid gap-2">
              <label htmlFor={inputId}>{field.label}{optionalPostcode && " (optional)"}</label>
              <input
                id={inputId}
                name={field.name}
                defaultValue={initialValues?.[field.name]}
                autoComplete={field.autoComplete}
                type={"type" in field ? field.type : "text"}
                inputMode={swedishPostcode ? "numeric" : undefined}
                required={"required" in field || swedishPostcode}
                aria-invalid={Boolean(message)}
                aria-describedby={message ? `${inputId}-error` : undefined}
                className="w-full border border-stone-400 px-3 py-2"
              />
              {message && <p id={`${inputId}-error`} role="alert" className="text-red-800">{message}</p>}
            </div>
          );
        })}
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <div className="flex flex-wrap gap-4">
          <button type="submit" className="bg-ink px-5 py-3 text-white disabled:opacity-60">
            {pending ? "Saving…" : addressId ? "Save changes" : "Save address"}
          </button>
          <button type="button" onClick={onCancel} className="px-3 py-3 underline">Cancel</button>
          {onDelete && <button type="button" onClick={onDelete} className="px-3 py-3 text-red-800 underline">Delete</button>}
        </div>
      </fieldset>
    </form>
  );
}
