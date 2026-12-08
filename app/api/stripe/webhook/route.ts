import { z } from "zod";
import { sql } from "@/lib/db";
import { hasValidStripeSignature } from "@/lib/integrations/payment";
import { uuidPattern } from "@/lib/order-details";

const eventType = z.object({ type: z.string() });
const expiredEvent = z.object({
  data: z.object({
    object: z.object({
      id: z.string().startsWith("cs_test_"),
      status: z.literal("expired"),
      metadata: z.object({ order_id: z.string().regex(uuidPattern) }),
    }),
  }),
});

export async function POST(request: Request) {
  const body = await request.text();
  if (!hasValidStripeSignature(body, request.headers.get("Stripe-Signature"))) {
    return Response.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid Stripe event." }, { status: 400 });
  }

  const event = eventType.safeParse(payload);
  if (!event.success) return Response.json({ error: "Invalid Stripe event." }, { status: 400 });
  if (event.data.type !== "checkout.session.expired") return Response.json({ received: true });

  const expiry = expiredEvent.safeParse(payload);
  if (!expiry.success) return Response.json({ error: "Invalid Stripe expiry event." }, { status: 400 });

  const session = expiry.data.data.object;
  try {
    // Stripe metadata identifies the order even when session creation timed out locally.
    await sql`
      update orders
      set payment_status = 'cancelled', stripe_checkout_session_id = ${session.id}
      where id = ${session.metadata.order_id} and payment_status = 'pending'
        and (stripe_checkout_session_id is null or stripe_checkout_session_id = ${session.id})
    `;
  } catch (error) {
    console.error("Could not cancel expired order", session.metadata.order_id, error);
    return Response.json({ error: "Could not cancel expired order." }, { status: 500 });
  }
  return Response.json({ received: true });
}
