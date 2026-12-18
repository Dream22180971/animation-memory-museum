"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, Music2 } from "lucide-react";
import Link from "next/link";
import { latestAnimations } from "@/lib/animations";
import PosterImage from "@/components/ui/PosterImage";

export default function FilmStrip() {
  const strip = useRef<HTMLDivElement>(null);
  const turn = (direction: number) => {
    const track = strip.current!;
    track.scrollBy({ left: direction * track.clientWidth * .8 });
  };

  return (
    <section id="latest" className="exhibit-section pt-7">
      <header className="page-heading flex items-end justify-between gap-3">
        <div>
          <p className="archive-kicker">Latest additions</p>
          <h2 className="section-title mt-2">新近馆藏</h2>
        </div>
        <div className="flex gap-2 lg:hidden">
          <button className="retro-icon-button" aria-label="向前翻阅馆藏" onClick={() => turn(-1)}><ChevronLeft size={18} /></button>
          <button className="retro-icon-button" aria-label="向后翻阅馆藏" onClick={() => turn(1)}><ChevronRight size={18} /></button>
        </div>
        <Link href="/archive" className="retro-button retro-button-ghost hidden lg:inline-flex">全部馆藏 <ChevronRight size={16} /></Link>
      </header>
      <div ref={strip} className="grid auto-cols-[44%] grid-flow-col snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-1 py-2 motion-safe:scroll-smooth min-[520px]:auto-cols-[30%] sm:auto-cols-[23%] lg:grid-cols-6 lg:gap-6">
        {latestAnimations.map((item) => {
          const song = item.songs[0];
          return (
            <Link key={item.slug} href={`/archive/${item.slug}`} className="group min-w-0 snap-start rounded-lg hover:text-primary-light">
              <div className="relative aspect-[7/10] overflow-hidden rounded-lg bg-card transition-transform duration-300 motion-safe:group-hover:-translate-y-1">
                <PosterImage src={item.poster} alt="" sizes="(max-width:519px) 44vw, (max-width:639px) 30vw, (max-width:1023px) 23vw, 210px" />
              </div>
              <h3 className="retro-title mt-4 text-lg group-hover:text-primary-light">{item.name}</h3>
              <p className="mt-1 text-xs leading-5 text-muted">{item.year} · {item.genre.join(" / ")}</p>
              {song && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-primary-light" title={`${song.type}：${song.name} — ${song.singer}`}>
                  <Music2 size={13} className="shrink-0" /><span className="truncate">{song.name} — {song.singer}</span>
                </p>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
