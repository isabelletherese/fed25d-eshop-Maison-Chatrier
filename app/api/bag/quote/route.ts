import type { BagItem, BagQuote } from "@/lib/bag";
import { readBagAvailability } from "@/lib/product-stock";

export async function POST(request: Request) {
  const { items }: { items: BagItem[] } = await request.json();
  const ids = items.map((item) => item.productSizeId);

  const sizes = await readBagAvailability(ids);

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
