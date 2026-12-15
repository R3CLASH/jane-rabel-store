'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconClose } from '../ui/Icons';

export default function Toolbar({ total, sorts }: { total: number; sorts: { value: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(sp.get('min') ?? '');
  const [max, setMax] = useState(sp.get('max') ?? '');
  const [inStock, setInStock] = useState(sp.get('instock') === '1');

  const push = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    next.delete('page');
    router.push(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false });
  };
  const active = ['min', 'max', 'instock'].filter((k) => sp.get(k)).length;

  return (
    <>
      <div className="sticky top-16 z-20 mb-8 flex items-center justify-between border-y border-line bg-surface/95 py-3 backdrop-blur md:top-[116px]">
        <button onClick={() => setOpen(true)} className="text-[11px] uppercase tracking-[var(--tracking-brand)] hover:text-gold">
          Filter{active ? ` (${active})` : ''}
        </button>
        <p className="hidden text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute md:block">{total} {total === 1 ? 'product' : 'products'}</p>
        <label className="flex items-center gap-2 text-[11px] uppercase tracking-[var(--tracking-brand)]">
          <span className="hidden sm:inline text-mute">Sort by</span>
          <select aria-label="Sort products" value={sp.get('sort') ?? 'featured'} onChange={(e) => push({ sort: e.target.value === 'featured' ? null : e.target.value })}
            className="cursor-pointer bg-transparent text-[11px] uppercase tracking-[var(--tracking-wide2)] text-ivory outline-none [&>option]:bg-coal">
            {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} />
          <form className="absolute inset-y-0 left-0 flex w-full max-w-sm animate-fade-in flex-col border-r border-line bg-coal"
            onSubmit={(e) => { e.preventDefault(); push({ min: min || null, max: max || null, instock: inStock ? '1' : null }); setOpen(false); }}>
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="h-display text-sm">Filters</h2>
              <button type="button" aria-label="Close filters" onClick={() => setOpen(false)}><IconClose className="h-6 w-6" /></button>
            </div>
            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              <fieldset>
                <legend className="label">Availability</legend>
                <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm">
                  <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="h-4 w-4 accent-[var(--color-gold)]" /> In stock only
                </label>
              </fieldset>
              <fieldset>
                <legend className="label">Price (Rs)</legend>
                <div className="mt-3 flex items-center gap-3">
                  <input className="field" inputMode="numeric" placeholder="From" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} aria-label="Minimum price" />
                  <span className="text-mute">–</span>
                  <input className="field" inputMode="numeric" placeholder="To" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} aria-label="Maximum price" />
                </div>
              </fieldset>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-line p-6">
              <button type="button" className="btn-ghost" onClick={() => { setMin(''); setMax(''); setInStock(false); push({ min: null, max: null, instock: null }); setOpen(false); }}>Clear</button>
              <button className="btn-gold">View results</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
