import type { Metadata } from "next";
import QuoteArchive from "@/components/quotes/QuoteArchive";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { pageMetadata } from "@/lib/metadata";
import { animations, quoteCount } from "@/lib/animations";

export const metadata: Metadata = pageMetadata({
  title: "名台词档案馆",
  description: `${quoteCount} 条国产动画名台词按作品归档——口头禅、登场句与燃点台词的数字档案。`,
  path: "quotes",
});

export default function QuotesPage() {
  return (
    <div className="museum-page">
      <Navbar />
      <main className="page-main">
        <div className="site-shell">
          <QuoteArchive />
          <p className="mt-10 border-t border-white/10 pt-5 font-mono text-[11px] tracking-[0.16em] text-[#b7afa2]">
            共 {animations.length} 部馆藏 · {quoteCount} 条台词 · 持续整理中
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
