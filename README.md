# Jane Rabel — E-commerce Store

Built by **Do Less Studios**. This is a women's fashion store for Jane Rabel in its gold-on-black branding. The layout, page structure and features follow the reference site (yarnndarn.lk).

| Part | Tech | Folder |
| --- | --- | --- |
| Storefront | Next.js 16 (App Router, Cache Components), Tailwind CSS 4, TypeScript | `web/` |
| Store dashboard / CMS | Strapi 5 (TypeScript) | `cms/` |
| Database | PostgreSQL 16 | (Strapi connects to it) |

---

## What's included

**Storefront (`web/`)**
- A rotating announcement bar. The header has the gold logo centred on black, a mega menu with featured tiles, a mobile menu drawer and a search overlay.
- Homepage sections, each one editable in Strapi:
  - Hero slider (images or video)
  - "Shop the collections" tiles
  - New Arrivals grid and Best Sellers carousel
  - "Own the night" banner and a featured edit
  - Video block
  - "Styled & loved" Instagram grid
  - About pillars, testimonials and the service strip
  - Store visit section, newsletter and footer
- Product cards swap to a second image on hover. They have quick-add sizes, sale ("Save Rs …") and sold-out badges, and show the struck-through old price.
- Collection pages work for categories, curated collections and smart lists (`new-arrivals`, `best-sellers`, `sale`, `all`). They have sub-category chips, filters (in stock, price range), all 8 sort options and numbered pagination.
- The product page has:
  - A stacked gallery (a swipe slider on mobile)
  - Size buttons that show live stock ("Only 2 left")
  - A quantity picker
  - Add to bag and Buy it now buttons
  - A size guide pop-up
  - Description, fabric & care and delivery sections
  - Related products
  - The instalment line, shown when Mintpay or Koko is turned on
- Cart: a slide-out bag with a free-delivery progress bar, plus a full bag page.
- Checkout:
  - Contact and delivery details, with all 25 Sri Lankan districts
  - Discount codes
  - Payment by cash on delivery, bank transfer (bank details shown) or card through PayHere
- Order confirmation, order tracking (order number + email), and customer accounts (register / log in / order history).
- CMS pages for About, Contact, Size Guide, FAQ, Exchange Policy, Shipping, Terms and Privacy.
- SEO:
  - Page titles and descriptions for every page, editable from Strapi
  - Open Graph tags
  - Product JSON-LD with price and stock
  - Store JSON-LD
  - `sitemap.xml` and `robots.txt`
  - Self-hosted Poppins font and optimised AVIF/WebP images
- A WhatsApp chat button, which appears once a real number is set.

**Store dashboard (`cms/`)** — Strapi admin, branded with the Jane Rabel logo and gold colours:
- **Products**: price, compare-at (sale) price, images or video, a stock count for each size variant, new / best-seller flags, categories, collections, related products and SEO.
- **Categories** (with sub-categories) and **Collections** (curated edits).
- **Orders**: status (pending → confirmed → packing → shipped → delivered / cancelled / refunded), payment status, courier and tracking number, customer and address, line items, internal notes.
- **Coupons**: percentage or fixed amount, minimum spend, use limit, start and end dates.
- **Pages**, **Testimonials** and **Newsletter subscribers**.
- **Homepage**, **Navigation** and **Global settings**: announcements, delivery fee, free-delivery amount, which payment methods are on, bank details, contact info, social links, footer, size guide and default SEO.

**Checkout safety**
- The storefront only sends product IDs, sizes and quantities. Strapi works out prices, discounts, delivery and stock again on the server, so prices can't be changed from the browser.
- Placing an order lowers stock straight away. Overselling is blocked with a clear message ("Only 1 left…").
- Stock goes back up automatically, once only, in two cases: a card payment fails, or an admin sets an order to Cancelled or Refunded.
- PayHere payment notifications have their signature and amount checked before an order is marked paid.

---

## Run it locally

