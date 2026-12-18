import type { Metadata } from "next";
import Link from "next/link";
import { PenLine } from "lucide-react";
import ArchiveExplorer from "@/components/archive/ArchiveExplorer";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import JsonLd from "@/components/seo/JsonLd";
import { animations } from "@/lib/animations";
import { pageMetadata } from "@/lib/metadata";
import { archiveJsonLd } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: "完整动画档案",
  description: "浏览 00 后国产动画完整档案，按年份与类型筛选已核对来源的馆藏收录。",
  path: "archive",
});

export default function ArchivePage() {
  return (
    <div className="museum-page">
      <JsonLd data={archiveJsonLd(animations)} />
      <Navbar />
      <main className="site-shell page-main">
        <header className="page-heading flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="archive-kicker">Complete archive</p>
            <h1 className="page-title mt-2">完整动画档案</h1>
          </div>
          <Link href="/#contribute" className="retro-button retro-button-secondary"><PenLine size={16} />写进我的回忆册</Link>
        </header>
        <ArchiveExplorer />
      </main>
      <Footer />
    </div>
  );
}
