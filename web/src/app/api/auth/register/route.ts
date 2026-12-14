import { STRAPI_URL } from '@/lib/strapi';
import { setToken } from '@/lib/auth';

export async function POST(req: Request) {
  const { name, email, password } = await req.json().catch(() => ({}));
  const res = await fetch(`${STRAPI_URL}/api/auth/local/register`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: String(email || '').toLowerCase(), email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return Response.json({ error: data?.error?.message || 'Could not create your account.' }, { status: res.status });
  if (data.jwt) await setToken(data.jwt);
  return Response.json({ ok: true, name, confirmEmail: !data.jwt });
}