You need **Node 22** and **PostgreSQL 16**. Docker can provide Postgres: `docker compose up -d db`.

```bash
# 1. CMS
cd cms
cp .env.example .env          # set real secrets, DB details
npm ci
npm run develop               # http://localhost:1337/admin → create the first admin user
```
On first boot with an empty database, `SEED_DEMO=true` adds a demo catalogue: 24 products, categories, collections, pages, homepage content, navigation and a `WELCOME10` coupon. It also turns on public read access to the catalogue.

```bash
# 2. Storefront (new terminal, with the CMS running)
cd web
cp .env.example .env.local    # STOREFRONT_SECRET must match the CMS
npm ci
npm run dev                   # http://localhost:3000
```

**Instant content updates:** in Strapi go to *Settings → Webhooks → Create*.
- URL: `http://localhost:3000/api/revalidate`
- Header: `x-revalidate-secret: <REVALIDATE_SECRET>`
- Events: tick the Entry events and Publish / Unpublish.

Without this webhook, the site still refreshes itself within about a minute.

---

## Deploy on Railway

1. **Create a project** with three services: **Postgres**, **cms** (root directory `cms`) and **web** (root directory `web`).
2. **cms variables:**
   - Everything in `cms/.env.example`, with real random secrets.
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `NODE_ENV=production`, `SEED_DEMO=false` (or `true` once, for a demo)
   - `PUBLIC_URL=https://cms.yourdomain.lk`, `FRONTEND_URL=https://yourdomain.lk`, `CORS_ORIGINS=https://yourdomain.lk`
   - Build command `npm run build`, start command `npm run start`.
3. **Uploads (important):** Strapi stores images on local disk by default, and Railway wipes that disk on each deploy. Do one of these:
   - Attach a **Railway volume** mounted at `/app/public/uploads`, or
   - Install an upload provider for S3, Cloudflare R2 or Cloudinary. Then add its domain to `images.remotePatterns` in `web/next.config.ts`.
4. **web variables:**
   - `STRAPI_URL` = the CMS private URL, e.g. `http://cms.railway.internal:1337`
   - `NEXT_PUBLIC_STRAPI_URL=https://cms.yourdomain.lk`
   - `NEXT_PUBLIC_SITE_URL=https://yourdomain.lk`
   - `STOREFRONT_SECRET` (same value as the CMS) and `REVALIDATE_SECRET`

   The CMS must be running before the web build, because pages are prerendered at build time.
5. **Domains:** add custom domains to both services. Then add the production revalidate webhook in Strapi.

---

## Before going live (client checklist)

- [ ] Replace the placeholder product photos and the hero, banner, tile and Instagram images with real photography.
- [ ] Replace the 3 **placeholder testimonials** with real reviews that customers have agreed to share. Don't publish made-up reviews.
- [ ] Global settings:
  - [ ] Bank transfer details, phone, email and **WhatsApp number** (the button appears once a real number is set)
  - [ ] Store address and map link
  - [ ] Social links
- [ ] Review every page (About, FAQ, Exchange Policy, Terms, Privacy, Size Guide). The demo text is a starting point only.
- [ ] PayHere: add the merchant ID and secret, and allow the domain in the PayHere portal. Test in sandbox, then set `PAYHERE_SANDBOX=false`.
- [ ] Mintpay / Koko: switch them on in Global settings only once the merchant accounts are approved. Their payment APIs still need connecting; today they only show on product pages as the instalment line.
- [ ] Set up email (Strapi email provider, e.g. SMTP / Resend / SendGrid) if you want automatic order emails.
- [ ] Delete the demo `WELCOME10` coupon or change it. Set `SEED_DEMO=false`.
- [ ] Create admin users with the right roles (e.g. an "Editor" role for staff who only handle orders and products).

---

## Day-to-day store management

