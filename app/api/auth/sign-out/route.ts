import { cookies } from "next/headers";
import { getSignedInShopper, SESSION_COOKIE } from "@/lib/supabase/session";

export async function POST() {
  const shopper = await getSignedInShopper();
  (await cookies()).delete(SESSION_COOKIE);

  return new Response(null, { status: shopper ? 204 : 401 });
}
