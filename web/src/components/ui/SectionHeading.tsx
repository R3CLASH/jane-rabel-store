import Link from 'next/link';

export default function SectionHeading({ eyebrow, heading, ctaLabel, ctaUrl, align = 'center' }: {
  eyebrow?: string | null; heading?: string | null; ctaLabel?: string | null; ctaUrl?: string | null; align?: 'center' | 'left';
}) {
  if (!eyebrow && !heading) return null;
  return (
    <div className={`mb-10 flex flex-col gap-3 md:mb-14 ${align === 'center' ? 'items-center text-center' : 'items-start'}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {heading && <h2 className="h-display text-xl leading-snug md:text-[28px]">{heading}</h2>}
      {ctaLabel && ctaUrl && (
        <Link href={ctaUrl} className="mt-1 text-[11px] font-medium uppercase tracking-[var(--tracking-brand)] text-ivory/80 link-u hover:text-gold">
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}
