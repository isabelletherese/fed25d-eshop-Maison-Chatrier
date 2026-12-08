import "server-only";

type AffectedSize = { productId: string; productSizeId: string };

export async function syncPaidStock(orderId: string, sizes: AffectedSize[]) {
  // Ticket 28 connects this handoff to the Catalog index.
  const testPort = process.env.NODE_ENV === "development" && process.env.STOCK_SYNC_TEST_PORT;
  if (!testPort) return;

  const response = await fetch(`http://127.0.0.1:${Number(testPort)}/paid-stock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, sizes }),
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error("Stock sync rejected.");
}
