import { formatPrice } from '@/lib/format';

export default function FreeShippingBar({ subtotal, threshold }: { subtotal: number; threshold: number }) {
  if (!threshold) return null;
  const left = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div>
      <p className="mb-2 text-xs text-ivory/80">
        {left > 0 ? <>You are <span className="text-gold">{formatPrice(left)}</span> away from free delivery.</> : <span className="text-gold">You have unlocked free islandwide delivery.</span>}
      </p>
      <div className="h-[3px] w-full bg-ivory/10"><div className="h-full bg-brand transition-all duration-500" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
