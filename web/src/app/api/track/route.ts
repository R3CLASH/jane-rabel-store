import { strapiPost } from '@/lib/strapi';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { ok, status, data } = await strapiPost('/orders/track', { orderNumber: body?.orderNumber, email: body?.email });
  if (!ok) return Response.json({ error: data?.error?.message || 'Order not found' }, { status });
  return Response.json(data);
}
