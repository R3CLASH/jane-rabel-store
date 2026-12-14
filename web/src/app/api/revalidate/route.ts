import { revalidateTag } from 'next/cache';

/**
 * Strapi webhook target: Settings → Webhooks → URL https://<site>/api/revalidate
 * with header  x-revalidate-secret: <REVALIDATE_SECRET>  and entry create/update/delete/publish events.
 */
export async function POST(req: Request) {
  if (!process.env.REVALIDATE_SECRET || req.headers.get('x-revalidate-secret') !== process.env.REVALIDATE_SECRET) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  revalidateTag('strapi', 'max');
  return Response.json({ revalidated: true });
}
