import "./globals.css";
import Navigation from '@/components/Navigation';
import TopLoadingBar from '@/components/TopLoadingBar';
import PageTransition from '@/components/PageTransition';
import { CartProvider } from '@/context/CartContext';

export const metadata = {
  title: "LayerForge — Industrial 3D Printing & Rapid Prototyping",
  description:
    "Precision additive manufacturing, instant 3D print quoting, engineering hardware catalog, and technical consultancy.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className="antialiased relative min-h-screen bg-[#071126] text-slate-100 selection:bg-yellow-400/25 selection:text-yellow-200"
        suppressHydrationWarning
      >
        <CartProvider>
          <TopLoadingBar />
          <Navigation />
          <main className="min-h-screen pt-20 pb-24 md:pb-16">
            <PageTransition>{children}</PageTransition>
          </main>
        </CartProvider>
      </body>
    </html>
  );
}
