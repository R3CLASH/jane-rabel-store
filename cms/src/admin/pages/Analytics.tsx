import * as React from 'react';
import { Layouts, Page, useFetchClient } from '@strapi/strapi/admin';
import {
  Badge, Box, Button, DatePicker, EmptyStateLayout, Field, Flex, Grid, Link, Loader, SingleSelect, SingleSelectOption,
  Table, Tabs, Tbody, Td, Th, Thead, Tooltip, Tr, Typography,
} from '@strapi/design-system';
import { ArrowClockwise, Download, Information } from '@strapi/icons';

/* =========================================================================================
   Jane Rabel – store analytics (Strapi admin page)
   Data: GET /jr-analytics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD (admin only)
   ========================================================================================= */

const GOLD = '#CCA435';
const GOLD_SOFT = 'rgba(204,164,53,0.18)';
const GRID = 'rgba(128,128,128,0.18)';

const rs = (n: number) => 'Rs ' + Math.round(n || 0).toLocaleString('en-LK');
const int = (n: number) => (n || 0).toLocaleString('en-LK');
const pctS = (n: number | null | undefined) => (n == null ? '—' : `${n}%`);
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const niceDate = (s: string) => new Date(s + (s.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: s.length === 7 ? 'numeric' : undefined });
const dt = (s: string) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const STATUS_LABEL: Record<string, string> = { pending: 'Pending', confirmed: 'Confirmed', processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded' };

type Preset = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'month' | 'lastmonth' | 'year' | '12m' | 'custom';
const PRESETS: [Preset, string][] = [
  ['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'],
  ['month', 'This month'], ['lastmonth', 'Last month'], ['year', 'This year'], ['12m', 'Last 12 months'], ['custom', 'Custom dates'],
];
function presetRange(p: Preset): [string, string] {
  const t = new Date();
  switch (p) {
    case 'today': return [ymd(t), ymd(t)];
    case 'yesterday': return [ymd(addDays(t, -1)), ymd(addDays(t, -1))];
    case '7d': return [ymd(addDays(t, -6)), ymd(t)];
    case '90d': return [ymd(addDays(t, -89)), ymd(t)];
    case 'month': return [ymd(new Date(t.getFullYear(), t.getMonth(), 1)), ymd(t)];
    case 'lastmonth': return [ymd(new Date(t.getFullYear(), t.getMonth() - 1, 1)), ymd(new Date(t.getFullYear(), t.getMonth(), 0))];
    case 'year': return [ymd(new Date(t.getFullYear(), 0, 1)), ymd(t)];
    case '12m': return [ymd(new Date(t.getFullYear() - 1, t.getMonth(), t.getDate() + 1)), ymd(t)];
    default: return [ymd(addDays(t, -29)), ymd(t)];
  }
}

/* ---------------------------------- small building blocks ---------------------------------- */

const Card = ({ title, hint, children, action }: { title?: string; hint?: string; children: React.ReactNode; action?: React.ReactNode }) => (
  <Box background="neutral0" hasRadius shadow="tableShadow" padding={5} height="100%">
    {title && (
      <Flex justifyContent="space-between" alignItems="center" paddingBottom={4} gap={2}>
        <Flex gap={2} alignItems="center">
          <Typography variant="delta" tag="h2">{title}</Typography>
          {hint && <Tooltip label={hint}><span style={{ display: 'inline-flex', color: '#8e8ea9', cursor: 'help' }} aria-label={hint}><Information width="1.4rem" height="1.4rem" /></span></Tooltip>}
        </Flex>
        {action}
      </Flex>
    )}
    {children}
  </Box>
);

function Delta({ now, before, invert = false, isPct = false }: { now: number; before: number; invert?: boolean; isPct?: boolean }) {
  if (before === 0 && now === 0) return <Typography variant="pi" textColor="neutral500">no change</Typography>;
  if (before === 0) return <Typography variant="pi" textColor="success600">new</Typography>;
  const diff = isPct ? Math.round((now - before) * 10) / 10 : Math.round(((now - before) / Math.abs(before)) * 1000) / 10;
  const good = invert ? diff < 0 : diff > 0;
  const col = diff === 0 ? 'neutral500' : good ? 'success600' : 'danger600';
  return <Typography variant="pi" fontWeight="bold" textColor={col}>{diff > 0 ? '▲' : diff < 0 ? '▼' : '•'} {Math.abs(diff)}{isPct ? ' pts' : '%'}</Typography>;
}

function Kpi({ label, value, now, before, invert, isPct, hint }: { label: string; value: string; now: number; before: number; invert?: boolean; isPct?: boolean; hint?: string }) {
  return (
    <Box background="neutral0" hasRadius shadow="tableShadow" padding={5} height="100%">
      <Flex direction="column" alignItems="flex-start" gap={2}>
        <Flex gap={1} alignItems="center">
          <Typography variant="sigma" textColor="neutral600">{label}</Typography>
          {hint && <Tooltip label={hint}><span style={{ display: 'inline-flex', color: '#8e8ea9', cursor: 'help' }} aria-label={hint}><Information width="1.2rem" height="1.2rem" /></span></Tooltip>}
        </Flex>
        <Typography variant="alpha" tag="p">{value}</Typography>
        <Flex gap={2} alignItems="center"><Delta now={now} before={before} invert={invert} isPct={isPct} /><Typography variant="pi" textColor="neutral500">vs previous period</Typography></Flex>
      </Flex>
    </Box>
  );
}

const Empty = ({ text }: { text: string }) => (
  <Box padding={6}><Typography variant="omega" textColor="neutral500">{text}</Typography></Box>
);

/** Horizontal bar list – label, bar and value. */
function Bars({ rows, value, label, extra, color = GOLD, empty = 'Nothing yet for this period.' }: { rows: any[]; value: (r: any) => number; label: (r: any) => React.ReactNode; extra?: (r: any) => React.ReactNode; color?: string; empty?: string }) {
  if (!rows?.length) return <Empty text={empty} />;
  const max = Math.max(...rows.map(value), 1);
  return (
    <Flex direction="column" alignItems="stretch" gap={3}>
      {rows.map((r, i) => (
        <Box key={i}>
          <Flex justifyContent="space-between" gap={3} paddingBottom={1}>
            <Typography variant="omega" ellipsis>{label(r)}</Typography>
            <Typography variant="omega" fontWeight="semiBold">{extra ? extra(r) : int(value(r))}</Typography>
          </Flex>
          <div style={{ height: 6, borderRadius: 3, background: GRID }}><div style={{ width: `${(value(r) / max) * 100}%`, height: '100%', borderRadius: 3, background: color }} /></div>
        </Box>
      ))}
    </Flex>
  );
}

/** Area/line chart with hover tooltip. */
function TrendChart({ series, metric, bucket }: { series: any[]; metric: 'revenue' | 'orders' | 'visitors' | 'pageviews'; bucket: 'day' | 'month' }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const W = 1000, H = 260, PL = 56, PR = 12, PT = 16, PB = 28;
  const vals = series.map((s) => s[metric] || 0);
  const max = Math.max(...vals, metric === 'revenue' ? 1000 : 4);
  const niceMax = (() => {
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= raw) || 10 * p;
    return step * 4;
  })();
  const x = (i: number) => PL + (series.length <= 1 ? (W - PL - PR) / 2 : (i * (W - PL - PR)) / (series.length - 1));
  const y = (v: number) => PT + (H - PT - PB) * (1 - v / niceMax);
  const line = series.map((_, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(vals[i]).toFixed(1)}`).join(' ');
  const area = `${line} L${x(series.length - 1)},${H - PB} L${x(0)},${H - PB} Z`;
  const fmt = (v: number) => (metric === 'revenue' ? (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v))) : int(v));
  const step = Math.max(1, Math.ceil(series.length / 8));
  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0, bd = Infinity;
    series.forEach((_, i) => { const d = Math.abs(x(i) - px); if (d < bd) { bd = d; best = i; } });
    setHover(best);
  };
  if (!series.length) return <Empty text="No data for this period." />;
  const h = hover != null ? series[hover] : null;
  return (
    <Box position="relative" color="neutral600">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${metric} over time`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} style={{ display: 'block', overflow: 'visible' }}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={PL} x2={W - PR} y1={y(niceMax * t)} y2={y(niceMax * t)} stroke={GRID} />
            <text x={PL - 8} y={y(niceMax * t) + 4} textAnchor="end" fontSize="12" fill="currentColor">{fmt(niceMax * t)}</text>
          </g>
        ))}
        <path d={area} fill={GOLD_SOFT} />
        <path d={line} fill="none" stroke={GOLD} strokeWidth="2.5" strokeLinejoin="round" />
        {series.map((s, i) => (i % step === 0 || (i === series.length - 1 && i % step >= step / 2)) && (
          <text key={s.key} x={x(i)} y={H - 6} textAnchor="middle" fontSize="12" fill="currentColor">{bucket === 'month' ? niceDate(s.key) : niceDate(s.key).replace(/ \d{4}$/, '')}</text>
        ))}
        {h && (
          <g>
            <line x1={x(hover!)} x2={x(hover!)} y1={PT} y2={H - PB} stroke={GOLD} strokeDasharray="3 3" />
            <circle cx={x(hover!)} cy={y(vals[hover!])} r="5" fill={GOLD} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && (
        <div style={{ position: 'absolute', top: 0, left: `${(x(hover!) / W) * 100}%`, transform: `translateX(${x(hover!) > W * 0.7 ? '-105%' : '8px'})`, pointerEvents: 'none' }}>
          <Box background="neutral900" hasRadius padding={3} shadow="popupShadow">
            <Typography variant="pi" textColor="neutral0" fontWeight="bold">{niceDate(h.key)}</Typography>
            <Typography variant="pi" textColor="neutral0" tag="p">Sales {rs(h.revenue)} · {int(h.orders)} orders</Typography>
            <Typography variant="pi" textColor="neutral0" tag="p">{int(h.visitors)} visitors · {int(h.pageviews)} page views</Typography>
          </Box>
        </div>
      )}
    </Box>
  );
}

