'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useCart } from '@/context/CartContext';
import { getBackendUrl } from '@/lib/backendUrl';

const ModelViewer = dynamic(() => import('../../../components/ModelViewer'), { ssr: false });

const CATEGORY_FALLBACK = {
  printing: '/images/product-printing.jpg',
  prototyping: '/images/product-prototyping.jpg',
  manufacturing: '/images/product-manufacturing.jpg',
};

function resolveImage(url, category) {
  if (!url || ['/window.svg', '/globe.svg', '/file.svg', '/LayerForge.png'].includes(url)) {
    return CATEGORY_FALLBACK[category] || '/images/product-printing.jpg';
  }
  return url;
}

export default function ProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.productId;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modelUrl, setModelUrl] = useState(null);
  const [loadingModel, setLoadingModel] = useState(false);
  const [show3DModel, setShow3DModel] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [viewerError, setViewerError] = useState('');

  const { addToCart } = useCart();

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${getBackendUrl()}/product/getProduct/${productId}`);
        const item = res.data.data;
        setProduct(item);
        const primary = resolveImage(item?.thumbnail || item?.images?.[0], item?.category);
        setSelectedImage(primary);
      } catch (err) {
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };
    if (productId) fetchProduct();
  }, [productId]);

  const handleView3D = async () => {
    setViewerError('');
    setLoadingModel(true);
    try {
      const res = await axios.get(`${getBackendUrl()}/product/load3d/${productId}`);
      setModelUrl(res.data.data.modelUrl);
      setShow3DModel(true);
    } catch (err) {
      console.error('Error loading 3D model:', err);
      setViewerError('Interactive 3D geometry is unavailable for this item.');
    } finally {
      setLoadingModel(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#071126] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-7xl grid grid-cols-1 gap-12 lg:grid-cols-2 animate-pulse">
          <div className="aspect-[4/3] rounded-2xl border border-blue-400/20 bg-[#0d1c3d]" />
          <div className="space-y-4 py-6">
            <div className="h-3 w-28 rounded bg-white/10" />
            <div className="h-10 w-3/4 rounded bg-white/10" />
            <div className="h-8 w-36 rounded bg-white/10" />
            <div className="h-24 w-full rounded bg-white/5" />
            <div className="h-12 w-48 rounded-lg bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#071126] px-4 py-20 text-center text-zinc-300">
        <p className="text-lg font-semibold text-white">Product not found</p>
        <Link
          href="/products"
          className="mt-4 inline-block rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-200 hover:border-white/30"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const normalizedImages = (product.images?.length ? product.images : [product.thumbnail]).map((img) =>
    resolveImage(img, product.category)
  );
  const uniqueImages = [...new Set(normalizedImages)];
  const specEntries = product.specs && typeof product.specs === 'object' ? Object.entries(product.specs) : [];

  return (
    <div className="min-h-screen bg-[#071126] text-zinc-100">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link href="/products" className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-400 hover:text-zinc-200 mb-6">
          &larr; Catalog
        </Link>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Gallery */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-blue-400/20 bg-[#0d1c3d]">
              <img
                src={selectedImage || resolveImage(product.thumbnail, product.category)}
                alt={product.productName}
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              {uniqueImages.length > 1 ? (
                <div className="flex gap-2.5 overflow-x-auto">
                  {uniqueImages.map((img, idx) => (
                    <button
                      type="button"
                      key={`${img}-${idx}`}
                      onClick={() => setSelectedImage(img)}
                      className={`h-16 w-20 flex-shrink-0 overflow-hidden rounded-lg border transition ${
                        selectedImage === img
                          ? 'border-yellow-400'
                          : 'border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`${product.productName} view ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={handleView3D}
                disabled={loadingModel}
                className="rounded-lg border border-sky-400/40 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors disabled:opacity-50"
              >
                {loadingModel ? 'Loading 3D Mesh...' : 'Inspect 3D Model'}
              </button>
            </div>
            {viewerError && <p className="mt-2 text-xs text-yellow-300">{viewerError}</p>}
          </div>

          {/* Product Details */}
          <div className="lg:col-span-5 flex flex-col">
            <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">
              {product.category || 'Engineering'}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {product.productName}
            </h1>
            <p className="mt-4 font-mono text-3xl font-semibold text-zinc-100 tabular-nums">
              ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>

            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
              {typeof product.description === 'object'
                ? Object.entries(product.description || {})
                    .map(([k, v]) => `${k}: ${v}`)
                    .join('\n')
                : product.description}
            </p>

            {product.materials?.length > 0 && (
              <div className="mt-6 border-t border-blue-400/20 pt-5">
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-500 mb-2">
                  Compatible Materials
                </p>
                <p className="text-sm text-zinc-200">{product.materials.join(' · ')}</p>
              </div>
            )}

            {specEntries.length > 0 && (
              <div className="mt-5 rounded-xl border border-blue-400/20 bg-[#0d1c3d] divide-y divide-white/[0.06]">
                {specEntries.map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                      {key}
                    </span>
                    <span className="font-mono text-xs font-medium text-zinc-100">{String(val)}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                addToCart({
                  _id: product._id,
                  title: product.productName,
                  price: product.price,
                  thumbnail: resolveImage(product.thumbnail, product.category),
                  quantity: 1,
                });
                router.push('/cart');
              }}
              className="mt-8 w-full rounded-lg bg-yellow-400 px-6 py-3.5 text-sm font-semibold text-zinc-950 hover:bg-yellow-300 transition-colors"
            >
              Add to Cart &amp; Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 3D Model Modal */}
      {show3DModel && modelUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-5xl rounded-2xl border border-white/10 bg-[#0d1c3d] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-blue-400/20 pb-3">
              <p className="font-mono text-xs uppercase tracking-wider text-zinc-300">
                3D Geometry Inspector &middot; {product.productName}
              </p>
              <button
                type="button"
                className="rounded-lg border border-white/10 px-3 py-1 text-xs font-medium text-zinc-300 hover:text-white"
                onClick={() => setShow3DModel(false)}
                aria-label="Close 3D Model Viewer"
              >
                Close
              </button>
            </div>
            <ModelViewer url={modelUrl} />
          </div>
        </div>
      )}
    </div>
  );
}