| Task | Where in Strapi |
| --- | --- |
| Add a product | Content Manager → Product → Create. Add a variant for each size with its stock, then Publish. |
| Put something on sale | Set **Compare at price** higher than **Price**. It then shows in `/collections/sale` with a "Save" badge. |
| Process an order | Content Manager → Order. Update Order status, Payment status, Courier and Tracking number. Customers see these on the tracking page and in their account. |
| Cancel an order | Set Order status to **Cancelled**. Stock goes back automatically. |
| Change the homepage | Content Manager → Homepage (slides, tiles, sections, banner, video, Instagram images). |
| Change the menu | Content Manager → Navigation. |
| Delivery fee / free-delivery amount | Content Manager → Global settings. |
| Discount codes | Content Manager → Coupon. |
| Newsletter list | Content Manager → Newsletter subscriber. Use the export in the list view. |

---

## Store analytics

The dashboard has an **Analytics** item in the left menu (pie-chart icon). Pick a period – today, last 7/30/90 days, this or last month, this year, last 12 months or custom dates – and every figure is compared with the period before.

| Tab | What it shows |
| --- | --- |
| Overview | Sales, orders, average order value, conversion rate, visitors, items sold, add-to-bag rate, checkout drop-off, a daily/monthly trend chart, the shopper journey (visit → product → bag → checkout → order), orders to fulfil, unfinished card payments, low stock |
| Products | Most viewed, best sellers, most added to bag, view-to-purchase rate, sales by category, products viewed a lot but not bought, products nobody viewed |
| Orders | Discounts, delivery fees, cancellations, items per order, order status, payment methods, delivery districts, busiest hours and days, discount codes, latest orders |
| Customers | Customers who ordered, first-time vs returning, new accounts, repeat rate, top customers |
| Traffic | Visits, page views, pages per visit, bag drop-off, where visitors come from (with orders and sales per source), devices, top pages, campaigns, searches and searches with no results |
| Inventory | Units and value in stock, sizes running low, sizes sold out (with how many sold in the period) |

Exports: orders, daily figures and product stats as CSV (opens in Excel or Google Sheets). The page refreshes itself every 2 minutes and shows how many people are on the site right now.

**How it works.** Sales figures come straight from the orders. Visits come from light, cookie-free tracking on the storefront (`web/src/lib/track.ts` → `/api/collect` → CMS `/api/analytics/collect`). It stores a random visitor id, page, product, device, referring site and `utm_*` campaign tags – never names, emails or IP addresses. Bots and link previews are ignored, and shoppers with “Do Not Track” or Global Privacy Control on are not counted. Events are kept for 400 days (`ANALYTICS_RETENTION_DAYS`) in the `jr_analytics_events` table. Times use `STORE_TIMEZONE` (default `Asia/Colombo`).

A “sale” is an order that isn’t cancelled or refunded; card orders count once PayHere confirms payment. Tag links in posts and ads like `https://janerabel.lk/collections/new-arrivals?utm_source=instagram&utm_campaign=new-drop` to see campaigns in the Traffic tab.

Privacy policy wording to add: *“We use privacy-friendly analytics to understand how our store is used. It doesn’t use cookies or collect personal details, and it respects your browser’s Do Not Track setting.”*

## Project structure

```
cms/
  src/api/            content types (product, category, collection, order, coupon, page, testimonial,
                      newsletter-subscriber, global, homepage, navigation) + checkout API
  src/api/checkout/   pricing, order creation, stock, PayHere, tracking, account orders, newsletter
  src/components/     shared, shop, home and nav components
  src/seed/           demo content seeded on first boot
  src/index.ts        public permissions + restock on cancel
  seed/               demo images + product data
web/
  src/app/            routes (home, collections, products, search, cart, checkout, account, track-order, pages)
  src/app/api/        server routes that talk to Strapi (checkout, quote, auth, newsletter, track, revalidate)
  src/components/     layout, home sections, product, collection, cart, ui
  src/lib/            Strapi client, cached data queries, cart store, types
```

**Brand tokens:** gold `#CCA435`, black `#070707`, ivory `#F4EFE6`, Poppins 300–600. These are set in `web/src/app/globals.css`.
