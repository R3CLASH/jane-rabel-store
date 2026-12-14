import type { Metadata } from 'next';
import { Suspense } from 'react';
import CheckoutForm from './CheckoutForm';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export default function CheckoutPage() {
  return <Suspense fallback={<div className="container-x min-h-[60vh] py-16" />}><CheckoutForm /></Suspense>;
}
