import qs from 'qs';

/** Server-side base URL of the Strapi API (private network URL is fine). */
export const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');
/** Public URL used for media in the browser. */
export const STRAPI_PUBLIC_URL = (process.env.NEXT_PUBLIC_STRAPI_URL || STRAPI_URL).replace(/\/$/, '');

export function mediaUrl(url?: string | null) {
  if (!url) return null;
  return url.startsWith('http') ? url : `${STRAPI_PUBLIC_URL}${url}`;
}

export async function strapiGet<T = any>(path: string, query?: Record<string, unknown>): Promise<T | null> {
  const qsStr = query ? `?${qs.stringify(query, { encodeValuesOnly: true })}` : '';
  try {
    const res = await fetch(`${STRAPI_URL}/api${path}${qsStr}`, {
      headers: process.env.STRAPI_API_TOKEN ? { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` } : {},
    });
    if (!res.ok) {
      if (res.status !== 404) console.error(`[strapi] ${res.status} ${path}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[strapi] fetch failed for ${path}:`, (err as Error).message);
    return null;
  }
}

/** Server-to-server call for checkout/newsletter/tracking (never from the browser). */
export async function strapiPost(path: string, body: unknown, init: { jwt?: string; method?: string } = {}) {
  const res = await fetch(`${STRAPI_URL}/api${path}`, {
    method: init.method || 'POST',
    headers: {
      'content-type': 'application/json',
      'x-storefront-secret': process.env.STOREFRONT_SECRET || '',
      ...(init.jwt ? { Authorization: `Bearer ${init.jwt}` } : {}),
    },
    body: init.method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
