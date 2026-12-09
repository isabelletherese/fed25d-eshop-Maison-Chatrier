import { createHmac } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const slug = `test-order-${crypto.randomUUID()}`;
const prefillEmail = `${slug}-prefill@example.com`;
const foreignEmail = `${slug}@example.com`;
const address = { firstName: slug, lastName: "Shopper", streetAddress: "Testgatan 1", postcode: "111 22", city: "Stockholm", countryCode: "SE" };
const fullName = `${address.firstName} ${address.lastName}`;
let productId: string;
let smallId: string;
let mediumId: string;
let rejectionId: string;
let recoveryId: string;
let webhookProductId: string;
let webhookSizeId: string;
const recoverySessions = new Map<string, string>();
let cookie: string;
const sessions: { id: string; payload: URLSearchParams }[] = [];
const stripe = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const payload = new URLSearchParams(Buffer.concat(chunks).toString());
  if (payload.get("customer_email") === `${slug}-rejected@example.com`) {
    response.writeHead(400, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: { type: "invalid_request_error" } }));
    return;
  }
  let id = `cs_test_${crypto.randomUUID()}`;
  if (payload.get("customer_email") === `${slug}-timeout@example.com`) {
    const key = String(request.headers["idempotency-key"]);
    const existing = recoverySessions.get(key);
    if (!existing) {
      recoverySessions.set(key, id);
      return; // Stripe created the session, but the client never receives the response.
    }
    id = existing;
  }
  sessions.push({ id, payload });
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ id, client_secret: `${id}_secret_test` }));
});

beforeAll(async () => {
  if (!process.env.STRIPE_TEST_PORT) {
    throw new Error("Set STRIPE_TEST_PORT to the same port for the dev server and Vitest.");
  }
  stripe.listen(Number(process.env.STRIPE_TEST_PORT), "127.0.0.1");
  await once(stripe, "listening");

  const signIn = await fetch(new URL("/api/auth/sign-in", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.TEST_USER_EMAIL, password: process.env.TEST_USER_PASSWORD }),
  });
  expect(signIn.status).toBe(200);
  cookie = signIn.headers.get("set-cookie")!.split(";")[0];

  await sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
    const [product] = await transaction<{ id: string }[]>`
      insert into products
        (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
      values (${slug}, ${slug}, 'tops', 'Ivory', 'Test fit', array['/catalog/shell.jpg'], 125000,
        (select coalesce(max(collection_position), 0) + 1 from products))
      returning id
    `;
    productId = product.id;
    const sizes = await transaction<{ id: string; size: string }[]>`
      insert into product_sizes (product_id, size, stock)
      values (${productId}, 'S', 3), (${productId}, 'M', 1), (${productId}, 'L', 1), (${productId}, 'XS', 1)
      returning id, size
    `;
    smallId = sizes.find(({ size }) => size === "S")!.id;
    mediumId = sizes.find(({ size }) => size === "M")!.id;
    rejectionId = sizes.find(({ size }) => size === "XS")!.id;
    const [webhookSize] = await transaction<{ id: string; product_id: string }[]>`
      with product as (
        insert into products
          (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
        values (${slug + "-webhook"}, ${slug}, 'tops', 'Ivory', 'Test fit', array['/catalog/shell.jpg'], 125000,
          (select max(collection_position) + 1 from products))
        returning id
      )
      insert into product_sizes (product_id, size, stock)
      select id, 'S', 3 from product returning id, product_id
    `;
    webhookProductId = webhookSize.product_id;
    webhookSizeId = webhookSize.id;
    recoveryId = sizes.find(({ size }) => size === "L")!.id;
  });
});

afterAll(async () => {
  stripe.closeAllConnections();
  stripe.close();
  try {
    await sql`delete from orders where full_name = ${slug}`;
    await sql`delete from orders where full_name = ${fullName}`;
    await sql`delete from auth.users where email in (${foreignEmail}, ${prefillEmail})`;
    await sql`delete from products where slug in (${slug}, ${slug + "-webhook"})`;
  } finally {
    await sql.end();
  }
});

