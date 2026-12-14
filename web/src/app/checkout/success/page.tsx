import type { Metadata } from 'next';
import { Suspense } from 'react';
import SuccessView from './SuccessView';

export const metadata: Metadata = { title: 'Thank you', robots: { index: false } };
export default function SuccessPage() {
  return <Suspense fallback={<div className="container-x min-h-[50vh]" />}><SuccessView /></Suspense>;
}
