import type { BagItem, BagQuote } from "@/lib/bag";
import { sql } from "@/lib/db";

export async function POST(request: Request) {
  const { items }: { items: BagItem[] } = await request.json();
  const ids = items.map((item) => item.productSizeId);

  const sizes = ids.length === 0 ? [] : await sql<{
    id: string;
    name: string;
    size: string;
    stock: number;
    color: string;
    photoPath: string;
    unitPriceOre: number;
  }[]>`
    select product_sizes.id, products.name, product_sizes.size, product_sizes.stock, products.color,
      products.photo_paths[1] as "photoPath", products.price_ore as "unitPriceOre"
    from product_sizes
    join products on products.id = product_sizes.product_id
    where product_sizes.id::text in ${sql(ids)}
  `;

  const lines = items.flatMap((item) => {
    const size = sizes.find((size) => size.id === item.productSizeId);
    if (!size) return [];

    const { id: productSizeId, ...details } = size;
    return [{
      ...details,
      productSizeId,
      quantity: item.quantity,
      lineTotalOre: size.unitPriceOre * item.quantity,
    }];
  });

  const quote: BagQuote = {
    lines,
    totalOre: lines.reduce((total, line) => total + line.lineTotalOre, 0),
  };
  return Response.json(quote);
}
