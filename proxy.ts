import { NextResponse, type NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { guestOrderCookieName, hashGuestOrderToken } from "@/lib/guest-order";
import { uuidPattern } from "@/lib/order-details";
import { authRequest, SESSION_COOKIE } from "@/lib/supabase/session";

export async function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2];
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  // A streamed page can show a not-found screen after its HTTP status is sent.
  const notFound = () => new NextResponse("Order not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!uuidPattern.test(id)) return notFound();

  const guestHash = hashGuestOrderToken(request.cookies.get(guestOrderCookieName(id))?.value);
  let shopperId: string | null = null;
  if (token) {
    const response = await authRequest("user", { headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) shopperId = (await response.json()).id;
  }
  if (!shopperId && !guestHash) return notFound();

  const [order] = await sql`
    select id from orders where id = ${id}
    and (user_id = ${shopperId} or (user_id is null and guest_token_hash = ${guestHash}))
  `;
  if (!order) return notFound();

  return NextResponse.next();
}

export const config = { matcher: "/orders/:id" };
