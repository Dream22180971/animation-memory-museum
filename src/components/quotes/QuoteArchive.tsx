"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Gamepad2 } from "lucide-react";
import { animations, quoteCount } from "@/lib/animations";
import PosterImage from "@/components/ui/PosterImage";
import { useUrlParam } from "@/lib/use-url-param";

const allQuotes = animations.flatMap((animation) =>
  animation.classicQuotes.map((quote) => ({
    ...quote,
    slug: animation.slug,
    animationName: animation.name,
    year: animation.year,
    poster: animation.poster,
    color: animation.color,
  })),
);

export default function QuoteArchive() {
  const urlAnimation = useUrlParam("animation");
  const [picked, setPicked] = useState<string | null>(null);
  const slug = picked ?? (animations.some((item) => item.slug === urlAnimation) ? urlAnimation : "all");

  const visibleQuotes = useMemo(
    () => (slug === "all" ? allQuotes : allQuotes.filter((quote) => quote.slug === slug)),
    [slug],
  );

  const filterClass = (active: boolean) =>
    `min-h-11 rounded-full border px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
      active
        ? "border-primary bg-primary text-card"
        : "border-card-border bg-card text-muted hover:border-primary/70 hover:bg-card-hover hover:text-foreground"
    }`;

  return (
    <section>
      <header className="page-heading">
        <p className="archive-kicker">Quote Archive · 01—{String(animations.length).padStart(2, "0")}</p>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="page-title">名台词档案馆</h1>
            <p className="page-deck">口头禅、登场句和燃点台词，全部按作品归档。点开一部动画，只听它的声音。</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-xs tracking-[0.12em] text-muted">
              {animations.length} 部作品 <span className="px-2 text-primary">/</span> {quoteCount} 条台词
            </p>
            <Link href="/guess" className="retro-button retro-button-secondary text-sm">
              <Gamepad2 size={16} aria-hidden="true" />
              台词猜出处
            </Link>
          </div>
        </div>
      </header>

      <nav aria-label="按动画筛选台词" className="mb-4 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setPicked("all")} aria-pressed={slug === "all"} className={filterClass(slug === "all")}>
          全部 <span className="ml-1 font-mono text-[10px]">{quoteCount}</span>
        </button>
        {animations.map((item) => {
          const active = item.slug === slug;
          return (
            <button key={item.slug} type="button" onClick={() => setPicked(item.slug)} aria-pressed={active} className={filterClass(active)}>
              {item.name}<span className="ml-1 font-mono text-[10px]">{item.classicQuotes.length}</span>
            </button>
          );
        })}
      </nav>

      <p className="mb-6 font-mono text-xs tracking-[0.08em] text-muted" role="status">
        当前显示 {visibleQuotes.length} / {quoteCount} 条
      </p>

      <div key={slug} className="quote-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleQuotes.map((quote) => (
          <article
            key={`${quote.slug}-${quote.line}`}
            className="museum-card relative flex flex-col overflow-hidden p-5 transition-colors hover:border-primary/45"
            style={{ ["--quote-accent" as string]: quote.color }}
          >
            <span className="absolute inset-y-0 left-0 w-[3px] bg-[var(--quote-accent)]" aria-hidden="true" />
            <div className="mb-7 flex items-start justify-between gap-3 border-b border-card-border pb-3">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] tracking-[0.12em] text-muted">{quote.year}</p>
                <h2 className="mt-1 truncate text-base font-semibold">{quote.animationName}</h2>
              </div>
              <div className="relative h-12 w-9 shrink-0 overflow-hidden border border-card-border">
                <PosterImage src={quote.poster} alt="" sizes="36px" />
              </div>
            </div>
            <blockquote className="retro-title flex-1 break-words text-xl leading-snug [overflow-wrap:anywhere]">
              “{quote.line}”
            </blockquote>
            <footer className="mt-5 border-t border-card-border pt-3">
              <p className="text-xs leading-5 text-muted">
                <span className="font-semibold text-primary">{quote.speaker}</span>
                <span className="px-2">/</span>{quote.context}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                <Link href={`/archive/${quote.slug}`} className="text-xs text-primary underline-offset-4 transition hover:underline">
                  查看《{quote.animationName}》档案 →
                </Link>
                <Link href={`/characters?animation=${quote.slug}`} className="text-xs text-muted underline-offset-4 transition hover:text-foreground hover:underline">
                  看角色关系 →
                </Link>
              </div>
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}
