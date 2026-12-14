import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center gap-5 py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="h-display text-2xl">Page not found</h1>
      <p className="text-mute">The page you are looking for has moved or no longer exists.</p>
      <Link href="/collections/new-arrivals" className="btn-outline mt-4">Shop new arrivals</Link>
    </div>
  );
}
