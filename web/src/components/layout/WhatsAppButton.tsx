import { IconWhatsApp } from '../ui/Icons';

export default function WhatsAppButton({ number }: { number?: string | null }) {
  const n = (number || '').replace(/\D/g, '');
  if (!n || /X/i.test(number || '')) return null;
  return (
    <a href={`https://wa.me/${n}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-30 grid h-13 w-13 place-items-center rounded-full bg-brand text-ink shadow-lg shadow-black/40 transition-transform hover:scale-105">
      <IconWhatsApp className="h-7 w-7" />
    </a>
  );
}