function place(items: { productSizeId: string; quantity: number }[],
  details: typeof address & {
    promoCode?: string; phoneNumber?: string; contactEmail?: string; isGift?: boolean; giftNote?: string;
    savePreferredAddress?: boolean;
  } = address, session = cookie) {
  return fetch(new URL("/api/orders", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: session },
    body: JSON.stringify({ items, ...details }),
  });
}

test("O2 lets a signed-out shopper open checkout and choose to sign in", async () => {
  const checkout = await fetch(new URL("/checkout", baseUrl), { redirect: "manual" });
  expect(checkout.status).toBe(200);
  const html = (await checkout.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  expect(html).toContain("Sign in or create an account");
  expect(html).not.toContain('name="savePreferredAddress"');
  expect(html).toContain('href="/sign-in?returnTo=/checkout"');
  const inputs = html.match(/<input[^>]*>/g) ?? [];
  for (const name of ["contactEmail", "firstName", "lastName", "streetAddress", "postcode", "city", "phoneNumber"]) {
    const input = inputs.find((tag) => tag.includes(`name="${name}"`));
    expect(input, name).toBeDefined();
    expect(input, name).not.toMatch(/\svalue="[^"]+"/);
  }
  expect(html).toContain("Continue to payment");
});

test("O2 rejects missing delivery fields and leaves stock intact when a size runs short", async () => {
  const items = [{ productSizeId: smallId, quantity: 1 }, { productSizeId: mediumId, quantity: 2 }];
  const missingEmail = await place(items, address, "");
  expect(missingEmail.status).toBe(400);
  expect(await missingEmail.json()).toMatchObject({ fields: ["contactEmail"] });

  const missing = await place(items, { ...address, postcode: " " });
  expect(missing.status).toBe(400);
  expect(await missing.json()).toMatchObject({ fields: ["postcode"] });

  const shortage = await place(items);
  expect(shortage.status).toBe(409);
  expect(await shortage.json()).toMatchObject({ productName: slug, size: "M" });
  expect(await sql`select id from orders where full_name = ${fullName}`).toHaveLength(0);
  expect(await sql`select size, stock from product_sizes where product_id = ${productId} order by size`)
    .toMatchObject([{ size: "L", stock: 1 }, { size: "M", stock: 1 }, { size: "S", stock: 3 }, { size: "XS", stock: 1 }]);
});

test("O2 and O3 save a guest gift order and limit confirmation to its browser", async () => {
  const contactEmail = `${slug}-guest@example.com`;
  const giftNote = "Happy birthday!";
  const count = sessions.length;
  const foreignDelivery = await place([{ productSizeId: mediumId, quantity: 1 }],
    { ...address, contactEmail, countryCode: "FR" }, "");
  expect(foreignDelivery.status).toBe(400);
  expect(await foreignDelivery.json()).toEqual({ error: "We only deliver within Sweden." });
  expect(await sql`select id from orders where full_name = ${fullName}`).toHaveLength(0);
  expect(sessions).toHaveLength(count);
  expect(await sql`select stock from product_sizes where id = ${mediumId}`).toEqual([{ stock: 1 }]);
  const items = [{ productSizeId: mediumId, quantity: 1 }];
  const [response, conflict] = (await Promise.all([
    place(items, { ...address, contactEmail, isGift: true, giftNote }, ""),
    place(items, { ...address, contactEmail, isGift: true, giftNote }, ""),
  ])).sort((a, b) => a.status - b.status);
  expect(response.status).toBe(201);
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toMatchObject({ productName: slug, size: "M" });
  expect(sessions).toHaveLength(count + 1);
  const session = sessions[count];
  expect(session.payload.get("customer_email")).toBe(contactEmail);
  expect(session.payload.get("ui_mode")).toBe("embedded");
  expect(session.payload.get("line_items[0][price_data][unit_amount]")).toBe("125000");
  const { confirmationUrl, clientSecret } = await response.json();
  expect(clientSecret).toBe(`${session.id}_secret_test`);
  const guestCookie = response.headers.get("set-cookie");
  expect(guestCookie).toContain("HttpOnly");
  const url = new URL(confirmationUrl, baseUrl);
  expect((await fetch(url)).status).toBe(404);
  expect((await fetch(url, { headers: { Cookie: cookie } })).status).toBe(404);
  const confirmation = await fetch(url, { headers: { Cookie: guestCookie!.split(";")[0] } });
  expect(confirmation.status).toBe(200);
  const confirmationHtml = await confirmation.text();
  expect(confirmationHtml).toContain("Order confirmation");
  expect(confirmationHtml).toContain(">Pending<");
  expect(/<a\b[^>]*href="\/"[^>]*>Back to home<\/a>/.test(confirmationHtml)).toBe(true);
  expect(url.pathname).toMatch(/^\/orders\/[\da-f-]+$/);
  const id = url.pathname.slice("/orders/".length);
  expect(await sql`select user_id, contact_email, is_gift, gift_note, payment_status, stripe_checkout_session_id from orders where id = ${id}`)
    .toMatchObject([{ user_id: null, contact_email: contactEmail, is_gift: true, gift_note: giftNote, payment_status: "pending", stripe_checkout_session_id: session.id }]);
});

test("O2 and O3 reserve stock and show a private price snapshot for an account order", async () => {
  const items = [{ productSizeId: smallId, quantity: 2 }];
  const invalid = await place(items, { ...address, promoCode: "INVALID" });
  expect(invalid.status).toBe(400);

  const phoneNumber = "+46 70 123 45 67";
  const response = await place(items, { ...address, contactEmail: foreignEmail, phoneNumber, promoCode: " maison10 " });
  const session = sessions.at(-1)!;
  expect(response.status).toBe(201);
  const { confirmationUrl } = await response.json();
  expect(confirmationUrl).toMatch(/^\/orders\/[\da-f-]+$/);
  const id = confirmationUrl.split("/").at(-1);
  expect(await sql`select full_name, phone_number, promo_code, discount_ore, contact_email, stripe_checkout_session_id from orders where id = ${id}`)
    .toMatchObject([{ full_name: fullName, phone_number: phoneNumber, promo_code: "MAISON10", discount_ore: 25000, contact_email: process.env.TEST_USER_EMAIL, stripe_checkout_session_id: session.id }]);
  expect(await sql`select stock from product_sizes where id = ${smallId}`).toMatchObject([{ stock: 3 }]);
  expect(session.payload.get("customer_email")).toBe(process.env.TEST_USER_EMAIL);
  expect(session.payload.get("line_items[0][price_data][unit_amount]")).toBe("112500");
  expect(session.payload.get("line_items[0][quantity]")).toBe("2");
  const history = await fetch(new URL("/orders", baseUrl), { headers: { Cookie: cookie } });
  expect(history.status).toBe(200);
  expect(await history.text()).toMatch(new RegExp(`View order ${id}.*?>Pending<`));

  await sql`update products set name = ${slug + "-renamed"}, price_ore = 200000 where id = ${productId}`;
  const confirmation = await fetch(new URL(confirmationUrl, baseUrl), { headers: { Cookie: cookie } });
  expect(confirmation.status).toBe(200);
  const html = (await confirmation.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[^>]*-->/g, "");
  expect(/<a\b[^>]*href="\/"[^>]*>Back to home<\/a>/.test(html)).toBe(true);
  expect(html).toContain(id);
  expect(html).toContain(slug);
  expect(html).toContain("Size S");
  expect(html).toContain("Quantity 2");
  expect(html).toMatch(/1[\s\u00a0]250,00/);
  expect(html).toContain("Discount (MAISON10)");
  expect(html).toMatch(/2[\s\u00a0]250,00/);
  expect(html).not.toContain(slug + "-renamed");

  const [foreign] = await sql<{ id: string }[]>`
    with shopper as (
      insert into auth.users (id, email) values (gen_random_uuid(), ${foreignEmail}) returning id
    )
    insert into orders (user_id, full_name, street_address, postcode, city)
    select id, ${slug}, 'Testgatan 2', '111 22', 'Stockholm' from shopper returning id
  `;
  await sql`
    insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
    values (${foreign.id}, ${mediumId}, ${slug}, 'M', 125000, 1)
  `;
  const privateOrder = await fetch(new URL(`/orders/${foreign.id}`, baseUrl), { headers: { Cookie: cookie } });
  expect(privateOrder.status).toBe(404);
});


test("O2 releases the last unit when Stripe rejects session setup", async () => {
  const items = [{ productSizeId: rejectionId, quantity: 1 }];
  const failed = await place(items, { ...address, contactEmail: `${slug}-rejected@example.com` }, "");
  expect(failed.status).toBe(503);
  expect(await failed.json()).toMatchObject({ error: expect.stringContaining("bag") });
  expect(await sql`select payment_status from orders where contact_email = ${`${slug}-rejected@example.com`}`)
    .toEqual([{ payment_status: "cancelled" }]);
  const next = await place(items, { ...address, contactEmail: `${slug}-accepted@example.com` }, "");
  expect(next.status).toBe(201);
});


function sendStripeEvent(payload: object, secret = process.env.STRIPE_WEBHOOK_SECRET!) {
  const body = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return fetch(new URL("/api/stripe/webhook", baseUrl), {
    method: "POST",
    headers: { "Stripe-Signature": `t=${timestamp},v1=${signature}` },
    body,
  });
}

function expireSession(orderId: string, sessionId: string, secret?: string) {
  return sendStripeEvent({
    type: "checkout.session.expired",
    data: { object: { id: sessionId, status: "expired", metadata: { order_id: orderId } } },
  }, secret);
}

test("O2 commits a signed payment once after concurrent deliveries", async () => {
  const emailPort = Number(process.env.TEST_RESEND_PORT || 43123);
  const stockPort = Number(process.env.STOCK_SYNC_TEST_PORT);
  expect(process.env.RESEND_EMAIL_URL).toBe(`http://127.0.0.1:${emailPort}`);
  expect(stockPort, "Set STOCK_SYNC_TEST_PORT for Vitest and the dev server.").toBeGreaterThan(0);
  const emailRequests: unknown[] = [];
  const stockRequests: unknown[] = [];
  const committedSnapshots: unknown[] = [];
  const emailStub = captureRequests(emailRequests, committedSnapshots, 400);
  const stockStub = captureRequests(stockRequests, committedSnapshots, 503);
  emailStub.listen(emailPort, "127.0.0.1");
  stockStub.listen(stockPort, "127.0.0.1");
  try {
    await Promise.all([once(emailStub, "listening"), once(stockStub, "listening")]);
    await verifyPaidWebhook(emailRequests, stockRequests);
    expect(committedSnapshots).toEqual([
      [{ payment_status: "paid", stock: 2 }],
      [{ payment_status: "paid", stock: 2 }],
    ]);
  } finally {
    emailStub.closeAllConnections();
    stockStub.closeAllConnections();
    emailStub.close();
    stockStub.close();
  }
});

function captureRequests(requests: unknown[], committedSnapshots: unknown[], status: number) {
  return createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push(JSON.parse(Buffer.concat(chunks).toString()));
    committedSnapshots.push(await sql`
      select orders.payment_status, product_sizes.stock
      from orders join order_items on order_items.order_id = orders.id
      join product_sizes on product_sizes.id = order_items.product_size_id
      where orders.contact_email = ${slug + "-webhook@example.com"}
    `);
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end("{}");
  });
}

