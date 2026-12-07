import { sql } from "@/lib/db";

type OrderItem = {
  productSizeId: string;
  name: string;
  photo: string;
  quantity: number;
  unitPriceOre: number;
};

export function getShopperOrders(shopperId: string, limit: number | null = null) {
  return sql<{
    id: string;
    placed_at: Date;
    viewed_at: Date;
    discount_ore: number;
    payment_status: string | null;
    items: OrderItem[];
    full_name: string;
    street_address: string;
    postcode: string;
    city: string;
    phone_number: string | null;
  }[]>`
    select orders.full_name, orders.street_address, orders.postcode, orders.city, orders.phone_number,
      orders.id, orders.placed_at, orders.discount_ore, orders.payment_status, statement_timestamp() as viewed_at,
      jsonb_agg(jsonb_build_object(
        'productSizeId', order_items.product_size_id,
        'name', order_items.product_name,
        'photo', products.photo_paths[1],
        'quantity', order_items.quantity,
        'unitPriceOre', order_items.unit_price_ore
      ) order by order_items.product_name, order_items.size, order_items.product_size_id) as items
    from orders
    join order_items on order_items.order_id = orders.id
    join product_sizes on product_sizes.id = order_items.product_size_id
    join products on products.id = product_sizes.product_id
    where orders.user_id = ${shopperId}
    group by orders.id
    order by orders.placed_at desc, orders.id desc
    limit ${limit}
  `;
}
