import type { ProductSection as PS } from '@/lib/types';
import { getSectionProducts } from '@/lib/data';
import ProductCard from '../product/ProductCard';
import ProductCarousel, { CarouselItem } from '../product/ProductCarousel';
import ProductGrid from '../product/ProductGrid';
import SectionHeading from '../ui/SectionHeading';

type Tone = 'light' | 'ivory' | 'dark';
const TONE: Record<Tone, string> = { light: '', ivory: 'theme-ivory', dark: 'theme-dark' };

export default async function ProductSection({ section, bordered = true, tone = 'light' }: { section?: PS | null; bordered?: boolean; tone?: Tone }) {
  if (!section) return null;
  const products = await getSectionProducts(section);
  if (!products.length) return null;
  return (
    <section className={`${TONE[tone]} ${bordered ? 'border-t border-line' : ''} py-16 md:py-24`}>
      <div className="container-x">
        <SectionHeading eyebrow={section.eyebrow} heading={section.heading} />
        {section.layout === 'carousel' ? (
          <ProductCarousel>
            {products.map((p) => <CarouselItem key={p.documentId}><ProductCard product={p} sizes="(min-width: 1280px) 23vw, (min-width: 768px) 31vw, 46vw" /></CarouselItem>)}
          </ProductCarousel>
        ) : (
          <ProductGrid products={products} />
        )}
        {section.ctaUrl && (
          <div className="mt-14 flex justify-center"><a href={section.ctaUrl} className="btn-outline">{section.ctaLabel || 'View all'}</a></div>
        )}
      </div>
    </section>
  );
}
