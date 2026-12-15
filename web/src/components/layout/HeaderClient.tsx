'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { cartCount, useCart } from '@/lib/cart';
import { IconBag, IconChevronDown, IconClose, IconMenu, IconSearch, IconUser } from '../ui/Icons';

type Menu = { label: string; url: string; highlight?: boolean; links?: { label: string; url: string }[]; features: { label: string; url: string; image: string | null }[] }[];

export default function HeaderClient({ menu, siteName, logoUrl }: { menu: Menu; siteName: string; logoUrl: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const items = useCart((s) => s.items);
  const setCartOpen = useCart((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const closeAll = () => { setMobileOpen(false); setSearchOpen(false); setOpenMenu(null); };
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const count = mounted ? cartCount(items) : 0;

  return (
    <header className={`sticky top-0 z-40 border-b transition-colors duration-300 ${scrolled ? 'border-line bg-ink/95 backdrop-blur' : 'border-transparent bg-ink'}`}>
      <div className="container-x grid h-16 grid-cols-[1fr_auto_1fr] items-center md:h-20">
        <div className="flex items-center gap-5">
          <button className="-m-2.5 p-2.5 text-ivory lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
            <IconMenu className="h-6 w-6" />
          </button>
          <button className="-m-2.5 p-2.5 text-ivory hover:text-gold lg:hidden" aria-label="Search" onClick={() => setSearchOpen(true)}>
            <IconSearch className="h-5 w-5" />
          </button>
        </div>
        <Link href="/" aria-label={`${siteName} home`} className="block">
          <Image src={logoUrl} alt={siteName} width={180} height={25} priority className="h-[22px] w-auto md:h-[26px]" />
        </Link>
        <div className="flex items-center justify-end gap-5 md:gap-6">
          <Link href="/account" aria-label="Account" className="-m-2.5 hidden p-2.5 text-ivory hover:text-gold sm:block"><IconUser className="h-5 w-5" /></Link>
          <button aria-label="Search" onClick={() => setSearchOpen(true)} className="-m-2.5 hidden p-2.5 text-ivory hover:text-gold lg:block"><IconSearch className="h-5 w-5" /></button>
          <button aria-label={`Bag, ${count} items`} onClick={() => setCartOpen(true)} className="relative -m-2.5 p-2.5 text-ivory hover:text-gold">
            <IconBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-ink">{count}</span>
            )}
          </button>
        </div>
      </div>

      <Suspense fallback={null}><PathWatcher onChange={closeAll} /></Suspense>
      {/* Desktop navigation */}
      <nav aria-label="Main" className="hidden lg:block" onMouseLeave={() => setOpenMenu(null)}>
        <ul className="flex justify-center gap-9 pb-4">
          {menu.map((m, i) => (
            <li key={m.label} onMouseEnter={() => setOpenMenu(m.links?.length ? i : null)}>
              <Link href={m.url} className={`link-u text-[11px] font-normal uppercase tracking-[var(--tracking-brand)] ${m.highlight ? 'text-gold' : 'text-ivory/85 hover:text-gold'}`}
                aria-haspopup={m.links?.length ? 'true' : undefined} aria-expanded={openMenu === i}>
                {m.label}
              </Link>
            </li>
          ))}
        </ul>
        {openMenu !== null && menu[openMenu]?.links?.length ? (
          <div className="absolute inset-x-0 top-full animate-fade-in border-y border-line bg-coal">
            <div className="container-x grid grid-cols-[220px_1fr] gap-16 py-10">
              <ul className="space-y-3.5">
                {menu[openMenu].links!.map((l) => (
                  <li key={l.url}><Link href={l.url} className="text-[12px] uppercase tracking-[var(--tracking-wide2)] text-ivory/80 hover:text-gold">{l.label}</Link></li>
                ))}
              </ul>
              <div className="flex justify-end gap-6">
                {menu[openMenu].features.map((f) => (
                  <Link key={f.url + f.label} href={f.url} className="group w-[220px]">
                    <div className="relative aspect-[4/5] overflow-hidden bg-panel">
                      {f.image && <Image src={f.image} alt={f.label} fill sizes="220px" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
                    </div>
                    <p className="mt-3 text-[11px] uppercase tracking-[var(--tracking-brand)] text-ivory group-hover:text-gold">{f.label}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </nav>

      {/* Search overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-sm" onClick={() => setSearchOpen(false)}>
          <div className="animate-fade-in border-b border-line bg-coal" onClick={(e) => e.stopPropagation()}>
            <form className="container-x flex items-center gap-4 py-6" role="search"
              onSubmit={(e) => { e.preventDefault(); const q = searchRef.current?.value.trim(); if (q) router.push(`/search?q=${encodeURIComponent(q)}`); }}>
              <IconSearch className="h-5 w-5 text-gold" />
              <input ref={searchRef} name="q" placeholder="Search for dresses, tops, sets…" aria-label="Search"
                className="flex-1 bg-transparent text-lg text-ivory outline-none placeholder:text-mute/60" />
              <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} className="text-ivory hover:text-gold"><IconClose className="h-6 w-6" /></button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/70" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm animate-fade-in flex-col overflow-y-auto border-r border-line bg-coal">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Image src={logoUrl} alt={siteName} width={140} height={20} className="h-5 w-auto" />
              <button aria-label="Close menu" onClick={() => setMobileOpen(false)}><IconClose className="h-6 w-6" /></button>
            </div>
            <ul className="flex-1 px-5 py-3">
              {menu.map((m, i) => (
                <li key={m.label} className="border-b border-ivory/10">
                  {m.links?.length ? (
                    <>
                      <button className="flex w-full items-center justify-between py-4 text-[13px] uppercase tracking-[var(--tracking-brand)]"
                        onClick={() => setExpanded(expanded === i ? null : i)} aria-expanded={expanded === i}>
                        {m.label}<IconChevronDown className={`h-4 w-4 transition-transform ${expanded === i ? 'rotate-180' : ''}`} />
                      </button>
                      {expanded === i && (
                        <ul className="space-y-3 pb-4 pl-3">
                          {m.links.map((l) => <li key={l.url}><Link href={l.url} className="text-[13px] text-ivory/75">{l.label}</Link></li>)}
                        </ul>
                      )}
                    </>
                  ) : (
                    <Link href={m.url} className={`block py-4 text-[13px] uppercase tracking-[var(--tracking-brand)] ${m.highlight ? 'text-gold' : ''}`}>{m.label}</Link>
                  )}
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-line px-5 py-5 text-[12px] uppercase tracking-[var(--tracking-wide2)] text-ivory/75">
              <Link href="/account" className="flex items-center gap-3"><IconUser className="h-4 w-4" /> Account</Link>
              <Link href="/track-order" className="flex items-center gap-3"><IconBag className="h-4 w-4" /> Track your order</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

/** Closes menus after navigation. Lives in its own Suspense boundary so the header stays in the static shell. */
function PathWatcher({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    onChange();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
}
