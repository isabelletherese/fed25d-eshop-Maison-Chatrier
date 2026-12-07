"use client";

import { useState } from "react";

export default function ResendConfirmation({ orderId }: { orderId: string }) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  async function resend() {
    setSending(true);
    setMessage("");

    try {
      const response = await fetch(`/api/orders/${orderId}/resend`, { method: "POST" });
      const result = await response.json();

      if (response.status === 429) {
        const unit = result.retryAfter === 1 ? "second" : "seconds";
        setMessage(`Please wait ${result.retryAfter} ${unit} before sending again.`);
      } else {
        setMessage(result.message ?? result.error ?? "The confirmation email could not be sent.");
      }
    } catch {
      setMessage("We couldn’t confirm the send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={resend}
        disabled={sending}
        className="relative z-10 whitespace-nowrap text-xs hover:underline focus-visible:underline disabled:text-stone-600"
      >
        {sending ? "Sending…" : "Send again"}
      </button>
      <p role="status" className="basis-full text-right text-xs empty:hidden">{message}</p>
    </>
  );
}
