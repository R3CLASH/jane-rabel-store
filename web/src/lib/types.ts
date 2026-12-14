export type Media = {
  id: number; url: string; alternativeText?: string | null; width?: number | null; height?: number | null;
  mime?: string; formats?: Record<string, { url: string; width: number; height: number }> | null;
};
export type Variant = { id?: number; size: string; color?: string | null; sku?: string | null; stock: number; priceOverride?: number | null };
export type Product = {
  id: number; documentId: string; name: string; slug: string; shortDescription?: string | null; description?: any;
  price: number; compareAtPrice?: number | null; images?: Media[]; productType: 'apparel' | 'gift_voucher';
  sku?: string | null; trackInventory: boolean; stock?: number | null; variants?: Variant[];
  modelNote?: string | null; color?: string | null; fabric?: string | null; care?: string | null;
  isNewArrival?: boolean; isBestSeller?: boolean; createdAt?: string; updatedAt?: string;
  categories?: Taxon[]; collections?: Taxon[]; relatedProducts?: Product[]; seo?: Seo | null;
};
export type Taxon = { id: number; documentId: string; name: string; slug: string; description?: string | null; image?: Media | null; banner?: Media | null; seo?: Seo | null; children?: Taxon[]; parent?: Taxon | null };
export type Seo = { metaTitle?: string | null; metaDescription?: string | null; shareImage?: Media | null; noIndex?: boolean };
export type Feature = { icon?: string; title: string; text?: string | null };
export type Global = {
  siteName: string; tagline?: string; logo?: Media | null; announcements?: { text: string; url?: string | null }[];
  currencyLabel: string; currencyCode: string; shippingFee: number; freeShippingThreshold: number; installmentsCount?: number;
  enableCod?: boolean; enableBankTransfer?: boolean; enablePayhere?: boolean; enableMintpay?: boolean; enableKoko?: boolean;
  email?: string; phone?: string; whatsappNumber?: string; storeAddress?: string; storeHours?: string; storeDirectionUrl?: string;
  storeVisitTitle?: string; storeVisitText?: string; storeVisitImage?: Media | null;
  socialLinks?: { platform: string; url: string }[]; serviceFeatures?: Feature[];
  footerAbout?: string; newsletterTitle?: string; newsletterText?: string; sizeGuide?: any; defaultSeo?: Seo | null;
};
export type MenuItem = { label: string; url: string; highlight?: boolean; links?: { label: string; url: string }[]; features?: { label: string; url: string; image?: Media | null }[] };
export type Navigation = { mainMenu: MenuItem[]; footerLinks: { label: string; url: string }[] };
export type ProductSection = {
  eyebrow?: string; heading?: string; source: 'new_arrivals' | 'best_sellers' | 'on_sale' | 'collection' | 'category';
  collection?: Taxon | null; category?: Taxon | null; limit?: number; layout?: 'grid' | 'carousel'; ctaLabel?: string; ctaUrl?: string;
};
export type Homepage = {
  heroSlides?: { eyebrow?: string; title?: string; subtitle?: string; image?: Media | null; mobileImage?: Media | null; video?: Media | null; ctaLabel?: string; ctaUrl?: string }[];
  tilesEyebrow?: string; tilesHeading?: string; collectionTiles?: { label: string; url: string; image?: Media | null }[];
  newArrivals?: ProductSection; bestSellers?: ProductSection; featuredEdit?: ProductSection;
  promoBanner?: { eyebrow?: string; title?: string; subtitle?: string; image?: Media | null; ctaLabel?: string; ctaUrl?: string } | null;
  videoBlock?: { eyebrow?: string; title?: string; subtitle?: string; video?: Media | null; poster?: Media | null; ctaLabel?: string; ctaUrl?: string } | null;
  ugcHeading?: string; ugcText?: string; ugcImages?: Media[]; instagramHandle?: string; instagramUrl?: string;
  aboutHeading?: string; aboutPillars?: Feature[]; testimonialsEyebrow?: string; testimonialsHeading?: string; seo?: Seo | null;
};
export type Testimonial = { id: number; name: string; quote: string; rating: number };
export type Page = { title: string; slug: string; content: any; seo?: Seo | null; updatedAt?: string };
