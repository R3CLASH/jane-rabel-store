'use client';
import { useState } from 'react';

export default function Newsletter({ title, text }: { title?: string | null; text?: string | null }) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email');
    setState('loading');
    const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) });
    const data = await res.json().catch(() => ({}));
    if (res.ok) { setState('done'); setMsg('Thank you – you are on the list.'); }
    else { setState('error'); setMsg(data?.error || 'Please try again.'); }
  }
  return (
    <div>
      <h3 className="h-display mb-3 text-[13px]">{title || 'Newsletter'}</h3>
      <p className="mb-5 text-sm text-mute">{text || 'Sign up to our newsletter to receive exclusive offers.'}</p>
      {state === 'done' ? (
        <p className="text-sm text-gold" role="status">{msg}</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="nl-email" className="sr-only">Email</label>
          <input id="nl-email" name="email" type="email" required placeholder="Your email" className="field" />
          <button className="btn-gold shrink-0" disabled={state === 'loading'}>{state === 'loading' ? '…' : 'Subscribe'}</button>
        </form>
      )}
      {state === 'error' && <p className="mt-2 text-xs text-danger" role="alert">{msg}</p>}
    </div>
  );
}
