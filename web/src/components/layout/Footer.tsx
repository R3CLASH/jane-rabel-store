import Image from 'next/image';
import Link from 'next/link';
import { getGlobal, getNavigation } from '@/lib/data';
import { mediaUrl } from '@/lib/strapi';
import { SocialIcon } from '../ui/Icons';
import Newsletter from './Newsletter';
import Year from '../ui/Year';

export default async function Footer() {
  const [g, nav] = await Promise.all([getGlobal(), getNavigation()]);
  return (
    <footer className="border-t border-line bg-coal">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.4fr]">
        <div>
          <Image src={mediaUrl(g?.logo?.url) || '/logo.svg'} alt={g?.siteName || 'Jane Rabel'} width={170} height={24} className="mb-6 h-6 w-auto" />
          <p className="max-w-sm text-sm leading-7 text-mute">{g?.footerAbout}</p>
          <ul className="mt-6 flex gap-4">
            {g?.socialLinks?.map((s) => (
              <li key={s.platform}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.platform} className="grid h-10 w-10 place-items-center border border-line text-ivory/80 transition-colors hover:border-gold hover:text-gold">
                  <SocialIcon platform={s.platform} className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="h-display mb-5 text-[13px]">Information</h3>
          <ul className="space-y-3 text-sm text-mute">
            {nav.footerLinks.map((l) => <li key={l.url}><Link href={l.url} className="inline-block py-1 hover:text-gold">{l.label}</Link></li>)}
          </ul>
        </div>
        <Newsletter title={g?.newsletterTitle} text={g?.newsletterText} />
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute md:flex-row">
          <p>© <Year /> {g?.siteName || 'Jane Rabel'}. All rights reserved.</p>
          <p>Cash on delivery · Bank transfer · Visa · Mastercard</p>
        </div>
      </div>
    </footer>
  );
}
