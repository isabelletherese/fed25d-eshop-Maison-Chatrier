import { resendOrderConfirmation } from "@/lib/order-email";
import { getSignedInShopper } from "@/lib/supabase/session";

export async function POST(_request: Request, { params }: RouteContext<"/api/orders/[id]/resend">) {
  const shopper = await getSignedInShopper();
  if (!shopper) return Response.json({ error: "Sign in to resend a confirmation." }, { status: 401 });

  const { id } = await params;
  const result = await resendOrderConfirmation(id, shopper.id);

  switch (result.status) {
    case "accepted":
      return Response.json({ message: "Confirmation email sent." });
    case "unavailable":
      return Response.json({ error: "Order unavailable." }, { status: 404 });
    case "unpaid":
      return Response.json({ error: "Only paid orders can be resent." }, { status: 409 });
    case "in_progress":
      return Response.json({ error: "A confirmation email is already being sent." }, { status: 409 });
    case "cooldown":
      return Response.json(
        { error: "Please wait before sending again.", retryAfter: result.seconds },
        { status: 429, headers: { "Retry-After": String(result.seconds) } },
      );
    case "uncertain":
      return Response.json({ error: "We couldn’t confirm the send. Please try again." }, { status: 503 });
    case "failed":
      return Response.json({ error: "The confirmation email could not be sent. Please try again." }, { status: 503 });
  }
}