/** Vertical bars (hours / weekdays). */
function Columns({ rows, value, label, tip }: { rows: any[]; value: (r: any) => number; label: (r: any, i: number) => string; tip: (r: any) => string }) {
  const max = Math.max(...rows.map(value), 1);
  return (
    <Flex alignItems="flex-end" gap={1} style={{ height: 150 }}>
      {rows.map((r, i) => (
        <Flex key={i} direction="column" alignItems="center" justifyContent="flex-end" gap={1} style={{ flex: 1, height: '100%' }}>
          <div title={tip(r)} style={{ width: '100%', maxWidth: 28, height: `${Math.max(2, (value(r) / max) * 110)}px`, background: value(r) ? GOLD : GRID, borderRadius: '3px 3px 0 0' }} />
          <Typography variant="pi" textColor="neutral500" style={{ fontSize: 10 }}>{label(r, i)}</Typography>
        </Flex>
      ))}
    </Flex>
  );
}

function Funnel({ steps }: { steps: { step: string; sessions: number }[] }) {
  const first = steps[0]?.sessions || 0;
  if (!first) return <Empty text="No visits recorded for this period yet. Visits are counted from the moment analytics went live." />;
  return (
    <Flex direction="column" alignItems="stretch" gap={3}>
      {steps.map((s, i) => {
        const w = first ? (s.sessions / first) * 100 : 0;
        const prev = i ? steps[i - 1].sessions : 0;
        return (
          <Box key={s.step}>
            <Flex justifyContent="space-between" paddingBottom={1}>
              <Typography variant="omega">{s.step}</Typography>
              <Typography variant="omega" fontWeight="semiBold">{int(s.sessions)} <Typography variant="pi" textColor="neutral500">{i ? `· ${prev ? Math.round((s.sessions / prev) * 1000) / 10 : 0}% of previous step` : 'sessions'}</Typography></Typography>
            </Flex>
            <div style={{ height: 14, borderRadius: 4, background: GRID }}><div style={{ width: `${Math.max(w, s.sessions ? 1.5 : 0)}%`, height: '100%', borderRadius: 4, background: GOLD, opacity: 1 - i * 0.12 }} /></div>
          </Box>
        );
      })}
    </Flex>
  );
}

