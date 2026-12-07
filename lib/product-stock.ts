import "server-only";
import type { ISql, TransactionSql } from "postgres";
import { sql } from "@/lib/db";

function purchasableStock(query: ISql) {
  return query`
    greatest(0, product_sizes.stock - coalesce((
      select sum(order_items.quantity)
      from order_items
      join orders on orders.id = order_items.order_id
      where order_items.product_size_id = product_sizes.id
        and orders.payment_status = 'pending'
    ), 0))::int
  `;
}

export function readProductAvailability(productId: string) {
  return sql<{ id: string; size: string; stock: number; available: number }[]>`
    select id, size, stock, ${purchasableStock(sql)} as available
    from product_sizes
    where product_id = ${productId}
  `;
}

export async function readBagAvailability(ids: string[], query: ISql = sql) {
  if (ids.length === 0) return [];

  return query<{
    id: string;
    name: string;
    size: string;
    stock: number;
    color: string;
    photoPath: string;
    unitPriceOre: number;
  }[]>`
    select product_sizes.id, products.name, product_sizes.size,
      ${purchasableStock(query)} as stock, products.color,
      products.photo_paths[1] as "photoPath", products.price_ore as "unitPriceOre"
    from product_sizes
    join products on products.id = product_sizes.product_id
    where product_sizes.id::text in ${query(ids)}
  `;
}

async function lockPendingOrder(transaction: TransactionSql, orderId: string) {
  const [pending] = await transaction`
    select id from orders where id = ${orderId} and payment_status = 'pending' for update
  `;
  if (!pending) throw new Error("Stock operations require a pending order.");
}

async function lockSizes(transaction: TransactionSql, ids: string[]) {
  await transaction`
    select id from product_sizes where id::text in ${transaction(ids)} order by id for update
  `;
}

// Call after inserting the pending order. Roll back the order if a size is unavailable.
export async function reserveStock(
  transaction: TransactionSql,
  orderId: string,
  quantities: ReadonlyMap<string, number>,
) {
  await lockPendingOrder(transaction, orderId);
  const ids = [...quantities.keys()];
  await lockSizes(transaction, ids);

  // Read availability after obtaining the locks, including reservations that just committed.
  const sizes = await readBagAvailability(ids, transaction);
  const missingSizeId = ids.find((id) => !sizes.some((size) => size.id === id));
  if (missingSizeId) return { status: "missing" as const, productSizeId: missingSizeId };

  const shortage = sizes.find((size) => size.stock < quantities.get(size.id)!);
  if (shortage) return { status: "shortage" as const, size: shortage };

  for (const size of sizes) {
    await transaction`
      insert into order_items (order_id, product_size_id, product_name, size, unit_price_ore, quantity)
      values (${orderId}, ${size.id}, ${size.name}, ${size.size}, ${size.unitPriceOre}, ${quantities.get(size.id)!})
    `;
  }
  return { status: "reserved" as const };
}

// Call before marking the order paid in the same transaction.
export async function deductReservedStock(transaction: TransactionSql, orderId: string) {
  await lockPendingOrder(transaction, orderId);

  const items = await transaction<{ product_size_id: string }[]>`
    select product_size_id from order_items where order_id = ${orderId}
  `;
  if (items.length === 0) return [];
  await lockSizes(transaction, items.map((item) => item.product_size_id));

  return transaction<{ productId: string; productSizeId: string }[]>`
    update product_sizes
    set stock = product_sizes.stock - order_items.quantity
    from order_items
    where order_items.order_id = ${orderId} and order_items.product_size_id = product_sizes.id
    returning product_sizes.product_id as "productId", product_sizes.id as "productSizeId"
  `;
}
