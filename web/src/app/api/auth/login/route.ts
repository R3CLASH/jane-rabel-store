import { STRAPI_URL } from '@/lib/strapi';
import { setToken } from '@/lib/auth';

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const res = await fetch(`${STRAPI_URL}/api/auth/local`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.jwt) return Response.json({ error: 'Incorrect email or password.' }, { status: 401 });
  await setToken(data.jwt);
  return Response.json({ ok: true });
}
