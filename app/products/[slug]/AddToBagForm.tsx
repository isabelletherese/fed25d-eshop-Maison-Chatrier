"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { addToBag } from "@/lib/bag";

export default function AddToBagForm({ children }: { children: ReactNode }) {
  const [added, setAdded] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const productSizeId = new FormData(event.currentTarget).get("productSizeId");
    if (typeof productSizeId !== "string" || !productSizeId) return;

    addToBag(productSizeId, 1);
    setAdded(true);
  }

  return (
    <form className="mt-8" onChange={() => setAdded(false)} onSubmit={handleSubmit}>
      {children}
      <p role="status" className="mt-3 text-xs text-stone-600">
        {added && "Added to your bag."}
      </p>
    </form>
  );
}
