import { STRAPI_URL } from '@/lib/strapi';

/**
 * Receives anonymous analytics events from the browser and passes them to the CMS with our secret.
 * Drops bots and link-preview crawlers, and limits how much one connection can send.
 */
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|preview|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|axios|node-fetch|go-http|java\/|monitor|uptime/i;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 120;
const hits = new Map<string, { n: number; t: number }>();

function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > WINDOW_MS) { hits.set(ip, { n: 1, t: now }); }
  else if (++h.n > MAX_PER_WINDOW) return true;
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.t > WINDOW_MS) hits.delete(k);
  return false;
}

export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua) || req.headers.get('purpose') === 'prefetch') return done;
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  if (limited(ip)) return done;
  const text = await req.text().catch(() => '');
  if (!text || text.length > 20_000) return done;
  let events: unknown[] = [];
  try { const j = JSON.parse(text); events = Array.isArray(j?.events) ? j.events.slice(0, 25) : []; } catch { return done; }
  if (!events.length) return done;
  try {
    await fetch(`${STRAPI_URL}/api/analytics/collect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-storefront-secret': process.env.STOREFRONT_SECRET || '' },
      body: JSON.stringify({ events }),
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });
  } catch { /* never fail the shopper's request */ }
  return done;
}
