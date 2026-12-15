import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getGlobal, getHomepage, getTestimonials } from '@/lib/data';
import { mediaUrl } from '@/lib/strapi';
import HeroSlider from '@/components/home/HeroSlider';
import CollectionTiles from '@/components/home/CollectionTiles';
import ProductSection from '@/components/home/ProductSection';
import PromoBanner from '@/components/home/PromoBanner';
import VideoBlock from '@/components/home/VideoBlock';
import UgcGrid from '@/components/home/UgcGrid';
import AboutPillars from '@/components/home/AboutPillars';
import Testimonials from '@/components/home/Testimonials';
import ServiceStrip from '@/components/home/ServiceStrip';
import StoreVisit from '@/components/home/StoreVisit';

export async function generateMetadata(): Promise<Metadata> {
  const h = await getHomepage();
  return {
    ...(h?.seo?.metaTitle ? { title: { absolute: h.seo.metaTitle } } : {}),
    ...(h?.seo?.metaDescription ? { description: h.seo.metaDescription } : {}),
    alternates: { canonical: '/' },
  };
}

const GridSkeleton = () => (
  <div className="container-x grid grid-cols-2 gap-6 py-24 md:grid-cols-4">
    {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse bg-panel" />)}
  </div>
);

export default async function Home() {
  const [h, g, testimonials] = await Promise.all([getHomepage(), getGlobal(), getTestimonials()]);
  if (!h) {
    return (
      <div className="container-x py-32 text-center">
        <h1 className="h-display text-2xl">Jane Rabel</h1>
        <p className="mt-4 text-mute">The store is being set up. Please check back soon.</p>
      </div>
    );
  }
  const slides = (h.heroSlides || []).map((s) => ({
    eyebrow: s.eyebrow, title: s.title, subtitle: s.subtitle, ctaLabel: s.ctaLabel, ctaUrl: s.ctaUrl,
    image: mediaUrl(s.image?.url), mobileImage: mediaUrl(s.mobileImage?.url), video: mediaUrl(s.video?.url),
  }));
  const org = {
    '@context': 'https://schema.org', '@type': 'ClothingStore', name: g?.siteName || 'Jane Rabel',
    url: process.env.NEXT_PUBLIC_SITE_URL, address: g?.storeAddress, telephone: g?.phone, email: g?.email,
    sameAs: g?.socialLinks?.map((s) => s.url),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      <h1 className="sr-only">{g?.siteName || 'Jane Rabel'} – {g?.tagline || "Women's clothing in Sri Lanka"}</h1>
      <HeroSlider slides={slides} />
      <CollectionTiles data={h} />
      <Suspense fallback={<GridSkeleton />}><ProductSection section={h.newArrivals} tone="ivory" /></Suspense>
      <Suspense fallback={<GridSkeleton />}><ProductSection section={h.bestSellers} tone="dark" bordered={false} /></Suspense>
      <PromoBanner data={h.promoBanner} />
      <Suspense fallback={<GridSkeleton />}><ProductSection section={h.featuredEdit} bordered={false} tone="light" /></Suspense>
      {h.videoBlock && (
        <VideoBlock {...h.videoBlock} video={mediaUrl(h.videoBlock.video?.url)} poster={mediaUrl(h.videoBlock.poster?.url)}
          eyebrow={h.videoBlock.eyebrow} title={h.videoBlock.title} subtitle={h.videoBlock.subtitle} />
      )}
      <UgcGrid data={h} />
      <AboutPillars data={h} />
      <Testimonials eyebrow={h.testimonialsEyebrow} heading={h.testimonialsHeading} items={testimonials} />
      <ServiceStrip items={g?.serviceFeatures} />
      <StoreVisit g={g} />
    </>
  );
}
