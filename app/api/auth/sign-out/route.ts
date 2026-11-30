import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/supabase/session";

export async function POST() {
  // The browser only holds an access token. Removing it ends the local session.
  (await cookies()).delete(SESSION_COOKIE);
  return new Response(null, { status: 204 });
}
