import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getGlobal, getProduct, getRelated, getTestimonials } from '@/lib/data';
import { formatPrice, isOnSale, isSoldOut, plainText } from '@/lib/format';
import { mediaUrl } from '@/lib/strapi';
import ProductGallery from '@/components/product/ProductGallery';
import ProductForm from '@/components/product/ProductForm';
import Accordion from '@/components/product/Accordion';
import ProductCard from '@/components/product/ProductCard';
import ProductCarousel, { CarouselItem } from '@/components/product/ProductCarousel';
import Blocks from '@/components/ui/Blocks';
import SectionHeading from '@/components/ui/SectionHeading';
import Testimonials from '@/components/home/Testimonials';
import ServiceStrip from '@/components/home/ServiceStrip';

type Props = PageProps<'/products/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: 'Product not found' };
  const img = mediaUrl(p.seo?.shareImage?.url || p.images?.[0]?.url);
  const description = p.seo?.metaDescription || plainText(p.description) || `${p.name} – ${formatPrice(p.price)}. Islandwide delivery in Sri Lanka.`;
  return {
    title: p.seo?.metaTitle || p.name,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description, images: img ? [img] : undefined },
    robots: p.seo?.noIndex ? { index: false } : undefined,
  };
}

async function Details({ params }: { params: Props['params'] }) {
  const { slug } = await params;
  const [p, g] = await Promise.all([getProduct(slug), getGlobal()]);
  if (!p) notFound();
  const sale = isOnSale(p);
  const images = (p.images || []).map((m) => ({ url: mediaUrl(m.url)!, alt: m.alternativeText || p.name, width: m.width, height: m.height, isVideo: m.mime?.startsWith('video') }));
  const variants = (p.variants || []).map((v) => ({ size: v.size, stock: p.trackInventory ? Number(v.stock || 0) : 99, price: v.priceOverride != null ? Number(v.priceOverride) : null }));
  const installments = g?.installmentsCount && (g.enableMintpay || g.enableKoko) ? g.installmentsCount : 0;
  const site = process.env.NEXT_PUBLIC_SITE_URL || '';
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku || undefined,
    image: images.filter((i) => !i.isVideo).map((i) => i.url), description: plainText(p.description, 500),
    brand: { '@type': 'Brand', name: g?.siteName || 'Jane Rabel' }, color: p.color || undefined,
    offers: {
      '@type': 'Offer', url: `${site}/products/${p.slug}`, priceCurrency: g?.currencyCode || 'LKR', price: Number(p.price).toFixed(2),
      availability: isSoldOut(p) ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition',
    },
  };
  const firstImage = p.images?.find((m) => m.mime?.startsWith('image'));

  return (
    <div className="grid md:grid-cols-2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductGallery images={images} name={p.name} />
      <div className="border-line bg-coal md:border-l">
        <div className="px-5 py-10 md:sticky md:top-[116px] md:px-12 md:py-14 lg:px-16">
          <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute">
            <Link href="/" className="hover:text-gold">Home</Link><span className="mx-2">/</span>
            {p.categories?.[0] && <><Link href={`/collections/${p.categories[0].slug}`} className="hover:text-gold">{p.categories[0].name}</Link><span className="mx-2">/</span></>}
            <span className="text-ivory/70">{p.name}</span>
          </nav>
          <p className="eyebrow mb-3">{g?.siteName || 'Jane Rabel'}</p>
          <h1 className="h-display text-2xl leading-snug md:text-[28px]">{p.name}</h1>
          <div className="mt-4 flex items-center gap-3 text-lg">
            <span className="sr-only">{sale ? 'Sale price' : 'Price'}</span>
            <span className="text-gold">{formatPrice(p.price)}</span>
            {sale && <><span className="sr-only">Regular price</span><s className="text-base text-mute">{formatPrice(p.compareAtPrice)}</s></>}
            {sale && <span className="bg-brand px-2 py-0.5 text-[10px] font-medium uppercase tracking-[var(--tracking-wide2)] text-ink">Sale</span>}
          </div>
          {installments > 0 && (
            <p className="mt-2 text-sm text-mute">or {installments} instalments of <span className="text-ivory">{formatPrice(Number(p.price) / installments)}</span> with {[g?.enableMintpay && 'Mintpay', g?.enableKoko && 'Koko'].filter(Boolean).join(' or ')}</p>
          )}
          <div className="my-8 h-px bg-line" />
          {p.shortDescription && <p className="mb-6 text-sm text-ivory/80">{p.shortDescription}</p>}
          {p.modelNote && <p className="mb-6 text-sm font-medium text-ivory">{p.modelNote}</p>}
          <ProductForm
            product={{ documentId: p.documentId, slug: p.slug, name: p.name, price: Number(p.price), compareAtPrice: p.compareAtPrice ?? null,
              image: mediaUrl(firstImage?.formats?.small?.url || firstImage?.url), trackInventory: p.trackInventory, stock: Number(p.stock ?? 0) }}
            variants={variants}
            sizeGuide={p.productType === 'apparel' && g?.sizeGuide ? <Blocks content={g.sizeGuide} /> : undefined}
          />
          <div className="mt-10">
            <Accordion items={[
              { title: 'Description', content: <Blocks content={p.description} /> },
              { title: 'Fabric & care', content: p.fabric || p.care ? <>{p.fabric && <p>Fabric: {p.fabric}</p>}{p.care && <p className="mt-2">{p.care}</p>}</> : null },
              { title: 'Delivery & exchanges', content: <p>Islandwide delivery in 2–4 working days{g?.freeShippingThreshold ? `, free on orders over ${formatPrice(g.freeShippingThreshold)}` : ''}. Exchanges within 7 days – see our <Link href="/pages/exchange-policy" className="text-gold underline underline-offset-4">exchange policy</Link>.</p> },
            ]} />
          </div>
        </div>
      </div>
    </div>
  );
}

async function Related({ params }: { params: Props['params'] }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return null;
  const related = await getRelated(p);
  if (!related.length) return null;
  return (
    <section className="theme-dark border-t border-line py-16 md:py-24">
      <div className="container-x">
        <SectionHeading heading="You may also like" />
        <ProductCarousel>{related.map((r) => <CarouselItem key={r.documentId}><ProductCard product={r} /></CarouselItem>)}</ProductCarousel>
      </div>
    </section>
  );
}

async function Trust() {
  const [g, t] = await Promise.all([getGlobal(), getTestimonials()]);
  return (<><Testimonials heading="Loved by our customers" items={t} /><ServiceStrip items={g?.serviceFeatures} /></>);
}

export default function ProductPage(props: Props) {
  return (
    <>
      <Suspense fallback={<div className="grid md:grid-cols-2"><div className="aspect-[3/4] animate-pulse bg-panel" /><div className="bg-coal" /></div>}>
        <Details params={props.params} />
      </Suspense>
      <Suspense fallback={null}><Related params={props.params} /></Suspense>
      <Suspense fallback={null}><Trust /></Suspense>
    </>
  );
}
