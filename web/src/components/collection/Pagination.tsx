import Link from 'next/link';

export default function Pagination({ page, pageCount, basePath, params }: { page: number; pageCount: number; basePath: string; params: Record<string, string | undefined> }) {
  if (pageCount <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    if (p > 1) q.set('page', String(p)); else q.delete('page');
    return `${basePath}${q.size ? `?${q}` : ''}`;
  };
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1);
  return (
    <nav aria-label="Pagination" className="mt-16 flex items-center justify-center gap-2">
      {page > 1 && <Link href={href(page - 1)} className="px-3 py-2 text-[11px] uppercase tracking-[var(--tracking-brand)] hover:text-gold" rel="prev">Prev</Link>}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - pages[i - 1] > 1 && <span className="text-mute">…</span>}
          <Link href={href(p)} aria-current={p === page ? 'page' : undefined}
            className={`grid h-10 w-10 place-items-center border text-sm ${p === page ? 'border-gold text-gold' : 'border-transparent hover:border-line'}`}>{p}</Link>
        </span>
      ))}
      {page < pageCount && <Link href={href(page + 1)} className="px-3 py-2 text-[11px] uppercase tracking-[var(--tracking-brand)] hover:text-gold" rel="next">Next</Link>}
    </nav>
  );
}
