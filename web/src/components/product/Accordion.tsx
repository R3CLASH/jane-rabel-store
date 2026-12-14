export default function Accordion({ items }: { items: { title: string; content: React.ReactNode }[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.filter((i) => i.content).map((i, k) => (
        <details key={i.title} className="group" open={k === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[12px] uppercase tracking-[var(--tracking-brand)] hover:text-gold [&::-webkit-details-marker]:hidden">
            {i.title}
            <span className="text-lg leading-none text-gold transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="pb-5 text-sm leading-7 text-ivory/80">{i.content}</div>
        </details>
      ))}
    </div>
  );
}
