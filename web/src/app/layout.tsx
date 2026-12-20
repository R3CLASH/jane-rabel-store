import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Suspense } from 'react';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';
import WhatsAppButton from '@/components/layout/WhatsAppButton';
import ScrollToTop from '@/components/layout/ScrollToTop';
import { PageViewTracker } from '@/components/analytics/Trackers';
import { getGlobal } from '@/lib/data';
import { mediaUrl } from '@/lib/strapi';

const poppins = localFont({
  src: [
    { path: '../fonts/poppins-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: '../fonts/poppins-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/poppins-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/poppins-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export async function generateMetadata(): Promise<Metadata> {
  const g = await getGlobal();
  const seo = g?.defaultSeo;
  const title = seo?.metaTitle || "Jane Rabel | Women's Clothing Online in Sri Lanka";
  const description = seo?.metaDescription || 'Shop dresses, tops, skirts and sets from Jane Rabel with islandwide delivery across Sri Lanka.';
  const image = mediaUrl(seo?.shareImage?.url);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${g?.siteName || 'Jane Rabel'}` },
    description,
    openGraph: { type: 'website', siteName: g?.siteName || 'Jane Rabel', title, description, locale: 'en_LK', ...(image ? { images: [image] } : {}) },
    twitter: { card: 'summary_large_image', title, description },
    alternates: { canonical: '/' },
    icons: { icon: '/icon.png', apple: '/apple-icon.png' },
  };
}

export const viewport: Viewport = { themeColor: '#070707', colorScheme: 'dark' };

async function GlobalExtras() {
  const g = await getGlobal();
  return (
    <>
      <CartDrawer freeShippingThreshold={Number(g?.freeShippingThreshold ?? 12000)} />
      <WhatsAppButton number={g?.whatsappNumber} />
      <ScrollToTop aboveWhatsApp={!!(g?.whatsappNumber || '').replace(/\D/g, '') && !/X/i.test(g?.whatsappNumber || '')} />
    </>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-brand focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
        <Header />
        <main id="main" className="theme-light flex-1">{children}</main>
        <Footer />
        <Suspense fallback={null}><GlobalExtras /></Suspense>
        <Suspense fallback={null}><PageViewTracker /></Suspense>
      </body>
    </html>
  );
}
