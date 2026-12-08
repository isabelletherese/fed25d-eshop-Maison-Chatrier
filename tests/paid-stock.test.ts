import { execFile } from "node:child_process";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { algoliasearch } from "algoliasearch";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const { ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY, DATABASE_URL, STRIPE_WEBHOOK_SECRET } = process.env;
const run = promisify(execFile);
const indexName = process.env.TEST_PAID_STOCK_INDEX_NAME!;
const baseUrl = process.env.TEST_PAID_STOCK_URL!;
const outageUrl = process.env.TEST_PAID_STOCK_OUTAGE_URL!;
const slug = `test-paid-stock-${randomUUID()}`;
const guestToken = randomBytes(32).toString("hex");
const replicaSuffixes = ["_price_asc", "_price_desc", "_name_asc", "_name_desc"];
let sql: ReturnType<typeof postgres>;
let client: ReturnType<typeof algoliasearch>;
let productId: string;
let sizeId: string;
let ownsIndex = false;

function rebuild() {
  return run(process.execPath, ["scripts/index-products.mts", slug], {
    env: { ...process.env, ALGOLIA_INDEX_NAME: indexName },
    timeout: 180_000,
  });
}

async function indexedStock() {
  const product = await client.getObject<{ name: string; stock_by_size: { size: string; stock: number }[] }>({
    indexName,
    objectID: productId,
  });
  expect(product.name).toBe(slug);
  return product.stock_by_size;
}

async function pendingPayment() {
  const sessionId = `cs_test_${randomUUID()}`;
  const tokenHash = createHash("sha256").update(guestToken).digest("hex");
  const orderId = await sql.begin(async (transaction) => {
    const [order] = await transaction<{ id: string }[]>`
      insert into orders
        (full_name, street_address, postcode, city, payment_status, stripe_checkout_session_id, guest_token_hash)
      values (${slug}, 'Testgatan 1', '111 22', 'Stockholm', 'pending', ${sessionId}, ${tokenHash})
      returning id
    `;
    await transaction`
      insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
      values (${order.id}, ${sizeId}, ${slug}, 'S', 20000, 1)
    `;
    return order.id;
  });
  const body = JSON.stringify({
    type: "checkout.session.completed",
    data: { object: { id: sessionId, payment_status: "paid", metadata: { order_id: orderId } } },
  });
  return {
    orderId,
    send(url: string) {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = createHmac("sha256", STRIPE_WEBHOOK_SECRET!).update(`${timestamp}.${body}`).digest("hex");
      return fetch(new URL("/api/stripe/webhook", url), {
        method: "POST",
        headers: { "Stripe-Signature": `t=${timestamp},v1=${signature}` },
        body,
      });
    },
  };
}

function postgresStock() {
  return sql`select size, stock from product_sizes where product_id = ${productId} order by size`;
}

describe.skipIf(!indexName)("Paid stock sync", () => {
  beforeAll(async () => {
    const missing = Object.entries({
      ALGOLIA_APP_ID, ALGOLIA_WRITE_API_KEY, DATABASE_URL, STRIPE_WEBHOOK_SECRET,
      TEST_PAID_STOCK_URL: baseUrl, TEST_PAID_STOCK_OUTAGE_URL: outageUrl,
    }).filter(([, value]) => !value).map(([name]) => name);
    if (missing.length) throw new Error(`Missing test settings: ${missing.join(", ")}`);
    if (!/^maison_chatrier_products_test_[a-z0-9]+$/.test(indexName) || indexName === process.env.ALGOLIA_INDEX_NAME) {
      throw new Error("Configure the paid-stock dev servers, a separate isolated index, and test credentials.");
    }
    sql = postgres(DATABASE_URL!, { prepare: false });
    client = algoliasearch(ALGOLIA_APP_ID!, ALGOLIA_WRITE_API_KEY!);
    for (const suffix of ["", ...replicaSuffixes]) {
      const name = indexName + suffix;
      try {
        await client.getSettings({ indexName: name });
      } catch (error) {
        if (error instanceof Error && "status" in error && error.status === 404) continue;
        throw error;
      }
      throw new Error(`Use a fresh test index. ${name} already exists.`);
    }
    ownsIndex = true;
    await sql.begin(async (transaction) => {
      await transaction`select pg_advisory_xact_lock(hashtext('collection-test-positions'))`;
      const [product] = await transaction<{ id: string }[]>`
        insert into products
          (slug, name, category, color, fit_description, photo_paths, price_ore, collection_position)
        values (${slug}, ${slug}, 'tops', 'Black', 'Test fit',
          array['/catalog/01-figurnara-stickad-topp-01-framifran.png'], 20000,
          (select coalesce(max(collection_position), 0) + 1 from products))
        returning id
      `;
      productId = product.id;
      const [size] = await transaction<{ id: string }[]>`
        insert into product_sizes (product_id, size, stock)
        values (${productId}, 'S', 3)
        returning id
      `;
      sizeId = size.id;
      await transaction`insert into product_sizes (product_id, size, stock) values (${productId}, 'M', 5)`;
    });
    await rebuild();
  }, 210_000);

  afterAll(async () => {
    try {
      if (sql) {
        try {
          if (productId) {
            await sql`delete from orders where full_name = ${slug}`;
            await sql`delete from products where id = ${productId}`;
          }
        } finally {
          await sql.end();
        }
      }
    } finally {
      if (ownsIndex && productId) {
        const { taskID } = await client.setSettings({ indexName, indexSettings: { replicas: [] } });
        await client.waitForTask({ indexName, taskID });
        await Promise.all(["", ...replicaSuffixes].map(async (suffix) => {
          const name = indexName + suffix;
          const { taskID } = await client.deleteIndex({ indexName: name });
          await client.waitForTask({ indexName: name, taskID });
        }));
      }
    }
  }, 150_000);

  test("C3/O2: paid stock reaches Algolia and a replay preserves stock", async () => {
    const before = await indexedStock();
    expect(before).toEqual(await postgresStock());
    const payment = await pendingPayment();
    expect((await payment.send(baseUrl)).status).toBe(200);

    const stock = await postgresStock();
    expect(stock).toEqual([{ size: "M", stock: 5 }, { size: "S", stock: before[1].stock - 1 }]);
    expect(await indexedStock()).toEqual(stock);

    expect((await payment.send(baseUrl)).status).toBe(200);
    expect(await postgresStock()).toEqual(stock);
    expect(await indexedStock()).toEqual(stock);
  }, 60_000);

  test("C3/O2: Algolia rejection leaves the order paid and rebuilding reconciles stock", async () => {
    const before = await indexedStock();
    const payment = await pendingPayment();
    const response = await payment.send(outageUrl);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    const confirmation = await fetch(new URL(`/orders/${payment.orderId}`, outageUrl), {
      headers: { Cookie: `maison-order-${payment.orderId}=${guestToken}` },
    });
    expect(confirmation.status).toBe(200);
    expect(await confirmation.text()).toContain(">Paid<");
    expect(await indexedStock()).toEqual(before);
    const stock = await postgresStock();
    expect(stock).not.toEqual(before);

    await rebuild();
    expect(await indexedStock()).toEqual(stock);
  }, 210_000);
});
