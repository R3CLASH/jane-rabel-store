import { strapiPost } from '@/lib/strapi';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const { ok, status, data } = await strapiPost('/checkout/quote', { items: body?.items, couponCode: body?.couponCode });
  if (!ok) return Response.json({ error: data?.error?.message || 'Could not price your bag' }, { status });
  return Response.json(data);
}
