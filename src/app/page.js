"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import ProductCard from "../components/ProductCard";
import { products } from "@/data/products";

const ModelViewer = dynamic(() => import("../components/ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="h-[360px] w-full rounded-xl border border-blue-400/20 bg-[#091530] blueprint-grid flex items-center justify-center">
      <span className="font-mono text-xs uppercase tracking-widest text-blue-300">
        Loading 3D Mesh...
      </span>
    </div>
  ),
});

const HERO_MODELS = [
  { label: "Drone Frame", url: "/models/drone-frame.stl" },
  { label: "Gearbox", url: "/models/gear.stl" },
  { label: "Bracket", url: "/models/bracket.stl" },
  { label: "Enclosure", url: "/models/enclosure.stl" },
];

const EASE_OUT = [0.22, 1, 0.36, 1];

export default function Home() {
  const [activeModel, setActiveModel] = useState(0);
  const featuredProducts = products.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#071126] text-slate-100 overflow-x-clip">
      {/* Blue & Yellow Blueprint Hero */}
      <section className="relative border-b border-blue-400/15 blueprint-grid">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#071126]/30 via-transparent to-[#071126]"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          {/* Left Concise Copy & CTAs */}
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
          >
            <span className="inline-block font-mono text-xs font-semibold uppercase tracking-[0.2em] text-yellow-400">
              Precision 3D Manufacturing
            </span>

            <h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.04]">
              Print parts built to spec.
            </h1>

            <p className="mt-4 max-w-md text-base leading-relaxed text-slate-300">
              Upload your CAD file for instant quoting or order calibrated assemblies.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/3d-printing"
                className="rounded-lg bg-yellow-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-all duration-200 hover:bg-yellow-300 active:scale-[0.97]"
              >
                Upload 3D Model
              </Link>
              <Link
                href="/products"
                className="rounded-lg border border-blue-400/30 bg-[#0d1c3d] px-5 py-3 text-sm font-semibold text-blue-100 transition-all duration-200 hover:border-yellow-400/50 hover:text-white active:scale-[0.97]"
              >
                Browse Catalog
              </Link>
            </div>
          </motion.div>

          {/* Right Live Interactive 3D CAD Viewport */}
          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT }}
          >
            <div className="rounded-2xl border border-blue-400/20 bg-[#0d1c3d] p-3 shadow-2xl">
              <ModelViewer
                url={HERO_MODELS[activeModel].url}
                height="h-[340px] sm:h-[380px]"
                color="#facc15"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap gap-1.5">
                  {HERO_MODELS.map((item, idx) => (
                    <button
                      type="button"
                      key={item.label}
                      onClick={() => setActiveModel(idx)}
                      className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors ${
                        activeModel === idx
                          ? "bg-yellow-400 font-semibold text-slate-950"
                          : "bg-[#091530] text-blue-200 hover:bg-blue-900/50"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-blue-300/80">
                  Drag to rotate &middot; Scroll to zoom
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Catalog */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <motion.div
          className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
        >
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-yellow-400">
              Catalog
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Featured Services &amp; Parts
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-blue-300 transition-colors hover:text-yellow-300"
          >
            View all products &rarr;
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {featuredProducts.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: index * 0.08, ease: EASE_OUT }}
            >
              <Link href={`/products/${product.id}`} className="block h-full">
                <ProductCard product={product} />
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Compact Footer */}
      <footer className="border-t border-blue-400/15 bg-[#050c1c] py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:px-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-base font-bold text-white">
              Layer<span className="text-yellow-400">Forge</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              sales@layerforge.com &middot; San Francisco, CA
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <Link href="/3d-printing" className="hover:text-yellow-300 transition-colors">
              3D Printing
            </Link>
            <Link href="/products" className="hover:text-yellow-300 transition-colors">
              Catalog
            </Link>
            <Link href="/consultancy" className="hover:text-yellow-300 transition-colors">
              Consultancy
            </Link>
            <Link href="/orders" className="hover:text-yellow-300 transition-colors">
              Orders
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