const Thumb = ({ src, alt }: { src?: string | null; alt: string }) =>
  src ? <img src={src} alt={alt} width={32} height={40} style={{ objectFit: 'cover', borderRadius: 4, display: 'block' }} /> : <div style={{ width: 32, height: 40, borderRadius: 4, background: GRID }} />;

const productHref = (id?: string | null) => (id ? `/admin/content-manager/collection-types/api::product.product/${id}` : undefined);
const orderHref = (id?: string | null) => (id ? `/admin/content-manager/collection-types/api::order.order/${id}` : undefined);

function SimpleTable({ cols, rows, empty = 'Nothing yet for this period.' }: { cols: { label: string; render: (r: any) => React.ReactNode; align?: 'left' | 'right' }[]; rows: any[]; empty?: string }) {
  if (!rows?.length) return <Empty text={empty} />;
  return (
    <Box style={{ overflowX: 'auto' }}>
      <Table colCount={cols.length} rowCount={rows.length + 1}>
        <Thead><Tr>{cols.map((c) => <Th key={c.label} style={{ textAlign: c.align || 'left' }}><Typography variant="sigma" textColor="neutral600">{c.label}</Typography></Th>)}</Tr></Thead>
        <Tbody>
          {rows.map((r, i) => (
            <Tr key={i}>{cols.map((c) => <Td key={c.label} style={{ textAlign: c.align || 'left' }}><Typography variant="omega" textColor="neutral800">{c.render(r)}</Typography></Td>)}</Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  );
}

const ProductCell = ({ r }: { r: any }) => (
  <Flex gap={3} alignItems="center">
    <Thumb src={r.image} alt="" />
    {productHref(r.documentId) ? <Link href={productHref(r.documentId)}>{r.name}</Link> : <span>{r.name}</span>}
  </Flex>
);

function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const head = Object.keys(rows[0]);
  const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [head.join(','), ...rows.map((r) => head.map((h) => esc(r[h])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ------------------------------------------ page ------------------------------------------ */

export default function AnalyticsPage() {
  const { get } = useFetchClient();
  const [preset, setPreset] = React.useState<Preset>('30d');
  const [custom, setCustom] = React.useState<[Date | undefined, Date | undefined]>([undefined, undefined]);
  const [data, setData] = React.useState<any>(null);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [metric, setMetric] = React.useState<'revenue' | 'orders' | 'visitors' | 'pageviews'>('revenue');
  const [tab, setTab] = React.useState('overview');

  const [from, to] = React.useMemo(() => {
    if (preset === 'custom' && custom[0] && custom[1]) return [ymd(custom[0]), ymd(custom[1])];
    return presetRange(preset === 'custom' ? '30d' : preset);
  }, [preset, custom]);

  const load = React.useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res: any = await get('/jr-analytics/summary', { params: { from, to } });
      setData(res.data.data); setError('');
    } catch (e: any) {
      setError(e?.response?.data?.error?.message || e?.message || 'Could not load analytics.');
    } finally { setLoading(false); }
  }, [get, from, to]);

  React.useEffect(() => { load(); }, [load]);
  React.useEffect(() => { const t = setInterval(() => load(true), 120_000); return () => clearInterval(t); }, [load]);

  const k = data?.kpis, p = data?.prev;
  const exportOrders = () => data && downloadCsv(`jane-rabel-orders-${from}-to-${to}.csv`, data.orders.all.map((o: any) => ({
    'Order number': o.orderNumber, Date: new Date(o.createdAt).toLocaleString('en-GB'), Customer: o.customer, Email: o.email, Status: STATUS_LABEL[o.status] || o.status,
    Payment: o.payment, 'Payment status': o.paymentStatus, Items: o.items, 'Subtotal (Rs)': o.subtotal, 'Discount (Rs)': o.discount, 'Delivery (Rs)': o.delivery, 'Total (Rs)': o.total,
    'Discount code': o.couponCode, City: o.city, District: o.district, 'Counted as sale': o.counted ? 'Yes' : 'No',
  })));
  const exportDaily = () => data && downloadCsv(`jane-rabel-daily-${from}-to-${to}.csv`, data.series.map((s: any) => ({
    [data.range.bucket === 'month' ? 'Month' : 'Date']: s.key, 'Sales (Rs)': s.revenue, Orders: s.orders, Visitors: s.visitors, Sessions: s.sessions, 'Page views': s.pageviews,
  })));
  const exportProducts = () => data && downloadCsv(`jane-rabel-products-${from}-to-${to}.csv`, [...new Map([...data.products.mostViewed, ...data.products.bestSellers, ...data.products.mostAdded].map((r: any) => [r.slug, r])).values()].map((r: any) => ({
    Product: r.name, Views: r.views, 'Unique viewers': r.viewers, 'Added to bag': r.addToCart, 'Units sold': r.unitsSold, 'Sales (Rs)': r.revenue, 'View to purchase %': r.viewToBuy ?? '',
  })));

  return (
    <Page.Main>
      <Page.Title>Analytics</Page.Title>
      <Layouts.Header
        title="Analytics"
        subtitle={data ? `${niceDate(data.range.from)} – ${niceDate(data.range.to)} · compared with ${niceDate(data.range.prevFrom)} – ${niceDate(data.range.prevTo)} · times in ${data.range.timezone}` : 'Sales, visitors and products'}
        primaryAction={<Button startIcon={<Download />} onClick={exportOrders} disabled={!data?.orders?.all?.length}>Export orders (CSV)</Button>}
        secondaryAction={<Button variant="tertiary" startIcon={<ArrowClockwise />} onClick={() => load()} loading={loading}>Refresh</Button>}
      />
      <Layouts.Content>
        <Flex gap={4} alignItems="flex-end" wrap="wrap" paddingBottom={6}>
          <Box style={{ minWidth: 220 }}>
            <Field.Root name="period">
              <Field.Label>Period</Field.Label>
              <SingleSelect value={preset} onChange={(v: any) => setPreset(v as Preset)}>
                {PRESETS.map(([v, l]) => <SingleSelectOption key={v} value={v}>{l}</SingleSelectOption>)}
              </SingleSelect>
            </Field.Root>
          </Box>
          {preset === 'custom' && (
            <>
              <Box style={{ minWidth: 200 }}><Field.Root name="from"><Field.Label>From</Field.Label><DatePicker value={custom[0]} onChange={(d: any) => setCustom([d, custom[1]])} maxDate={custom[1] || new Date()} clearLabel="Clear" /></Field.Root></Box>
              <Box style={{ minWidth: 200 }}><Field.Root name="to"><Field.Label>To</Field.Label><DatePicker value={custom[1]} onChange={(d: any) => setCustom([custom[0], d])} minDate={custom[0]} maxDate={new Date()} clearLabel="Clear" /></Field.Root></Box>
            </>
          )}
          {data && (
            <Box paddingBottom={2}>
              <Badge active={data.traffic.liveVisitors > 0}>{int(data.traffic.liveVisitors)} {data.traffic.liveVisitors === 1 ? 'visitor' : 'visitors'} on the site right now</Badge>
            </Box>
          )}
        </Flex>

        {error && <Box paddingBottom={6}><Typography textColor="danger600">{error}</Typography></Box>}
        {loading && !data && <Flex justifyContent="center" padding={10}><Loader>Loading analytics…</Loader></Flex>}

        {data && (
          <Tabs.Root value={tab} onValueChange={setTab}>
            <Tabs.List aria-label="Analytics sections">
              <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
              <Tabs.Trigger value="products">Products</Tabs.Trigger>
              <Tabs.Trigger value="orders">Orders</Tabs.Trigger>
              <Tabs.Trigger value="customers">Customers</Tabs.Trigger>
              <Tabs.Trigger value="traffic">Traffic</Tabs.Trigger>
              <Tabs.Trigger value="inventory">Inventory</Tabs.Trigger>
            </Tabs.List>

            {/* ------------------------------ OVERVIEW ------------------------------ */}
            <Tabs.Content value="overview">
              <Box paddingTop={6}>
                <Grid.Root gap={4}>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Sales" value={rs(k.revenue)} now={k.revenue} before={p.revenue} hint="Total of orders that are not cancelled or refunded. Card orders count once paid." /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Orders" value={int(k.orders)} now={k.orders} before={p.orders} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Average order value" value={rs(k.aov)} now={k.aov} before={p.aov} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Conversion rate" value={pctS(k.conversionRate)} now={k.conversionRate} before={p.conversionRate} isPct hint="Orders ÷ visits (sessions). A visit ends after 30 minutes without activity." /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Visitors" value={int(k.visitors)} now={k.visitors} before={p.visitors} hint="Unique browsers. Bots and shoppers who ask not to be tracked are not counted." /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Items sold" value={int(k.itemsSold)} now={k.itemsSold} before={p.itemsSold} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Add-to-bag rate" value={pctS(k.addToCartRate)} now={k.addToCartRate} before={p.addToCartRate} isPct hint="Share of visits where something was added to the bag." /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Checkout drop-off" value={pctS(k.checkoutAbandonment)} now={k.checkoutAbandonment} before={p.checkoutAbandonment} isPct invert hint="Visits that opened checkout but did not place an order." /></Grid.Item>
                </Grid.Root>

                <Box paddingTop={4}>
                  <Card title="Trend" action={
                    <Box style={{ minWidth: 180 }}>
                      <SingleSelect aria-label="Chart metric" value={metric} onChange={(v: any) => setMetric(v)} size="S">
                        <SingleSelectOption value="revenue">Sales (Rs)</SingleSelectOption>
                        <SingleSelectOption value="orders">Orders</SingleSelectOption>
                        <SingleSelectOption value="visitors">Visitors</SingleSelectOption>
                        <SingleSelectOption value="pageviews">Page views</SingleSelectOption>
                      </SingleSelect>
                    </Box>
                  }>
                    <TrendChart series={data.series} metric={metric} bucket={data.range.bucket} />
                    <Flex justifyContent="flex-end" paddingTop={2}><Button variant="ghost" size="S" startIcon={<Download />} onClick={exportDaily}>Download as CSV</Button></Flex>
                  </Card>
                </Box>

                <Box paddingTop={4}>
                  <Grid.Root gap={4}>
                    <Grid.Item col={7} s={12} direction="column" alignItems="stretch">
                      <Card title="Shopper journey" hint="How many visits reached each step. Use it to see where shoppers drop off."><Funnel steps={data.funnel} /></Card>
                    </Grid.Item>
                    <Grid.Item col={5} s={12} direction="column" alignItems="stretch">
                      <Card title="Needs attention">
                        <Flex direction="column" alignItems="stretch" gap={4}>
                          {[
                            ['Orders to fulfil', k.toFulfil, 'Pending, confirmed or processing'],
                            ['Card payments not completed', k.awaitingPayment, 'Shopper went to PayHere but did not finish'],
                            ['Cancelled or refunded', `${int(k.cancelledOrders)} · ${rs(k.cancelledValue)}`, 'In this period'],
                            ['Sizes running low (≤ 2 left)', data.inventory.lowCount, 'See Inventory'],
                            ['Sizes sold out', data.inventory.outCount, 'See Inventory'],
                          ].map(([l, v, d]) => (
                            <Flex key={String(l)} justifyContent="space-between" alignItems="flex-start" gap={3}>
                              <Box><Typography variant="omega" fontWeight="semiBold" tag="p">{l}</Typography><Typography variant="pi" textColor="neutral500">{d}</Typography></Box>
                              <Typography variant="beta">{typeof v === 'number' ? int(v) : v}</Typography>
                            </Flex>
                          ))}
                        </Flex>
                      </Card>
                    </Grid.Item>
                    <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                      <Card title="Best sellers"><Bars rows={data.products.bestSellers.slice(0, 6)} value={(r) => r.revenue} label={(r) => r.name} extra={(r) => `${rs(r.revenue)} · ${int(r.unitsSold)} sold`} /></Card>
                    </Grid.Item>
                    <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                      <Card title="Most viewed products"><Bars rows={data.products.mostViewed.slice(0, 6)} value={(r) => r.views} label={(r) => r.name} extra={(r) => `${int(r.views)} views`} /></Card>
                    </Grid.Item>
                  </Grid.Root>
                </Box>
              </Box>
            </Tabs.Content>

            {/* ------------------------------ PRODUCTS ------------------------------ */}
            <Tabs.Content value="products">
              <Box paddingTop={6}>
                <Flex justifyContent="flex-end" paddingBottom={4}><Button variant="secondary" startIcon={<Download />} onClick={exportProducts}>Export product stats (CSV)</Button></Flex>
                <Grid.Root gap={4}>
                  <Grid.Item col={12} direction="column" alignItems="stretch">
                    <Card title="Most viewed products" hint="View to purchase = orders that included the product ÷ people who viewed it.">
                      <SimpleTable rows={data.products.mostViewed} cols={[
                        { label: 'Product', render: (r) => <ProductCell r={r} /> },
                        { label: 'Views', render: (r) => int(r.views), align: 'right' },
                        { label: 'Viewers', render: (r) => int(r.viewers), align: 'right' },
                        { label: 'Added to bag', render: (r) => int(r.addToCart), align: 'right' },
                        { label: 'Sold', render: (r) => int(r.unitsSold), align: 'right' },
                        { label: 'View to purchase', render: (r) => pctS(r.viewToBuy), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Best sellers">
                      <SimpleTable rows={data.products.bestSellers} cols={[
                        { label: 'Product', render: (r) => <ProductCell r={r} /> },
                        { label: 'Units', render: (r) => int(r.unitsSold), align: 'right' },
                        { label: 'Sales', render: (r) => rs(r.revenue), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Most added to bag">
                      <SimpleTable rows={data.products.mostAdded} cols={[
                        { label: 'Product', render: (r) => <ProductCell r={r} /> },
                        { label: 'Added', render: (r) => int(r.addToCart), align: 'right' },
                        { label: 'Sold', render: (r) => int(r.unitsSold), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Sales by category"><Bars rows={data.categories} value={(r) => r.revenue} label={(r) => r.name} extra={(r) => `${rs(r.revenue)} · ${int(r.units)} sold`} /></Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Viewed a lot, not bought" hint="Viewed by 3 or more people with no orders. Check photos, price, sizes or description.">
                      <SimpleTable rows={data.products.viewedNotBought} empty="Nothing to flag – well done." cols={[
                        { label: 'Product', render: (r) => <ProductCell r={r} /> },
                        { label: 'Viewers', render: (r) => int(r.viewers), align: 'right' },
                        { label: 'Added to bag', render: (r) => int(r.addToCart), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={12} direction="column" alignItems="stretch">
                    <Card title="Not viewed in this period" hint="Published products nobody opened. Feature them on the homepage or in a post.">
                      {data.products.neverViewed.length ? (
                        <Flex gap={3} wrap="wrap">{data.products.neverViewed.map((r: any) => <Box key={r.slug} padding={2} hasRadius background="neutral100"><ProductCell r={r} /></Box>)}</Flex>
                      ) : <Empty text="Every product was viewed at least once." />}
                    </Card>
                  </Grid.Item>
                </Grid.Root>
              </Box>
            </Tabs.Content>

            {/* ------------------------------ ORDERS ------------------------------ */}
            <Tabs.Content value="orders">
              <Box paddingTop={6}>
                <Grid.Root gap={4}>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Discounts given" value={rs(k.discounts)} now={k.discounts} before={p.discounts} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Delivery fees charged" value={rs(k.deliveryFees)} now={k.deliveryFees} before={p.deliveryFees} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Cancelled / refunded" value={int(k.cancelledOrders)} now={k.cancelledOrders} before={p.cancelledOrders} invert /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Items per order" value={k.orders ? String(Math.round((k.itemsSold / k.orders) * 10) / 10) : '0'} now={k.orders ? k.itemsSold / k.orders : 0} before={p.orders ? p.itemsSold / p.orders : 0} /></Grid.Item>
                  <Grid.Item col={4} s={12} direction="column" alignItems="stretch">
                    <Card title="Order status" hint="All orders placed in this period, including cancelled ones."><Bars rows={data.orders.byStatus} value={(r) => r.count} label={(r) => STATUS_LABEL[r.key] || r.key} extra={(r) => `${int(r.count)} · ${rs(r.value)}`} /></Card>
                  </Grid.Item>
                  <Grid.Item col={4} s={12} direction="column" alignItems="stretch">
                    <Card title="Payment methods"><Bars rows={data.orders.byPayment} value={(r) => r.count} label={(r) => r.key} extra={(r) => `${int(r.count)} · ${rs(r.value)}`} /></Card>
                  </Grid.Item>
                  <Grid.Item col={4} s={12} direction="column" alignItems="stretch">
                    <Card title="Top delivery districts"><Bars rows={data.orders.byDistrict} value={(r) => r.count} label={(r) => r.key} extra={(r) => `${int(r.count)} · ${rs(r.value)}`} /></Card>
                  </Grid.Item>
                  <Grid.Item col={7} s={12} direction="column" alignItems="stretch">
                    <Card title="Busiest hours" hint={`Orders by hour of day (${data.range.timezone}). Hover a bar for visits too.`}>
                      <Columns rows={data.orders.byHour} value={(r) => r.orders} label={(r) => (r.hour % 3 === 0 ? String(r.hour).padStart(2, '0') : '')} tip={(r) => `${String(r.hour).padStart(2, '0')}:00 – ${int(r.orders)} orders, ${int(r.sessions)} visits`} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={5} s={12} direction="column" alignItems="stretch">
                    <Card title="Busiest days">
                      <Columns rows={data.orders.byWeekday} value={(r) => r.orders} label={(r) => r.day} tip={(r) => `${r.day} – ${int(r.orders)} orders, ${rs(r.revenue)}, ${int(r.sessions)} visits`} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={12} direction="column" alignItems="stretch">
                    <Card title="Discount codes">
                      <SimpleTable rows={data.orders.coupons} empty="No discount codes used in this period." cols={[
                        { label: 'Code', render: (r) => r.code },
                        { label: 'Times used', render: (r) => int(r.uses), align: 'right' },
                        { label: 'Discount given', render: (r) => rs(r.discount), align: 'right' },
                        { label: 'Sales with code', render: (r) => rs(r.revenue), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={12} direction="column" alignItems="stretch">
                    <Card title="Latest orders" action={<Link href="/admin/content-manager/collection-types/api::order.order">All orders</Link>}>
                      <SimpleTable rows={data.orders.recent} empty="No orders in this period." cols={[
                        { label: 'Order', render: (r) => <Link href={orderHref(r.documentId)}>{r.orderNumber}</Link> },
                        { label: 'Date', render: (r) => dt(r.createdAt) },
                        { label: 'Customer', render: (r) => r.customer || r.email },
                        { label: 'Status', render: (r) => <Badge>{STATUS_LABEL[r.status] || r.status}</Badge> },
                        { label: 'Payment', render: (r) => r.payment },
                        { label: 'Total', render: (r) => rs(r.total), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                </Grid.Root>
              </Box>
            </Tabs.Content>

            {/* ------------------------------ CUSTOMERS ------------------------------ */}
            <Tabs.Content value="customers">
              <Box paddingTop={6}>
                <Grid.Root gap={4}>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Customers who ordered" value={int(k.customers)} now={k.customers} before={p.customers} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="First-time customers" value={int(k.firstTimeCustomers)} now={k.firstTimeCustomers} before={p.firstTimeCustomers} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Returning customers" value={int(k.returningCustomers)} now={k.returningCustomers} before={p.returningCustomers} hint="Customers who had ordered before this period (matched by email)." /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="New accounts" value={int(k.newAccounts)} now={k.newAccounts} before={p.newAccounts} /></Grid.Item>
                  <Grid.Item col={4} s={12} direction="column" alignItems="stretch">
                    <Card title="Repeat customers" hint="Customers in this period who have ordered more than once (ever).">
                      <Typography variant="alpha" tag="p">{pctS(data.customers.repeatRate)}</Typography>
                      <Box paddingTop={4}><Bars rows={[{ l: 'First-time', v: k.firstTimeCustomers }, { l: 'Returning', v: k.returningCustomers }]} value={(r) => r.v} label={(r) => r.l} /></Box>
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={8} s={12} direction="column" alignItems="stretch">
                    <Card title="Top customers">
                      <SimpleTable rows={data.customers.top} empty="No customers in this period." cols={[
                        { label: 'Customer', render: (r) => <span>{r.name || '—'}<br /><Typography variant="pi" textColor="neutral500">{r.email}</Typography></span> },
                        { label: 'Orders', render: (r) => int(r.orders), align: 'right' },
                        { label: 'Spent', render: (r) => rs(r.spent), align: 'right' },
                        { label: 'Last order', render: (r) => dt(r.last), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                </Grid.Root>
              </Box>
            </Tabs.Content>

            {/* ------------------------------ TRAFFIC ------------------------------ */}
            <Tabs.Content value="traffic">
              <Box paddingTop={6}>
                <Grid.Root gap={4}>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Visits" value={int(k.sessions)} now={k.sessions} before={p.sessions} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Page views" value={int(k.pageviews)} now={k.pageviews} before={p.pageviews} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Pages per visit" value={String(k.pagesPerSession)} now={k.pagesPerSession} before={p.pagesPerSession} /></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Kpi label="Bag drop-off" value={pctS(k.cartAbandonment)} now={k.cartAbandonment} before={p.cartAbandonment} isPct invert hint="Visits that added to bag but never opened checkout." /></Grid.Item>
                  <Grid.Item col={7} s={12} direction="column" alignItems="stretch">
                    <Card title="Where visitors come from" hint="Based on the site that sent the visitor, or the utm_source tag on your ad and post links. Orders are linked when the shopper's browser allowed tracking.">
                      <SimpleTable rows={data.traffic.sources} empty="No visits yet." cols={[
                        { label: 'Source', render: (r) => r.source },
                        { label: 'Visits', render: (r) => int(r.sessions), align: 'right' },
                        { label: 'Share', render: (r) => pctS(r.share), align: 'right' },
                        { label: 'Orders', render: (r) => int(r.orders), align: 'right' },
                        { label: 'Sales', render: (r) => rs(r.revenue), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={5} s={12} direction="column" alignItems="stretch">
                    <Card title="Devices"><Bars rows={data.traffic.devices} value={(r) => r.sessions} label={(r) => r.device.charAt(0).toUpperCase() + r.device.slice(1)} extra={(r) => `${pctS(r.share)} · ${int(r.sessions)}`} empty="No visits yet." /></Card>
                  </Grid.Item>
                  <Grid.Item col={7} s={12} direction="column" alignItems="stretch">
                    <Card title="Top pages">
                      <SimpleTable rows={data.traffic.pages} empty="No page views yet." cols={[
                        { label: 'Page', render: (r) => <span>{r.name}{r.name !== r.path && <><br /><Typography variant="pi" textColor="neutral500">{r.path}</Typography></>}</span> },
                        { label: 'Views', render: (r) => int(r.views), align: 'right' },
                        { label: 'Visitors', render: (r) => int(r.visitors), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={5} s={12} direction="column" alignItems="stretch">
                    <Card title="Campaigns" hint="Add ?utm_source=instagram&utm_campaign=new-drop to links in posts and ads to see them here.">
                      <SimpleTable rows={data.traffic.campaigns} empty="No tagged campaign links yet." cols={[
                        { label: 'Source / medium / campaign', render: (r) => r.campaign },
                        { label: 'Visits', render: (r) => int(r.sessions), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="What shoppers search for">
                      <SimpleTable rows={data.traffic.searches} empty="No searches yet." cols={[
                        { label: 'Search', render: (r) => r.query },
                        { label: 'Times', render: (r) => int(r.count), align: 'right' },
                        { label: 'Avg results', render: (r) => r.avgResults, align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Searches with no results" hint="Shoppers looked for these and found nothing. Consider stocking them or adding the words to product descriptions.">
                      <SimpleTable rows={data.traffic.zeroResults} empty="Every search found something." cols={[
                        { label: 'Search', render: (r) => r.query },
                        { label: 'Times', render: (r) => int(r.count), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                </Grid.Root>
              </Box>
            </Tabs.Content>

            {/* ------------------------------ INVENTORY ------------------------------ */}
            <Tabs.Content value="inventory">
              <Box paddingTop={6}>
                <Grid.Root gap={4}>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Card title="Units in stock"><Typography variant="alpha" tag="p">{int(data.inventory.units)}</Typography><Typography variant="pi" textColor="neutral500">Right now, all sizes</Typography></Card></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Card title="Stock value"><Typography variant="alpha" tag="p">{rs(data.inventory.stockValue)}</Typography><Typography variant="pi" textColor="neutral500">At selling price</Typography></Card></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Card title="Sizes running low"><Typography variant="alpha" tag="p">{int(data.inventory.lowCount)}</Typography><Typography variant="pi" textColor="neutral500">1–2 left</Typography></Card></Grid.Item>
                  <Grid.Item col={3} s={6} xs={12} direction="column" alignItems="stretch"><Card title="Sizes sold out"><Typography variant="alpha" tag="p">{int(data.inventory.outCount)}</Typography><Typography variant="pi" textColor="neutral500">Shown as sold out on the site</Typography></Card></Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Running low" hint="Sold in period helps you decide what to restock first.">
                      <SimpleTable rows={data.inventory.lowStock} empty="Nothing running low." cols={[
                        { label: 'Product', render: (r) => <ProductCell r={r} /> },
                        { label: 'Size', render: (r) => r.size },
                        { label: 'Left', render: (r) => int(r.stock), align: 'right' },
                        { label: 'Sold in period', render: (r) => int(r.soldInRange), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                  <Grid.Item col={6} s={12} direction="column" alignItems="stretch">
                    <Card title="Sold out">
                      <SimpleTable rows={data.inventory.outOfStock} empty="Nothing sold out." cols={[
                        { label: 'Product', render: (r) => <ProductCell r={r} /> },
                        { label: 'Size', render: (r) => r.size },
                        { label: 'Sold in period', render: (r) => int(r.soldInRange), align: 'right' },
                      ]} />
                    </Card>
                  </Grid.Item>
                </Grid.Root>
              </Box>
            </Tabs.Content>
          </Tabs.Root>
        )}

        {data && !data.kpis.orders && !data.kpis.sessions && (
          <Box paddingTop={6}>
            <EmptyStateLayout content="No orders or visits in this period yet. Visits are recorded from the day analytics went live; orders show as soon as they are placed." />
          </Box>
        )}
        <Box paddingTop={8} paddingBottom={4}>
          <Typography variant="pi" textColor="neutral500">
            Sales come from your orders. Visits come from anonymous, cookie-free tracking on the storefront: no names, emails or IP addresses are stored, bots are ignored,
            and shoppers who turn on “Do Not Track” are not counted, so visit numbers are a close estimate. Updated {dt(data?.range?.generatedAt || new Date().toISOString())}; refreshes every 2 minutes.
          </Typography>
        </Box>
      </Layouts.Content>
    </Page.Main>
  );
}
