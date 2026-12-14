import { strapiPost } from '@/lib/strapi';
import { getToken } from '@/lib/auth';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: 'Invalid request' }, { status: 400 });
  const jwt = (await getToken()) ?? undefined;
  const { ok, status, data } = await strapiPost('/checkout', body, { jwt });
  if (!ok) return Response.json({ error: data?.error?.message || 'Checkout failed' }, { status });
  return Response.json(data);
}
