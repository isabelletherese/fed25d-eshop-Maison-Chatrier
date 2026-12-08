import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export type PaymentItem = { product_name: string; size: string; unit_price_ore: number; quantity: number };

const checkoutSession = z.object({
  id: z.string().startsWith("cs_test_"),
  client_secret: z.string().min(1),
});

export async function createPaymentSession(order: {
  id: string;
  contactEmail: string;
  returnUrl: string;
  items: PaymentItem[];
  discountOre: number;
}) {
  const stubPort = process.env.NODE_ENV === "development" && process.env.STRIPE_TEST_PORT;
  const apiKey = stubPort ? "sk_test_stub" : process.env.STRIPE_SECRET_KEY;
  if (!apiKey?.startsWith("sk_test_")) return { status: "rejected" } as const;

  const body = new URLSearchParams({
    mode: "payment",
    ui_mode: "embedded",
    redirect_on_completion: "always",
    return_url: order.returnUrl,
    customer_email: order.contactEmail,
    client_reference_id: order.id,
    "metadata[order_id]": order.id,
  });

  const orderSubtotal = order.items.reduce((total, item) => total + item.unit_price_ore * item.quantity, 0);
  let index = 0;
  let subtotal = 0;
  for (const item of order.items) {
    const previousSubtotal = subtotal;
    subtotal += item.unit_price_ore * item.quantity;
    const discount = order.discountOre
      ? Math.round(order.discountOre * subtotal / orderSubtotal)
        - Math.round(order.discountOre * previousSubtotal / orderSubtotal)
      : 0;
    const total = item.unit_price_ore * item.quantity - discount;
    const unitAmount = Math.floor(total / item.quantity);
    // Split the rounding remainder so Stripe charges the exact receipt total in öre.
    const extraUnits = total % item.quantity;
    const amounts = [
      { amount: unitAmount, quantity: item.quantity - extraUnits },
      { amount: unitAmount + 1, quantity: extraUnits },
    ];
    for (const { amount, quantity } of amounts) {
      if (!quantity) continue;
      const prefix = `line_items[${index++}]`;
      body.set(`${prefix}[price_data][currency]`, "sek");
      body.set(`${prefix}[price_data][unit_amount]`, String(amount));
      body.set(`${prefix}[price_data][product_data][name]`, `${item.product_name} · ${item.size}`);
      body.set(`${prefix}[quantity]`, String(quantity));
    }
  }

  try {
    const origin = stubPort ? `http://127.0.0.1:${Number(stubPort)}` : "https://api.stripe.com";
    const response = await fetch(`${origin}/v1/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Stripe-Version": "2025-02-24.acacia",
        "Idempotency-Key": `checkout-${order.id}`,
      },
      body,
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status === 401 || response.status === 403) return { status: "rejected" } as const;
    const payload = await response.json();
    if (response.status === 400 && payload?.error?.type === "invalid_request_error"
      && payload.error.code !== "idempotency_key_in_use") {
      return { status: "rejected" } as const;
    }
    const result = checkoutSession.safeParse(payload);
    if (response.ok && result.success) return { status: "created", session: result.data } as const;
  } catch {
    // Stripe may have created a session before the request failed.
  }
  return { status: "uncertain" } as const;
}

export function hasValidStripeSignature(body: string, header: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;

  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest();
  return parts.some((part) =>
    /^v1=[a-f0-9]{64}$/.test(part) && timingSafeEqual(expected, Buffer.from(part.slice(3), "hex"))
  );
}
