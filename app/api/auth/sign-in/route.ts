import { cookies } from "next/headers";
import { accountExists, authRequest, SESSION_COOKIE } from "@/lib/supabase/session";

export async function POST(request: Request) {
  const { email, password, returnTo } = await request.json();
  const response = await authRequest("token?grant_type=password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const { error_code } = await response.json();
    if (error_code === "invalid_credentials" && typeof email === "string" && !(await accountExists(email))) {
      return Response.json({ error: "No account found with this email. Please create an account." }, { status: 401 });
    }
    const error = error_code === "email_not_confirmed"
      ? "Please check your email to confirm the sign-up"
      : "Incorrect email or password.";
    return Response.json({ error }, { status: 401 });
  }

  const { access_token, expires_in } = await response.json();
  (await cookies()).set(SESSION_COOKIE, access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: expires_in,
  });

  return Response.json({ returnTo: returnTo === "/checkout" ? "/checkout" : "/sign-in" });
}
