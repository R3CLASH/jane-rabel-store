import type { Homepage } from '@/lib/types';
import { FeatureIcon } from '../ui/Icons';
import SectionHeading from '../ui/SectionHeading';

export default function AboutPillars({ data }: { data: Homepage }) {
  const pillars = data.aboutPillars || [];
  if (!pillars.length) return null;
  return (
    <section className="theme-ivory border-t border-line py-16 md:py-24">
      <div className="container-x">
        <SectionHeading heading={data.aboutHeading} ctaLabel="Our story" ctaUrl="/pages/about-us" />
        <div className="grid gap-12 md:grid-cols-3 md:gap-10">
          {pillars.map((p) => (
            <div key={p.title} className="flex flex-col items-center text-center">
              <FeatureIcon name={p.icon} className="mb-5 h-8 w-8 text-gold" />
              <h3 className="h-display mb-3 text-[13px]">{p.title}</h3>
              <p className="max-w-xs text-sm leading-7 text-mute">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
