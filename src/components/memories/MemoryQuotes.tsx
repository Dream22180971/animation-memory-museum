import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { animations, quoteCount } from "@/lib/animations";

const featuredQuoteSlugs = ["qin-shi-ming-yue", "chaoshou-wuzhuang", "kaijia-yongshi"];
const selections = featuredQuoteSlugs
  .map((slug) => animations.find((item) => item.slug === slug && item.classicQuotes.length))
  .filter((item): item is (typeof animations)[number] => Boolean(item));

export default function MemoryQuotes() {
  return (
    <section id="memories" className="exhibit-section">
      <header className="page-heading flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="archive-kicker">On the air</p>
          <h2 className="section-title mt-2">名台词回放</h2>
        </div>
        <Link href="/quotes" className="retro-button retro-button-ghost">全部 {quoteCount} 条台词 <ArrowRight size={15} /></Link>
      </header>
      <div className="grid gap-8 md:grid-cols-3 md:gap-12">
        {selections.map(({ slug, classicQuotes: [quote], name }) => (
          <Link key={slug} href={`/quotes?animation=${slug}`} className="group flex flex-col border-l-2 border-primary/45 pl-5 transition-colors hover:border-primary">
            <blockquote className="flex-1 font-serif-sc text-xl leading-relaxed font-bold lg:text-2xl">“{quote.line}”</blockquote>
            <p className="mt-4 text-sm text-muted group-hover:text-primary-light">{quote.speaker} · 《{name}》</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
