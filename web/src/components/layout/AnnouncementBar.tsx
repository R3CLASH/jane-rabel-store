'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { IconChevron } from '../ui/Icons';

export default function AnnouncementBar({ items }: { items: { text: string; url?: string | null }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 5000);
    return () => clearInterval(t);
  }, [items.length]);
  if (!items.length) return null;
  const go = (d: number) => setI((n) => (n + d + items.length) % items.length);
  const item = items[i];
  return (
    <div className="bg-brand text-ink">
      <div className="container-x flex h-9 items-center justify-between gap-4">
        <button aria-label="Previous announcement" onClick={() => go(-1)} className="-m-2.5 p-2.5 opacity-70 hover:opacity-100">
          <IconChevron className="h-4 w-4 rotate-180" />
        </button>
        <p key={i} className="animate-fade-in truncate text-center text-[11px] font-medium uppercase tracking-[var(--tracking-brand)]" aria-live="polite">
          {item.url ? <Link href={item.url}>{item.text}</Link> : item.text}
        </p>
        <button aria-label="Next announcement" onClick={() => go(1)} className="-m-2.5 p-2.5 opacity-70 hover:opacity-100">
          <IconChevron className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
