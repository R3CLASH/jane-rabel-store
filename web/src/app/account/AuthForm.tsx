'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || 'Something went wrong.'); return; }
    router.push('/account'); router.refresh();
  }
  return (
    <div className="container-x flex min-h-[60vh] items-center justify-center py-16">
      <form onSubmit={submit} className="w-full max-w-md space-y-5 border border-line bg-coal p-8 md:p-10">
        <h1 className="h-display text-center text-xl">{mode === 'login' ? 'Log in' : 'Create account'}</h1>
        {mode === 'register' && <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" className="field" autoComplete="name" /></div>}
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="field" autoComplete="email" /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required minLength={6} className="field" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></div>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <button className="btn-gold w-full" disabled={busy}>{busy ? '…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        <p className="text-center text-sm text-mute">
          {mode === 'login' ? <>New here? <Link href="/account/register" className="text-gold underline underline-offset-4">Create an account</Link></> : <>Already have an account? <Link href="/account/login" className="text-gold underline underline-offset-4">Log in</Link></>}
        </p>
      </form>
    </div>
  );
}
