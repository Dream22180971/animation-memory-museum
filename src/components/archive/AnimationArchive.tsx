import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { animations } from "@/lib/animations";
import ArchiveCard from "./ArchiveCard";

export default function AnimationArchive() {
  return (
    <section id="archive" className="exhibit-section">
      <header className="page-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="archive-kicker">Classic archive</p>
          <h2 className="section-title mt-2">经典动画档案</h2>
        </div>
        <Link href="/archive" className="retro-button retro-button-secondary">查看全部 {animations.length} 部 <ArrowRight size={16} /></Link>
      </header>
      <div className="catalog-grid">
        {animations.slice(0, 6).map((item) => <ArchiveCard key={item.slug} item={item} />)}
      </div>
    </section>
  );
}
