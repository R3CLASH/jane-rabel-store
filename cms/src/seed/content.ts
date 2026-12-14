/**
 * Demo content for a fresh install. Everything here is placeholder copy written for
 * Jane Rabel – review every page with the client before launch.
 */
export const categories = [
  { name: 'Dresses', slug: 'dresses', sortOrder: 1 },
  { name: 'Maxi Dresses', slug: 'maxi-dresses', parent: 'dresses', sortOrder: 2 },
  { name: 'Party Dresses', slug: 'party-dresses', parent: 'dresses', sortOrder: 3 },
  { name: 'Tops', slug: 'tops', sortOrder: 4 },
  { name: 'Oversized Tees', slug: 'oversized-tees', parent: 'tops', sortOrder: 5 },
  { name: 'Skirts', slug: 'skirts', sortOrder: 6 },
  { name: 'Sets', slug: 'sets', sortOrder: 7 },
  { name: 'Gift Vouchers', slug: 'gift-vouchers', sortOrder: 8 },
];

export const collections = [
  { name: 'Noir Edit', slug: 'noir-edit', image: 'tile-noir.jpg', description: 'Black, refined and made for every hour.' },
  { name: 'Golden Hour', slug: 'golden-hour', image: 'tile-golden.jpg', description: 'Evening pieces with a warm, golden glow.' },
  { name: 'Party Wear', slug: 'party-wear', image: 'tile-party.jpg', description: 'Statement looks for nights worth dressing up for.' },
  { name: 'Office Wear', slug: 'office-wear', image: 'tile-office.jpg', description: 'Polished pieces for the working week.' },
];

export const pages: { title: string; slug: string; body: string }[] = [
  { title: 'About Us', slug: 'about-us', body: `
## Made for confident women
Jane Rabel creates timeless pieces for modern women in Sri Lanka. Every collection is designed with clean lines, considered fabrics and a fit that feels as good as it looks.
## What we believe
- Design with purpose – every piece earns its place in your wardrobe.
- Quality you can feel – fabrics chosen for comfort, drape and wear.
- Made for confident women – styles that move with you from day to night.
` },
  { title: 'Contact Us', slug: 'contact', body: `
## We would love to hear from you
Questions about sizing, an order or a delivery? Message us on WhatsApp or send us an email and our team will get back to you during business hours.
- WhatsApp: +94 XX XXX XXXX
- Email: hello@janerabel.lk
- Store hours: Monday to Saturday, 10.00 am – 7.00 pm
` },
  { title: 'Size Guide', slug: 'size-guide', body: `
## Finding your size
Our pieces follow UK sizing. Measure your bust, waist and hips and compare them with the chart below. If you are between sizes, choose the larger size for a relaxed fit.
- UK 6 / XS – Bust 31", Waist 24", Hips 34"
- UK 8 / S – Bust 33", Waist 26", Hips 36"
- UK 10 / M – Bust 35", Waist 28", Hips 38"
- UK 12 / L – Bust 37", Waist 30", Hips 40"
- UK 14 / XL – Bust 39", Waist 32", Hips 42"
- UK 16 / XXL – Bust 41", Waist 34", Hips 44"
` },
  { title: 'FAQ', slug: 'faq', body: `
## How long does delivery take?
Orders are delivered islandwide within 2–4 working days. Colombo orders usually arrive sooner.
## How much is delivery?
A flat delivery fee applies, and delivery is free on orders above the free-delivery amount shown on the site.
## Which payment methods do you accept?
Cash on delivery, bank transfer and card payments. Instalment options are shown at checkout when available.
## Can I exchange an item?
Yes – please read our Exchange Policy for the details.
` },
  { title: 'Exchange Policy', slug: 'exchange-policy', body: `
## Exchanges
Unworn items with their original tags may be exchanged within 7 days of delivery for a different size or another item of equal value.
- Contact us with your order number before sending an item back.
- Sale items and gift vouchers are not eligible for exchange.
- Items must be returned in their original condition and packaging.
` },
  { title: 'Shipping & Delivery', slug: 'shipping', body: `
## Islandwide delivery
We deliver across Sri Lanka through trusted courier partners. You will receive your tracking details once your order ships.
` },
  { title: 'Terms & Conditions', slug: 'terms-conditions', body: `
## Terms of use
By using this website and placing an order you agree to these terms. Prices are in Sri Lankan rupees and may change without notice. We reserve the right to cancel orders affected by pricing or stock errors.
` },
  { title: 'Privacy Policy', slug: 'privacy-policy', body: `
## Your privacy
We only collect the details needed to process your order and improve your experience. We never sell your personal information. You can ask us to update or delete your data at any time.
` },
];
