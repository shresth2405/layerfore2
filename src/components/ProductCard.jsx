'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';

const CATEGORY_FALLBACK = {
  printing: '/images/product-printing.jpg',
  prototyping: '/images/product-prototyping.jpg',
  manufacturing: '/images/product-manufacturing.jpg',
};

export default function ProductCard({
  product,
  title: propTitle,
  description: propDesc,
  price: propPrice,
  images: propImages,
  onBuy,
}) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const title = product?.productName || propTitle;
  const description = product?.description || propDesc;
  const price = product?.price ?? propPrice;
  const rawThumb = product?.thumbnail || propImages;
  const isLegacyPlaceholder =
    typeof rawThumb === 'string' &&
    ['/window.svg', '/globe.svg', '/file.svg', '/LayerForge.png'].includes(rawThumb);

  const imageSrc = isLegacyPlaceholder
    ? CATEGORY_FALLBACK[product?.category] || '/images/product-printing.jpg'
    : rawThumb || CATEGORY_FALLBACK[product?.category] || '/images/product-printing.jpg';

  if (!title || !description || price === undefined || price === null) {
    return null;
  }

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (onBuy) {
      onBuy();
    } else if (product) {
      addToCart({
        _id: product._id,
        title: product.productName,
        price: product.price,
        thumbnail: imageSrc,
        quantity: 1,
      });
    } else {
      addToCart({
        title,
        description,
        price,
        images: imageSrc,
      });
    }

    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  const categoryLabel = product?.category
    ? `${product.category.charAt(0).toUpperCase()}${product.category.slice(1)}`
    : 'Hardware';
  const materialLabel = product?.materials?.[0];

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-blue-400/20 bg-[#0d1c3d] transition-colors duration-200 hover:border-yellow-400/60"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#091530] border-b border-blue-400/15">
        {!imgFailed ? (
          <img
            src={imageSrc}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-blue-300/60">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
              <path d="M3 7l9 5 9-5M12 22V12" />
            </svg>
            <span className="text-xs font-mono uppercase tracking-wider">LayerForge Part</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-300">
          <span className="text-yellow-400">{categoryLabel}</span>
          {materialLabel && (
            <>
              <span className="text-blue-400/40">&middot;</span>
              <span className="truncate">{materialLabel}</span>
            </>
          )}
        </div>

        <h3 className="text-base font-semibold text-white leading-snug mb-1.5">
          {title}
        </h3>
        <p className="text-sm text-slate-300 line-clamp-2 leading-relaxed mb-5">
          {description}
        </p>

        <div className="mt-auto flex items-center justify-between pt-3 border-t border-blue-400/15">
          <span className="font-mono text-lg font-semibold text-white tabular-nums">
            ₹{Number(price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <button
            type="button"
            onClick={handleAddToCart}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.96] ${
              added
                ? 'bg-blue-500/20 text-yellow-300 border border-yellow-400/50'
                : 'bg-yellow-400 text-slate-950 hover:bg-yellow-300'
            }`}
          >
            {added ? 'Added' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
