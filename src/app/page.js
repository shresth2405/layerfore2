"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import ProductCard from "../components/ProductCard";
import { products } from "@/data/products";

const CAPABILITIES = [
  {
    code: "01",
    title: "Industrial 3D Printing",
    description:
      "Production-grade SLA, SLS, and engineering FDM builds in PA12-CF, ABS, ASA, and rigid photopolymers.",
    href: "/3d-printing",
    cta: "Upload 3D Model",
  },
  {
    code: "02",
    title: "Rapid Prototyping",
    description:
      "24–48 hour functional iterations with ±0.1 mm dimensional accuracy and real-time STL geometry inspection.",
    href: "/products",
    cta: "Explore Catalog",
  },
  {
    code: "03",
    title: "Technical Consultancy",
    description:
      "Design-for-additive-manufacturing reviews, material selection, and low-volume ISO 9001:2015 batch runs.",
    href: "/consultancy",
    cta: "Book Review",
  },
];

const EASE_OUT = [0.22, 1, 0.36, 1];

export default function Home() {
  const featuredProducts = products.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#080a0f] text-zinc-100 overflow-x-clip">
      {/* Editorial Lookbook Collage Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-1/4 h-96 w-96 rounded-full bg-amber-400/[0.06] blur-[120px]"
        />

        <div className="mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            {/* Left Editorial Headline Block */}
            <motion.div
              className="lg:col-span-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
            >
              <h1 className="text-5xl font-bold tracking-tight text-white sm:text-6xl xl:text-[4.25rem] leading-[0.98]">
                CRAFTED{" "}
                <span className="text-amber-400">LAYER</span>{" "}
                BY LAYER.
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT }}
                className="mt-6 max-w-md text-base leading-relaxed text-zinc-400"
              >
                Industrial SLA, SLS, and composite builds machined to tolerance. Upload your mesh or shop calibrated production parts.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22, ease: EASE_OUT }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <Link
                  href="/3d-printing"
                  className="rounded-lg bg-amber-400 px-6 py-3 text-sm font-semibold text-zinc-950 transition-all duration-200 hover:bg-amber-300 active:scale-[0.97]"
                >
                  Start Instant Quote
                </Link>
                <Link
                  href="/products"
                  className="rounded-lg border border-white/15 bg-[#11151d] px-6 py-3 text-sm font-semibold text-zinc-100 transition-all duration-200 hover:border-white/30 hover:bg-[#171c26] active:scale-[0.97]"
                >
                  Explore Catalog
                </Link>
              </motion.div>
            </motion.div>

            {/* Right Asymmetrical Lookbook Collage */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-12 gap-4 items-end">
                {/* Primary Tall Frame */}
                <motion.div
                  initial={{ opacity: 0, y: 24, rotate: -1 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
                  whileHover={{ y: -6 }}
                  className="col-span-7"
                >
                  <Link
                    href="/3d-printing"
                    className="group relative block overflow-hidden rounded-2xl border border-white/15 bg-[#11151d] shadow-2xl"
                  >
                    <img
                      src="/images/hero-facility.jpg"
                      alt="Precision laser additive manufacturing build bay"
                      referrerPolicy="no-referrer"
                      className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080a0f]/95 via-[#080a0f]/45 to-transparent p-5">
                      <span className="font-mono text-[11px] uppercase tracking-widest text-amber-400">
                        Custom Fabrication
                      </span>
                      <p className="mt-1 text-base font-semibold text-white">
                        Instant 3D Print Quoting &rarr;
                      </p>
                    </div>
                  </Link>
                </motion.div>

                {/* Stacked Secondary Lookbook Frames */}
                <div className="col-span-5 flex flex-col gap-4">
                  <motion.div
                    initial={{ opacity: 0, x: 20, y: 12 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.18, ease: EASE_OUT }}
                    whileHover={{ y: -4 }}
                  >
                    <Link
                      href="/products/1"
                      className="group relative block overflow-hidden rounded-2xl border border-white/15 bg-[#11151d] shadow-xl"
                    >
                      <img
                        src="/images/product-printing.jpg"
                        alt="Matte PA12 industrial bracket assembly"
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080a0f]/90 to-transparent px-4 py-3">
                        <p className="text-xs font-semibold text-zinc-100">PA12 Industrial Mounts</p>
                      </div>
                    </Link>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 20, y: 18 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.28, ease: EASE_OUT }}
                    whileHover={{ y: -4 }}
                  >
                    <Link
                      href="/products/2"
                      className="group relative block overflow-hidden rounded-2xl border border-white/15 bg-[#11151d] shadow-xl"
                    >
                      <img
                        src="/images/product-prototyping.jpg"
                        alt="Precision translucent SLA resin planetary gears"
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080a0f]/90 to-transparent px-4 py-3">
                        <p className="text-xs font-semibold text-zinc-100">SLA Planetary Prototypes</p>
                      </div>
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Animated Editorial Marquee Strip */}
        <div className="overflow-hidden border-t border-white/[0.08] bg-[#0b0e15] py-3">
          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, duration: 24, ease: "linear" }}
            className="flex w-max items-center gap-8 font-mono text-xs uppercase tracking-[0.2em] text-zinc-400"
          >
            {[
              "SLA & SLS Production",
              "PA12 Carbon Fiber",
              "Instant STL Inspection",
              "24–48 hr Turnaround",
              "ISO 9001:2015",
              "SLA & SLS Production",
              "PA12 Carbon Fiber",
              "Instant STL Inspection",
              "24–48 hr Turnaround",
              "ISO 9001:2015",
            ].map((item, idx) => (
              <span key={`${item}-${idx}`} className="flex items-center gap-8 whitespace-nowrap">
                <span>{item}</span>
                <span className="text-amber-400/70">&bull;</span>
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <motion.div
          className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
        >
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-sky-400">
              Workflows
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Built for functional prototypes and batch production
            </h2>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {CAPABILITIES.map((cap, index) => (
            <motion.div
              key={cap.code}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: index * 0.08, ease: EASE_OUT }}
              whileHover={{ y: -4 }}
              className="group flex flex-col rounded-xl border border-white/[0.08] bg-[#11151d] p-6 transition-colors hover:border-amber-400/30"
            >
              <span className="font-mono text-xs font-semibold text-amber-400">
                {cap.code}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-white">{cap.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400 flex-1">
                {cap.description}
              </p>
              <Link
                href={cap.href}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 transition-colors group-hover:text-amber-300"
              >
                {cap.cta}{' '}
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                >
                  &rarr;
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured Catalog */}
      <section className="border-t border-white/[0.08] bg-[#0b0e15] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          >
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-amber-400">
                Featured Catalog
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Production Packages &amp; Assemblies
              </h2>
            </div>
            <Link
              href="/products"
              className="text-sm font-medium text-zinc-300 transition-colors hover:text-white"
            >
              View full catalog &rarr;
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: index * 0.08, ease: EASE_OUT }}
              >
                <Link href={`/products/${product.id}`} className="block h-full">
                  <ProductCard product={product} />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#080a0f] py-14">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-10 px-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">Ready to Manufacture?</h2>
            <p className="mt-2 max-w-md text-sm text-zinc-400">
              Speak directly with our engineering team about tolerances, custom tooling, or volume pricing.
            </p>
            <div className="mt-5">
              <Link
                href="/consultancy"
                className="inline-block rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-all duration-200 hover:bg-amber-300 active:scale-[0.98]"
              >
                Contact Engineering Sales
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm text-zinc-400">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-zinc-500 mb-2">
                Contact
              </p>
              <p>sales@layerforge.com</p>
              <p className="mt-1">+1 (555) 123-4567</p>
              <p className="mt-1">San Francisco, CA</p>
            </div>
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-zinc-500 mb-2">
                Platform
              </p>
              <div className="flex flex-col gap-1">
                <Link href="/products" className="hover:text-white transition-colors">Products</Link>
                <Link href="/3d-printing" className="hover:text-white transition-colors">3D Printing</Link>
                <Link href="/orders" className="hover:text-white transition-colors">Orders</Link>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-7xl border-t border-white/[0.06] px-4 pt-6 text-xs text-zinc-500 sm:px-6">
          &copy; {new Date().getFullYear()} LayerForge. Precision additive manufacturing.
        </div>
      </footer>
    </div>
  );
}
