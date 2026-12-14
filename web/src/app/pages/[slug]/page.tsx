import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getPage } from '@/lib/data';
import { plainText } from '@/lib/format';
import Blocks from '@/components/ui/Blocks';

type Props = PageProps<'/pages/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPage(slug);
  if (!p) return { title: 'Not found' };
  return { title: p.seo?.metaTitle || p.title, description: p.seo?.metaDescription || plainText(p.content), alternates: { canonical: `/pages/${slug}` } };
}

async function Content({ params }: { params: Props['params'] }) {
  const { slug } = await params;
  const p = await getPage(slug);
  if (!p) notFound();
  return (
    <article>
      <h1 className="h-display mb-10 text-center text-2xl md:text-3xl">{p.title}</h1>
      <Blocks content={p.content} />
    </article>
  );
}

export default function CmsPage(props: Props) {
  return (
    <div className="container-x max-w-3xl py-16 md:py-24">
      <Suspense fallback={<div className="h-64 animate-pulse bg-panel" />}><Content params={props.params} /></Suspense>
    </div>
  );
}
