import { strapiPost } from '@/lib/strapi';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { ok, status, data } = await strapiPost('/newsletter/subscribe', { email: body?.email, source: 'footer' });
  if (!ok) return Response.json({ error: data?.error?.message || 'Please try again' }, { status });
  return Response.json({ ok: true });
}
