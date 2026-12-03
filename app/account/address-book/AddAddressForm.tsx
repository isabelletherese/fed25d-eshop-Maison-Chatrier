"use client";

import { useState } from "react";
import AddressForm from "./AddressForm";

export default function AddAddressForm() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  if (open) {
    return (
      <div className="border border-stone-300 bg-[#faf9f6] p-5 sm:p-8">
        <AddressForm
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            setSaved(true);
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <button type="button" className="bg-ink px-5 py-3 text-sm text-white" onClick={() => {
        setSaved(false);
        setOpen(true);
      }}>
        Add address
      </button>
      {saved && <p role="status" className="mt-4 text-sm">Address saved.</p>}
    </div>
  );
}
