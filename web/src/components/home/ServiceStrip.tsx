import type { Feature } from '@/lib/types';
import { FeatureIcon } from '../ui/Icons';

export default function ServiceStrip({ items }: { items?: Feature[] }) {
  if (!items?.length) return null;
  return (
    <section className="border-t border-line bg-surface">
      <div className="container-x grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((f) => (
          <div key={f.title} className="flex items-start gap-4">
            <FeatureIcon name={f.icon} className="h-7 w-7 shrink-0 text-gold" />
            <div>
              <h3 className="mb-1.5 text-[12px] font-medium uppercase tracking-[var(--tracking-brand)]">{f.title}</h3>
              <p className="text-sm leading-6 text-mute">{f.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
