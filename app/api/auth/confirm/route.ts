import { cookies } from 'next/headers';
import { authRequest, SESSION_COOKIE } from '@/lib/supabase/session';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const invalidLink =
    'Registration successful. Please return to homepage and sign in.';
  if (!tokenHash) return new Response(invalidLink, { status: 400 });

  const emailChange = searchParams.get('type') === 'email_change';
  const response = await authRequest('verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token_hash: tokenHash,
      type: emailChange ? 'email_change' : 'email',
    }),
  });
  if (!response.ok) return new Response(invalidLink, { status: 400 });

  const signIn = new URL('/sign-in', request.url);
  if (emailChange) {
    const { access_token } = await response.json();
    if (!access_token) {
      return new Response(
        'Confirmation accepted. Check your other email address to finish the change.',
        {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        },
      );
    }
    (await cookies()).delete(SESSION_COOKIE);
  } else if (searchParams.get('returnTo') === '/checkout') {
    signIn.searchParams.set('returnTo', '/checkout');
  }
  return Response.redirect(signIn, 303);
}
