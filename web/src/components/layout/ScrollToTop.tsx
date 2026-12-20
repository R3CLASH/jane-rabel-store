'use client';
import { useEffect, useState } from 'react';

/** Gold "back to top" button. Appears after the shopper scrolls down; sits above the WhatsApp button when that is shown. */
export default function ScrollToTop({ aboveWhatsApp = false }: { aboveWhatsApp?: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setShow(window.scrollY > Math.max(600, window.innerHeight * 0.8)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // Move keyboard focus back to the top of the page for keyboard and screen-reader users.
    const logo = document.querySelector<HTMLElement>('header a[href="/"]');
    logo?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`fixed right-6 z-30 grid h-11 w-11 place-items-center border border-brand bg-ink/90 text-brand shadow-lg shadow-black/30 backdrop-blur transition-all duration-300 hover:bg-brand hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        aboveWhatsApp ? 'bottom-[5.25rem]' : 'bottom-5 md:bottom-6'
      } ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
      </svg>
    </button>
  );
}
