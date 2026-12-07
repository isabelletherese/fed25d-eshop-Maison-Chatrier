import "server-only";
import type { TransactionSql } from "postgres";
import { z } from "zod";
import { sql } from "./db";
import { emailTimeoutMs, sendEmail, type EmailOutcome } from "./integrations/email";

const sek = new Intl.NumberFormat("en-SE", {
  style: "currency",
  currency: "SEK",
  currencyDisplay: "code",
});

// Leave time to record the result after the provider's timeout.
const claimMs = emailTimeoutMs + 10_000;

type Order = {
  user_id: string | null;
  payment_status: string | null;
  contact_email: string | null;
  discount_ore: number;
};

type Message = {
  from: string;
  to: string | null;
  subject: string;
  text: string;
};

type Attempt = {
  id: string;
  idempotency_key: string;
  message_payload: Message;
  claim: string;
};

type SendRequest = { kind: "automatic" } | { kind: "resend"; shopperId: string };

type SendResult =
  | { status: EmailOutcome | "unavailable" | "unpaid" | "in_progress" }
  | { status: "cooldown"; seconds: number };

async function readMessage(transaction: TransactionSql, orderId: string, order: Order): Promise<Message> {
  const items = await transaction<{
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

  return {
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
}

async function sendOrderConfirmation(orderId: string, request: SendRequest): Promise<SendResult> {
  if (!z.uuid().safeParse(orderId).success) return { status: "unavailable" };

  const { kind } = request;
  const claimed = await sql.begin(async (transaction): Promise<Attempt | SendResult> => {
    // All senders use the same order lock to decide which attempt can proceed.
    const [order] = await transaction<Order[]>`
      select user_id, payment_status, contact_email, discount_ore
      from orders where id = ${orderId} for update
    `;
    if (!order || (request.kind === "resend" && order.user_id !== request.shopperId)) {
      return { status: "unavailable" };
    }
    if (order.payment_status !== "paid") return { status: "unpaid" };

    const [active] = await transaction`
      select id from order_email_attempts
      where order_id = ${orderId} and outcome = 'in_progress'
        and claim_expires_at > statement_timestamp()
    `;
    if (active) return { status: "in_progress" };

    if (kind === "automatic") {
      const [previous] = await transaction<{ outcome: EmailOutcome | "in_progress" }[]>`
        select outcome from order_email_attempts where order_id = ${orderId} and kind = 'automatic'
      `;
      if (previous) return { status: previous.outcome === "in_progress" ? "uncertain" : previous.outcome };

      // A resend may already have reached the provider before the webhook reaches Accounts.
      const [resend] = await transaction<{ outcome: EmailOutcome | "in_progress" }[]>`
        select outcome from order_email_attempts
        where order_id = ${orderId} and kind = 'resend' and outcome <> 'failed'
        order by started_at desc, id desc
        limit 1
      `;
      if (resend) return { status: resend.outcome === "accepted" ? "accepted" : "uncertain" };
    } else {
      const [cooldown] = await transaction<{ seconds: number }[]>`
        select ceil(extract(epoch from
          (last_email_sent_at + interval '1 minute' - statement_timestamp())
        ))::integer as seconds
        from orders
        where id = ${orderId} and last_email_sent_at + interval '1 minute' > statement_timestamp()
      `;
      if (cooldown) return { status: "cooldown", seconds: cooldown.seconds };

      const [previous] = await transaction<{ id: string; can_retry: boolean }[]>`
        select id, outcome in ('uncertain', 'in_progress')
          and started_at + interval '24 hours' > statement_timestamp() as can_retry
        from order_email_attempts
        where order_id = ${orderId}
        order by started_at desc, id desc
        limit 1
      `;
      if (previous?.can_retry) {
        const [attempt] = await transaction<Attempt[]>`
          update order_email_attempts
          set outcome = 'in_progress',
              claim_expires_at = statement_timestamp() + ${claimMs} * interval '1 millisecond'
          where id = ${previous.id}
          returning id, idempotency_key, message_payload, claim_expires_at::text as claim
        `;
        return attempt;
      }
    }

    const message = await readMessage(transaction, orderId, order);
    const idempotencyKey = kind === "automatic"
      ? `order-confirmation/${orderId}/automatic`
      : `order-confirmation/${orderId}/${crypto.randomUUID()}`;
    const [attempt] = await transaction<Attempt[]>`
      insert into order_email_attempts
        (order_id, kind, idempotency_key, started_at, claim_expires_at, outcome, message_payload)
      values
        (${orderId}, ${kind}, ${idempotencyKey}, statement_timestamp(),
         statement_timestamp() + ${claimMs} * interval '1 millisecond', 'in_progress', ${sql.json(message)})
      returning id, idempotency_key, message_payload, claim_expires_at::text as claim
    `;
    return attempt;
  });

  if ("status" in claimed) return claimed;

  const outcome = await sendEmail(claimed.message_payload, claimed.idempotency_key);
  return sql.begin(async (transaction): Promise<SendResult> => {
    await transaction`select id from orders where id = ${orderId} for update`;
    const [attempt] = await transaction`
      update order_email_attempts set outcome = ${outcome}
      where id = ${claimed.id} and claim_expires_at = ${claimed.claim}::timestamptz
        and claim_expires_at > statement_timestamp()
      returning id
    `;
    if (!attempt) return { status: "uncertain" };

    if (outcome === "accepted") {
      await transaction`update orders set last_email_sent_at = statement_timestamp() where id = ${orderId}`;
    }
    return { status: outcome };
  });
}

export async function sendPaidOrderConfirmation(orderId: string): Promise<EmailOutcome> {
  const { status } = await sendOrderConfirmation(orderId, { kind: "automatic" });
  if (status === "accepted" || status === "failed" || status === "uncertain") return status;
  return status === "in_progress" ? "uncertain" : "failed";
}

export function resendOrderConfirmation(orderId: string, shopperId: string): Promise<SendResult> {
  return sendOrderConfirmation(orderId, { kind: "resend", shopperId });
}
