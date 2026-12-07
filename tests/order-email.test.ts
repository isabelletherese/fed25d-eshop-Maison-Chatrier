import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { sql } from '../lib/db';
import { sendPaidOrderConfirmation } from '../lib/order-email';

vi.mock('server-only', () => ({}));

const fixture = `test-order-email-${crypto.randomUUID()}`;
const guestEmail = `${fixture}-guest@example.com`;
const savedAccountEmail = `${fixture}-old@example.com`;
const currentAccountEmail = process.env.TEST_USER_EMAIL!;
const sends: {
  key: string | undefined;
  body: { to: string; subject: string; text: string };
}[] = [];
let providerStatus = 200;
let accountId: string;
let sizeId: string;

const provider = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  sends.push({
    key: request.headers['idempotency-key'] as string | undefined,
    body: JSON.parse(Buffer.concat(chunks).toString()),
  });
  response.writeHead(providerStatus, { 'Content-Type': 'application/json' });
  response.end(
    JSON.stringify(
      providerStatus === 200
        ? { id: crypto.randomUUID() }
        : { message: 'Rejected' },
    ),
  );
});

beforeAll(async () => {
  provider.listen(0, '127.0.0.1');
  await once(provider, 'listening');
  vi.stubEnv(
    'RESEND_EMAIL_URL',
    `http://127.0.0.1:${(provider.address() as AddressInfo).port}/emails`,
  );
  vi.stubEnv('RESEND_API_KEY', 'test-resend-key');
  vi.stubEnv('RESEND_FROM_EMAIL', 'receipts@example.com');

  const [account] = await sql<
    { id: string }[]
  >`select id from auth.users where email = ${currentAccountEmail}`;
  accountId = account.id;

  await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [product] = await transaction<{ id: string }[]>`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values (${fixture}, ${fixture}, 'tops', 'Ivory', 'Test fit', array['/catalog/shell.jpg'], 99900,
        (select coalesce(max(collection_position), 0) + 1 from products))
      returning id
    `;
    const [size] = await transaction<{ id: string }[]>`
      insert into product_sizes (product_id, size, stock)
      values (${product.id}, 'M', 2)
      returning id
    `;
    sizeId = size.id;
  });
});

afterAll(async () => {
  provider.close();
  vi.unstubAllEnvs();
  try {
    await sql`delete from orders where full_name = ${fixture}`;
    await sql`delete from products where slug = ${fixture}`;
  } finally {
    await sql.end();
  }
});

async function createOrder(
  status: 'paid' | 'pending',
  email: string,
  userId: string | null = null,
) {
  return sql.begin(async (transaction) => {
    const [order] = await transaction<{ id: string }[]>`
      insert into orders
        (user_id, payment_status, full_name, street_address, postcode, city, contact_email, discount_ore)
      values (${userId}, ${status}, ${fixture}, 'Testgatan 1', '111 22', 'Stockholm', ${email}, 5000)
      returning id
    `;
    await transaction`
      insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
      values (${order.id}, ${sizeId}, ${`${fixture}-snapshot`}, 'M', 10000, 2)
    `;
    return order.id;
  });
}

function readAttempts(orderId: string) {
  return sql`
    select outcome, kind, message_payload, idempotency_key, payment_status, last_email_sent_at
    from orders left join order_email_attempts on order_email_attempts.order_id = orders.id
    where orders.id = ${orderId}
  `;
}

test('A7 sends the paid guest and account snapshots to their distinct saved recipients', async () => {
  const guest = await createOrder('paid', guestEmail);
  const account = await createOrder('paid', savedAccountEmail, accountId);
  expect(currentAccountEmail).not.toBe(savedAccountEmail);

  expect(await sendPaidOrderConfirmation(guest)).toBe('accepted');
  expect(await sendPaidOrderConfirmation(account)).toBe('accepted');
  expect(await sendPaidOrderConfirmation(guest)).toBe('accepted');
  expect(sends.map(({ body }) => body.to)).toEqual([
    guestEmail,
    savedAccountEmail,
  ]);

  for (const [index, order] of [guest, account].entries()) {
    const { body, key } = sends[index];
    expect(body.subject).toContain(order);
    expect(body.text).toContain(`Order number: ${order}`);
    expect(body.text).toContain(`${fixture}-snapshot — Size M — Quantity 2`);
    expect(body.text.replace(/\s/g, ' ')).toContain('Paid total: 150,00 SEK');
    expect(key).toBeTruthy();
    expect(await readAttempts(order)).toMatchObject([
      {
        outcome: 'accepted',
        kind: 'automatic',
        message_payload: body,
        idempotency_key: key,
        last_email_sent_at: expect.any(Date),
      },
    ]);
  }
});

test('A7 skips a pending order and records a rejected send without updating the send time', async () => {
  const pending = await createOrder('pending', guestEmail);
  const paid = await createOrder('paid', guestEmail);
  const sendCount = sends.length;

  expect(await sendPaidOrderConfirmation(pending)).toBe('failed');
  expect(sends).toHaveLength(sendCount);
  expect(await readAttempts(pending)).toMatchObject([
    { outcome: null, last_email_sent_at: null },
  ]);

  providerStatus = 422;
  expect(await sendPaidOrderConfirmation(paid)).toBe('failed');
  expect(sends).toHaveLength(sendCount + 1);
  expect(await readAttempts(paid)).toMatchObject([
    {
      outcome: 'failed',
      payment_status: 'paid',
      last_email_sent_at: null,
    },
  ]);
});

test('A7 records an uncertain provider response and keeps the original retry details', async () => {
  const paid = await createOrder('paid', guestEmail);
  const sendCount = sends.length;

  providerStatus = 503;
  expect(await sendPaidOrderConfirmation(paid)).toBe('uncertain');
  expect(await sendPaidOrderConfirmation(paid)).toBe('uncertain');
  expect(sends).toHaveLength(sendCount + 1);
  expect(await readAttempts(paid)).toMatchObject([
    {
      outcome: 'uncertain',
      message_payload: sends[sendCount].body,
      idempotency_key: sends[sendCount].key,
      last_email_sent_at: null,
    },
  ]);
});
