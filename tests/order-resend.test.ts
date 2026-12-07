import { once } from "node:events";
import { createServer } from "node:http";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const fixture = `test-order-resend-${crypto.randomUUID()}`;
const savedEmail = `${fixture}@example.com`;
const otherEmail = `${fixture}-other@example.com`;
const stubPort = Number(process.env.TEST_RESEND_PORT || 43123);
const sends: { key: string | undefined; payload: { to: string; text: string } }[] = [];
const accepted = new Map<string, string>();
let behavior: "accept" | "reject" | "hold" | "timeout" = "accept";
let cookie: string;
let shopperId: string;
let otherId: string;

const provider = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const key = request.headers["idempotency-key"] as string;
  sends.push({ key, payload: JSON.parse(Buffer.concat(chunks).toString()) });

  if (behavior === "hold") await once(provider, "release");
  if (behavior === "reject") {
    response.writeHead(422).end();
    return;
  }
  const id = accepted.get(key) ?? crypto.randomUUID();
  accepted.set(key, id);
  if (behavior === "timeout") return;
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ id }));
});

beforeAll(async () => {
  provider.listen(stubPort, "127.0.0.1");
  await once(provider, "listening");

  const signIn = await fetch(new URL("/api/auth/sign-in", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.TEST_USER_EMAIL, password: process.env.TEST_USER_PASSWORD }),
  });
  expect(signIn.status).toBe(200);
  cookie = signIn.headers.get("set-cookie")!.split(";")[0];

  const [shopper] = await sql<{ id: string }[]>`select id from auth.users where email = ${process.env.TEST_USER_EMAIL!}`;
  shopperId = shopper.id;
  const [other] = await sql<{ id: string }[]>`
    insert into auth.users (id, email) values (gen_random_uuid(), ${otherEmail}) returning id
  `;
  otherId = other.id;
});

afterAll(async () => {
  provider.closeAllConnections();
  provider.close();
  try {
    await sql`delete from orders where full_name = ${fixture}`;
    await sql`delete from auth.users where email = ${otherEmail}`;
  } finally {
    await sql.end();
  }
});

async function createOrder(status: "paid" | "pending" = "paid", owner = shopperId) {
  const [order] = await sql<{ id: string }[]>`
    insert into orders (user_id, payment_status, full_name, street_address, postcode, city, contact_email)
    values (${owner}, ${status}, ${fixture}, 'Testgatan 1', '111 22', 'Stockholm', ${savedEmail})
    returning id
  `;
  return order.id;
}

function resend(orderId: string, session?: string) {
  return fetch(new URL(`/api/orders/${orderId}/resend`, baseUrl), {
    method: "POST",
    headers: session ? { Cookie: session } : {},
  });
}

test("A8 requires sign-in and only lets the owner resend a paid order", async () => {
  const paid = await createOrder();
  const foreign = await createOrder("paid", otherId);
  const pending = await createOrder("pending");
  const count = sends.length;

  expect((await resend(paid)).status).toBe(401);
  expect((await resend(foreign, cookie)).status).toBe(404);
  expect((await resend(pending, cookie)).status).toBe(409);
  expect(sends).toHaveLength(count);
});

test("A8 concurrent requests make one send and start a one-minute cooldown on acceptance", async () => {
  const paid = await createOrder();
  const count = sends.length;
  behavior = "hold";
  const first = resend(paid, cookie);

  try {
    await expect.poll(() => sends.length, {
      timeout: 3_000,
      message: "Start Next.js with RESEND_EMAIL_URL pointing to the local test stub.",
    }).toBe(count + 1);
    const second = await resend(paid, cookie);
    expect(second.status).toBe(409);
    expect(await second.json()).toMatchObject({ error: "A confirmation email is already being sent." });
  } finally {
    provider.emit("release");
    behavior = "accept";
  }

  expect((await first).status).toBe(200);
  expect(sends[count].payload.to).toBe(savedEmail);
  const cooldown = await resend(paid, cookie);
  expect(cooldown.status).toBe(429);
  const seconds = Number(cooldown.headers.get("Retry-After"));
  expect(seconds).toBeGreaterThan(0);
  expect(seconds).toBeLessThanOrEqual(60);
  expect(await cooldown.json()).toMatchObject({ retryAfter: seconds });
  expect(sends).toHaveLength(count + 1);

  await sql`update orders set last_email_sent_at = now() - interval '61 seconds' where id = ${paid}`;
  expect((await resend(paid, cookie)).status).toBe(200);
  expect(sends[count + 1].key).not.toBe(sends[count].key);
});

test("A8 retries a timed-out send with the original payload and key", async () => {
  const paid = await createOrder();
  const count = sends.length;
  const acceptedCount = accepted.size;
  behavior = "timeout";

  try {
    const timeout = await resend(paid, cookie);
    expect(timeout.status).toBe(503);
    expect(await timeout.json()).toMatchObject({ error: "We couldn’t confirm the send. Please try again." });
  } finally {
    behavior = "accept";
  }

  expect((await resend(paid, cookie)).status).toBe(200);
  expect(sends).toHaveLength(count + 2);
  expect(sends[count].key).toBeTruthy();
  expect(sends[count + 1]).toEqual(sends[count]);
  expect(accepted.size).toBe(acceptedCount + 1);
});

test("A8 reuses an uncertain automatic send but issues a fresh key after rejection", async () => {
  const paid = await createOrder();
  const count = sends.length;
  const key = `order-confirmation/${paid}/automatic`;
  const message = {
    from: "receipts@example.com",
    to: savedEmail,
    subject: "Original order confirmation",
    text: "Original checkout snapshot",
  };
  await sql`
    insert into order_email_attempts (order_id, kind, idempotency_key, claim_expires_at, outcome, message_payload)
    values (${paid}, 'automatic', ${key}, now(), 'uncertain', ${sql.json(message)})
  `;

  behavior = "reject";
  try {
    const rejected = await resend(paid, cookie);
    expect(rejected.status).toBe(503);
    expect(await rejected.json()).toMatchObject({ error: "The confirmation email could not be sent. Please try again." });
  } finally {
    behavior = "accept";
  }
  expect(sends[count]).toEqual({ key, payload: message });
  expect((await resend(paid, cookie)).status).toBe(200);
  expect(sends[count + 1].key).not.toBe(key);
});

test("A8 respects the cooldown from an automatic confirmation", async () => {
  const paid = await createOrder();
  const count = sends.length;
  await sql`update orders set last_email_sent_at = now() where id = ${paid}`;
  expect((await resend(paid, cookie)).status).toBe(429);
  expect(sends).toHaveLength(count);
});

test("A8 starts a fresh send when the uncertain attempt is older than 24 hours", async () => {
  const paid = await createOrder();
  const count = sends.length;
  const oldKey = `order-confirmation/${paid}/automatic`;
  await sql`
    insert into order_email_attempts
      (order_id, kind, idempotency_key, started_at, claim_expires_at, outcome, message_payload)
    values
      (${paid}, 'automatic', ${oldKey}, now() - interval '25 hours', now(), 'uncertain', '{}'::jsonb)
  `;

  expect((await resend(paid, cookie)).status).toBe(200);
  expect(sends).toHaveLength(count + 1);
  expect(sends[count].key).not.toBe(oldKey);
});
