import type { Product } from '@/lib/types';
import ProductCard from './ProductCard';

export default function ProductGrid({ products, cols = 4 }: { products: Product[]; cols?: 3 | 4 }) {
  if (!products.length) return <p className="py-16 text-center text-sm text-mute">No products found.</p>;
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 ${cols === 4 ? 'xl:grid-cols-4' : ''}`}>
      {products.map((p, i) => <ProductCard key={p.documentId} product={p} priority={i < 4} />)}
    </div>
  );
}
