import { cookies } from "next/headers";
import { sql } from "@/lib/db";

export const SESSION_COOKIE = "maison-session";

export async function accountExists(email: string) {
  const [account] = await sql`
    select 1 from auth.users where lower(email) = ${email.trim().toLowerCase()} limit 1
  `;
  return Boolean(account);
}

export function authRequest(path: string, options?: RequestInit) {
  const headers = new Headers(options?.headers);
  headers.set("apikey", process.env.SUPABASE_PUBLISHABLE_KEY!);
  return fetch(new URL(`/auth/v1/${path}`, process.env.SUPABASE_URL), {
    ...options,
    headers,
    cache: "no-store",
  });
}

export async function getSignedInShopper(): Promise<{ id: string; email: string; pendingEmail?: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const response = await authRequest("user", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;

  const { id, email, new_email } = await response.json();
  return { id, email, pendingEmail: new_email };
}
