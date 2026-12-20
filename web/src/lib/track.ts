'use client';
/**
 * Privacy-friendly store analytics.
 * Sends anonymous events (page views, add to bag, checkout start, searches, purchases) to our own CMS.
 * No cookies, names, emails or IP addresses: just a random visitor id kept in this browser.
 * Respects "Do Not Track" and Global Privacy Control.
 */

type EventType = 'pageview' | 'add_to_cart' | 'checkout_start' | 'search' | 'purchase';
type Extra = { productSlug?: string; quantity?: number; value?: number; query?: string; results?: number; orderNumber?: string };

const VISITOR_KEY = 'jr-vid';
const SESSION_KEY = 'jr-sess';
const SESSION_IDLE_MS = 30 * 60_000;

const rid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

function optedOut() {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; doNotTrack?: string };
  return n.doNotTrack === '1' || n.globalPrivacyControl === true;
}

function device(): 'mobile' | 'tablet' | 'desktop' {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'tablet';
  if (/Mobi|Android|iPhone/i.test(ua)) return window.innerWidth >= 768 ? 'tablet' : 'mobile';
  return 'desktop';
}

type Session = { id: string; last: number; referrer: string | null; utmSource: string | null; utmMedium: string | null; utmCampaign: string | null };

function session(): Session {
  const now = Date.now();
  let s: Session | null = null;
  try { s = JSON.parse(store.get(SESSION_KEY) || 'null'); } catch { s = null; }
  const url = new URL(location.href);
  const utm = url.searchParams.get('utm_source');
  // A new session starts after 30 idle minutes, or when the shopper arrives from a new campaign link.
  if (!s || now - s.last > SESSION_IDLE_MS || (utm && utm !== s.utmSource)) {
    let ref: string | null = null;
    try { const r = document.referrer ? new URL(document.referrer).hostname : ''; ref = r && r !== location.hostname ? r : null; } catch { ref = null; }
    s = {
      id: rid(), last: now, referrer: ref,
      utmSource: utm || (url.searchParams.get('fbclid') ? 'facebook' : url.searchParams.get('gclid') ? 'google' : null),
      utmMedium: url.searchParams.get('utm_medium') || (url.searchParams.get('gclid') ? 'cpc' : null),
      utmCampaign: url.searchParams.get('utm_campaign'),
    };
  }
  s.last = now;
  store.set(SESSION_KEY, JSON.stringify(s));
  return s;
}

function visitor() {
  let v = store.get(VISITOR_KEY);
  if (!v || !/^[a-zA-Z0-9-]{8,40}$/.test(v)) { v = rid(); store.set(VISITOR_KEY, v); }
  return v;
}

const queue: Record<string, unknown>[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!queue.length) return;
  const body = JSON.stringify({ events: queue.splice(0, 25) });
  const blob = new Blob([body], { type: 'application/json' });
  if (!(navigator.sendBeacon && navigator.sendBeacon('/api/collect', blob))) {
    fetch('/api/collect', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
  }
  if (queue.length) flush();
}

let listening = false;
export function track(type: EventType, extra: Extra = {}) {
  if (typeof window === 'undefined' || optedOut()) return;
  try {
    const s = session();
    queue.push({
      type, visitorId: visitor(), sessionId: s.id,
      path: (location.pathname + location.search).slice(0, 300),
      device: device(), referrer: s.referrer, utmSource: s.utmSource, utmMedium: s.utmMedium, utmCampaign: s.utmCampaign,
      ...extra,
    });
    if (!listening) {
      listening = true;
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    }
    // Shopping actions are sent straight away; page views are batched for a moment.
    if (type !== 'pageview' || queue.length >= 10) flush();
    else if (!timer) timer = setTimeout(flush, 1000);
  } catch { /* analytics must never break the shop */ }
}