async function verifyPaidWebhook(emailRequests: unknown[], stockRequests: unknown[]) {
  const checkout = await place([{ productSizeId: webhookSizeId, quantity: 1 }],
    { ...address, contactEmail: `${slug}-webhook@example.com` }, "");
  expect(checkout.status).toBe(201);
  const { confirmationUrl } = await checkout.json();
  const orderId = confirmationUrl.split("/").at(-1);
  expect(sessions.at(-1)!.payload.get("return_url")).toBe(new URL(confirmationUrl, baseUrl).href);
  const sessionId = sessions.at(-1)!.id;
  const guestCookie = checkout.headers.get("set-cookie")!.split(";")[0];
  const confirmation = () => fetch(new URL(confirmationUrl, baseUrl), { headers: { Cookie: guestCookie } })
    .then((response) => response.text());
  const event = {
    type: "checkout.session.completed",
    data: { object: { id: sessionId, payment_status: "paid", metadata: { order_id: orderId } } },
  };

  expect((await sendStripeEvent(event, "invalid-secret")).status).toBe(400);
  expect(await confirmation()).toContain(">Pending<");

  // Force the paid update to fail after stock deduction by claiming its unique session ID.
  await sql.begin(async (transaction) => {
    await transaction`update orders set stripe_checkout_session_id = null where id = ${orderId}`;
    await transaction`
      insert into orders (full_name, street_address, postcode, city, stripe_checkout_session_id)
      values (${slug}, 'Testgatan 1', '111 22', 'Stockholm', ${sessionId})
    `;
  });
  expect((await sendStripeEvent(event)).status).toBe(500);
  expect(await confirmation()).toContain(">Pending<");
  expect(await sql`select stock from product_sizes where id = ${webhookSizeId}`).toEqual([{ stock: 3 }]);
  expect(emailRequests).toEqual([]);
  expect(stockRequests).toEqual([]);
  await sql`delete from orders where full_name = ${slug} and stripe_checkout_session_id = ${sessionId}`;

  const responses = await Promise.all([sendStripeEvent(event), sendStripeEvent(event)]);
  expect(responses.map(({ status }) => status)).toEqual([200, 200]);
  expect((await sendStripeEvent(event)).status).toBe(200);
  expect(await confirmation()).toContain(">Paid<");
  expect(await sql`select stock from product_sizes where id = ${webhookSizeId}`).toEqual([{ stock: 2 }]);
  expect(emailRequests).toEqual([expect.objectContaining({ to: `${slug}-webhook@example.com`,
    subject: expect.stringContaining(orderId) })]);
  expect(stockRequests).toEqual([{ orderId, sizes: [{ productId: webhookProductId, productSizeId: webhookSizeId }] }]);
}

