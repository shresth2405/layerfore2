import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navigation from '@/components/Navigation';
import TopLoadingBar from '@/components/TopLoadingBar';
import PageTransition from '@/components/PageTransition';
import { CartProvider } from '@/context/CartContext';

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata = {
  title: "LayerForge — Industrial 3D Printing & Rapid Prototyping",
  description:
    "Precision additive manufacturing, instant 3D print quoting, engineering hardware catalog, and technical consultancy.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${jakarta.variable} ${jetbrains.variable} antialiased relative min-h-screen bg-[#080a0f] text-zinc-100 selection:bg-amber-400/25 selection:text-amber-200`}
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
