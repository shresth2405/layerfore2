'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';
import ProductCard from '@/components/ProductCard';
import Link from 'next/link';
import { getBackendUrl } from '@/lib/backendUrl';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    category: 'all',
    priceRange: 'all',
  });

  useEffect(() => {
    const getProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${getBackendUrl()}/product/getAll`, {
          withCredentials: true,
        });
        setProducts(res.data?.data || []);
      } catch (err) {
        console.error('Error loading products:', err);
        setError('Unable to load catalog right now. Please refresh.');
      } finally {
        setLoading(false);
      }
    };

    getProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    if (filters.category !== 'all' && product.category !== filters.category) return false;
    if (filters.priceRange !== 'all') {
      const [min, max] = filters.priceRange.split('-').map(Number);
      if (product.price < min || product.price > max) return false;
    }
    return true;
  });

  const allCategories = [...new Set(products.map((p) => p.category).filter(Boolean))];
  const priceRanges = ['0-200', '200-400', '400-1000'];

  return (
    <div className="min-h-screen bg-[#071126] py-10 px-4 sm:px-6 text-zinc-100">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-blue-400/20 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">
              Hardware &amp; Print Packages
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Product Catalog
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:w-auto">
            <select
              aria-label="Filter by category"
              className="rounded-lg border border-white/10 bg-[#0d1c3d] px-3.5 py-2 text-sm text-zinc-100 focus:border-yellow-400/60 focus:outline-none"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="all">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by price range"
              className="rounded-lg border border-white/10 bg-[#0d1c3d] px-3.5 py-2 text-sm text-zinc-100 focus:border-yellow-400/60 focus:outline-none"
              value={filters.priceRange}
              onChange={(e) => setFilters({ ...filters, priceRange: e.target.value })}
            >
              <option value="all">All Prices</option>
              {priceRanges.map((range) => (
                <option key={range} value={range}>
                  ₹{range.replace('-', ' – ₹')}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-blue-400/20 bg-[#0d1c3d] animate-pulse"
              >
                <div className="aspect-[4/3] bg-white/[0.04]" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-24 rounded bg-white/[0.08]" />
                  <div className="h-5 w-3/4 rounded bg-white/[0.08]" />
                  <div className="h-4 w-full rounded bg-white/[0.05]" />
                  <div className="mt-4 flex justify-between pt-3 border-t border-white/[0.06]">
                    <div className="h-5 w-20 rounded bg-white/[0.08]" />
                    <div className="h-8 w-24 rounded-lg bg-white/[0.08]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-blue-400/20 bg-[#0d1c3d] p-12 text-center">
            <p className="text-sm text-zinc-400">No products match the selected filters.</p>
            <button
              type="button"
              onClick={() => setFilters({ category: 'all', priceRange: 'all' })}
              className="mt-4 rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-white/30"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <Link key={product._id} href={`/products/${product._id}`} className="block">
                <ProductCard product={product} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