test("O2 and O3 retry a timed-out session and restore availability only after signed expiry", async () => {
  const items = [{ productSizeId: recoveryId, quantity: 1 }];
  const timedOut = await place(items, { ...address, contactEmail: `${slug}-timeout@example.com` }, "");
  expect(timedOut.status).toBe(503);
  const { retryOrderId } = await timedOut.json();
  expect(retryOrderId).toBeTruthy();
  const guestCookie = timedOut.headers.get("set-cookie")!.split(";")[0];

  const quote = () => fetch(new URL("/api/bag/quote", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  }).then((response) => response.json());
  expect(await quote()).toMatchObject({ lines: [{ stock: 0 }] });

  const retry = (session: string) => fetch(new URL("/api/orders", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: session },
    body: JSON.stringify({ retryOrderId }),
  });
  expect((await retry(cookie)).status).toBe(409);
  const recovered = await retry(guestCookie);
  expect(recovered.status).toBe(201);
  expect([...recoverySessions.keys()]).toEqual([`checkout-${retryOrderId}`]);
  const [sessionId] = recoverySessions.values();
  const confirmationUrl = `/orders/${retryOrderId}`;
  expect(await recovered.json()).toEqual({ confirmationUrl, clientSecret: `${sessionId}_secret_test` });

  const confirmation = () => fetch(new URL(confirmationUrl, baseUrl), { headers: { Cookie: guestCookie } })
    .then((response) => response.text());
  expect((await expireSession(retryOrderId, sessionId, crypto.randomUUID())).status).toBe(400);
  expect(await confirmation()).toContain(">Pending<");
  expect(await quote()).toMatchObject({ lines: [{ stock: 0 }] });

  expect((await expireSession(retryOrderId, sessionId)).status).toBe(200);
  expect(await confirmation()).toContain(">Cancelled<");
  expect(await quote()).toMatchObject({ lines: [{ stock: 1 }] });
  expect(await sql`select stock from product_sizes where id = ${recoveryId}`).toEqual([{ stock: 1 }]);

  const paid = await place(items, { ...address, contactEmail: `${slug}-paid@example.com` }, "");
  expect(paid.status).toBe(201);
  const paidOrder = await paid.json();
  const paidId = paidOrder.confirmationUrl.split("/").at(-1);
  const paidSession = sessions.at(-1)!;
  await sql`update orders set payment_status = 'paid' where id = ${paidId} and full_name = ${fullName}`;
  expect((await expireSession(paidId, paidSession.id)).status).toBe(200);
  const paidConfirmation = await fetch(new URL(paidOrder.confirmationUrl, baseUrl), {
    headers: { Cookie: paid.headers.get("set-cookie")!.split(";")[0] },
  });
  expect(await paidConfirmation.text()).toContain(">Paid<");
});

