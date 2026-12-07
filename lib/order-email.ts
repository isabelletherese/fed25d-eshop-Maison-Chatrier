import "server-only";
import { z } from "zod";
import { sql } from "./db";
import { emailTimeoutMs, sendEmail, type EmailOutcome } from "./integrations/email";
const sek = new Intl.NumberFormat("en-SE", {
  style: "currency",
  currency: "SEK",
  currencyDisplay: "code",
});

export async function sendPaidOrderConfirmation(orderId: string): Promise<EmailOutcome> {
  if (!z.uuid().safeParse(orderId).success) return "failed";

  const [order] = await sql<{ contact_email: string | null; discount_ore: number }[]>`
    select contact_email, discount_ore from orders where id = ${orderId} and payment_status = 'paid'
  `;
  if (!order) return "failed";

  const items = await sql<{
    product_name: string;
    size: string;
    quantity: number;
    unit_price_ore: number;
  }[]>`
    select product_name, size, quantity, unit_price_ore
    from order_items where order_id = ${orderId}
    order by product_size_id
  `;
  const subtotal = items.reduce((sum, item) => sum + item.unit_price_ore * item.quantity, 0);
  const paidTotal = Math.max(0, subtotal - order.discount_ore);
  const message = {
    from: process.env.RESEND_FROM_EMAIL ?? "",
    to: order.contact_email,
    subject: `Order confirmation ${orderId}`,
    text: [
      `Order number: ${orderId}`,
      "",
      ...items.map((item) => `${item.product_name} — Size ${item.size} — Quantity ${item.quantity}`),
      "",
      `Paid total: ${sek.format(paidTotal / 100)}`,
    ].join("\n"),
  };

  const idempotencyKey = `order-confirmation/${orderId}/automatic`;
  const [attempt] = await sql<{ id: string }[]>`
    insert into order_email_attempts
      (order_id, kind, idempotency_key, claim_expires_at, outcome, message_payload)
    values
      (${orderId}, 'automatic', ${idempotencyKey},
       now() + ${emailTimeoutMs} * interval '1 millisecond', 'in_progress', ${sql.json(message)})
    on conflict do nothing
    returning id
  `;

  if (!attempt) {
    const [existing] = await sql<{ outcome: EmailOutcome | "in_progress" }[]>`
      select outcome from order_email_attempts where idempotency_key = ${idempotencyKey}
    `;
    return !existing || existing.outcome === "in_progress" ? "uncertain" : existing.outcome;
  }

  const outcome = await sendEmail(message, idempotencyKey);
  await sql.begin(async (transaction) => {
    await transaction`update order_email_attempts set outcome = ${outcome} where id = ${attempt.id}`;
    if (outcome === "accepted") {
      await transaction`update orders set last_email_sent_at = now() where id = ${orderId}`;
    }
  });

  return outcome;
}
