import { authRequest } from "@/lib/supabase/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const invalidLink = "Invalid or expired confirmation link.";
  if (!tokenHash) return new Response(invalidLink, { status: 400 });

  const response = await authRequest("verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token_hash: tokenHash, type: "email" }),
  });
  if (!response.ok) return new Response(invalidLink, { status: 400 });

  const signIn = new URL("/sign-in", request.url);
  if (searchParams.get("returnTo") === "/checkout") {
    signIn.searchParams.set("returnTo", "/checkout");
  }
  return Response.redirect(signIn, 303);
}
