import { cookies } from "next/headers";
import { accountExists, authRequest, getSignedInShopper, SESSION_COOKIE } from "@/lib/supabase/session";

export async function POST(request: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !(await getSignedInShopper())) {
    return Response.json({ error: "Sign in to change your email address." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) return Response.json({ error: "Enter a new email address." }, { status: 400 });

  const inUse = "That email address is already in use.";
  if (await accountExists(email)) return Response.json({ error: inUse }, { status: 400 });

  const confirmation = new URL("/api/auth/confirm", request.url);
  confirmation.searchParams.set("type", "email_change");
  const query = new URLSearchParams({ redirect_to: confirmation.href });
  const response = await authRequest(`user?${query}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const { error_code } = await response.json();
    const error = error_code === "email_exists" ? inUse : "Could not request an email change. Please try again.";
    return Response.json({ error }, { status: 400 });
  }

  return Response.json({ pendingEmail: email }, { status: 202 });
}