test("O2 and O6 prefill checkout and change the preferred address only when requested on a paid order", async () => {
  const password = "Maison-test-password-42";
  const credentials = { email: prefillEmail, password };
  const authenticate = (path: string) => fetch(new URL(`/api/auth/${path}`, baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  expect((await authenticate("sign-up")).status).toBe(202);
  const [shopper] = await sql<{ id: string; confirmation_token: string }[]>`
    select id, confirmation_token from auth.users where email = ${prefillEmail}
  `;
  if (shopper.confirmation_token) {
    const link = new URL("/api/auth/confirm", baseUrl);
    link.searchParams.set("token_hash", shopper.confirmation_token);
    expect((await fetch(link, { redirect: "manual" })).status).toBe(303);
  }
  const login = await authenticate("sign-in");
  expect(login.status).toBe(200);
  const session = login.headers.get("set-cookie")!.split(";")[0];

  await sql`
    insert into shopper_profiles (user_id, full_name, phone_number)
    values (${shopper.id}, ${fullName}, '070 200 30 40')
  `;
  const [saved] = await sql<{ id: string }[]>`
    insert into shipping_addresses (user_id, full_name, street_address, postcode, city, phone_number, country_code)
    values (${shopper.id}, ${slug + " Recipient"}, 'Testgatan 25', '12345', 'Stockholm', '0701002030', 'SE')
    returning id
  `;

  async function checkout() {
    const response = await fetch(new URL("/checkout", baseUrl), { headers: { Cookie: session } });
    expect(response.status).toBe(200);
    return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  }

  function expectInput(html: string, name: string, value: string) {
    const input = html.match(/<input[^>]*>/g)?.find((tag) => tag.includes(`name="${name}"`));
    expect(input).toContain(`value="${value}"`);
  }

  const single = await checkout();
  expect(single).toContain(prefillEmail);
  const savePreference = single.match(/<input[^>]*name="savePreferredAddress"[^>]*>/)?.[0];
  expect(savePreference).toBeDefined();
  expect(savePreference).not.toContain("checked");
  expectInput(single, "firstName", slug);
  expectInput(single, "lastName", "Shopper");
  expectInput(single, "phoneNumber", "070 200 30 40");
  expectInput(single, "streetAddress", "Testgatan 25");
  expectInput(single, "postcode", "123 45");
  expectInput(single, "city", "Stockholm");

  const response = await place([{ productSizeId: smallId, quantity: 1 }],
    { ...address, streetAddress: "Testgatan 26" }, session);
  expect(response.status).toBe(201);
  const { confirmationUrl } = await response.json();
  const id = confirmationUrl.split("/").at(-1);
  expect(await sql`select street_address from orders where id = ${id}`)
    .toEqual([{ street_address: "Testgatan 26" }]);
  expect(await sql`select street_address from shipping_addresses where id = ${saved.id}`)
    .toEqual([{ street_address: "Testgatan 25" }]);

  await sql`
    insert into shipping_addresses (user_id, full_name, street_address, postcode, city, country_code)
    values (${shopper.id}, ${slug + " Second Recipient"}, 'Testgatan 27', '12345', 'Stockholm', 'SE')
  `;
  const multiple = await checkout();
  expectInput(multiple, "lastName", "Shopper");
  expectInput(multiple, "phoneNumber", "070 200 30 40");
  expectInput(multiple, "streetAddress", "");
  expectInput(multiple, "postcode", "");
  expectInput(multiple, "city", "");

  await sql`update product_sizes set stock = stock + 7 where id = ${smallId}`;
  async function startPayment(streetAddress: string, savePreferredAddress: boolean) {
    const response = await place([{ productSizeId: smallId, quantity: 1 }],
      { ...address, streetAddress, savePreferredAddress }, session);
    expect(response.status).toBe(201);
    const { confirmationUrl } = await response.json();
    const orderId = confirmationUrl.split("/").at(-1);
    const sessionId = sessions.at(-1)!.id;
    return { confirmationUrl, orderId, sessionId, pay: () => sendStripeEvent({
      type: "checkout.session.completed",
      data: { object: { id: sessionId, payment_status: "paid", metadata: { order_id: orderId } } },
    }) };
  }

  async function addressBook() {
    const response = await fetch(new URL("/account/address-book", baseUrl), { headers: { Cookie: session } });
    expect(response.status).toBe(200);
    return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  }

  const first = await startPayment("Testgatan 40", true);
  expect(await addressBook()).not.toContain("Testgatan 40");
  expect((await first.pay()).status).toBe(200);
  expectInput(await checkout(), "streetAddress", "Testgatan 40");
  expect(await addressBook()).toContain("Testgatan 25");

  const second = await startPayment("Testgatan 41", true);
  expect((await second.pay()).status).toBe(200);
  expectInput(await checkout(), "streetAddress", "Testgatan 41");

  const unchecked = await startPayment("Testgatan 40", false);
  expect((await unchecked.pay()).status).toBe(200);
  const uncheckedNew = await startPayment("Testgatan 44", false);
  expect((await uncheckedNew.pay()).status).toBe(200);
  expect(await addressBook()).not.toContain("Testgatan 44");
  expectInput(await checkout(), "streetAddress", "Testgatan 41");

  const matching = await startPayment("Testgatan 40", true);
  expect((await matching.pay()).status).toBe(200);
  expect((await second.pay()).status).toBe(200);
  expectInput(await checkout(), "streetAddress", "Testgatan 40");
  expect((await addressBook()).match(/>Testgatan 40</g)).toHaveLength(1);

  const abandoned = await startPayment("Testgatan 42", true);
  expect((await expireSession(abandoned.orderId, abandoned.sessionId)).status).toBe(200);
  expect(await addressBook()).not.toContain("Testgatan 42");

  const failed = await startPayment("Testgatan 43", true);
  // Use the address book postcode constraint to induce a write failure on this fixture only.
  await sql`update orders set postcode = 'invalid' where id = ${failed.orderId} and user_id = ${shopper.id}`;
  expect((await failed.pay()).status).toBe(200);
  const confirmation = await fetch(new URL(failed.confirmationUrl, baseUrl), { headers: { Cookie: session } });
  expect(confirmation.status).toBe(200);
  const html = await confirmation.text();
  expect(html).toContain(">Paid<");
  expect(html).toContain("Your default shipping address could not be updated.");
  expectInput(await checkout(), "streetAddress", "Testgatan 40");
  expect(await addressBook()).not.toContain("Testgatan 43");
});
