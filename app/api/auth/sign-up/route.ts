import { accountExists, authRequest } from '@/lib/supabase/session';

export async function POST(request: Request) {
  const { email, password, returnTo } = await request.json();
  if (typeof email === 'string' && (await accountExists(email))) {
    return Response.json(
      { error: 'An account with this email already exists. Please sign in.' },
      { status: 400 },
    );
  }

  const confirmation = new URL('/api/auth/confirm', request.url);
  confirmation.searchParams.set(
    'returnTo',
    returnTo === '/checkout' ? '/checkout' : '',
  );
  const signup = new URLSearchParams({ redirect_to: confirmation.href });

  const response = await authRequest(`signup?${signup}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    return Response.json(
      {
        error:
          'Could not create your account. Check your email and password and try again.',
      },
      { status: 400 },
    );
  }

  return Response.json(
    { message: 'Check your email to confirm your account.' },
    { status: 202 },
  );
}
