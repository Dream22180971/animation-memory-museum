"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import PosterImage from "@/components/ui/PosterImage";
import Link from "next/link";
import { deriveTimeline } from "@/lib/animations";

const timeline = deriveTimeline();
const earlyYears = timeline.slice(0, 2);

export default function YearTimeline({ preview = false }: { preview?: boolean }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const eraRefs = useRef<(HTMLElement | null)[]>([]);
  const eras = preview ? earlyYears : timeline;
  const Title = preview ? "h2" : "h1";

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActiveIdx(Number((entry.target as HTMLElement).dataset.eraIdx));
      }
    }, { rootMargin: "-40% 0px -40% 0px" });
    eraRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="timeline" className={preview ? "exhibit-section" : ""}>
      <header className="page-heading flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="archive-kicker">Chronology</p>
          <Title className={`${preview ? "section-title" : "page-title"} mt-2`}>动画年代时间线</Title>
        </div>
        {preview && (
          <Link href="/timeline" className="retro-button retro-button-ghost">查看完整时间线 <ArrowRight size={15} /></Link>
        )}
      </header>
      <div className="relative isolate">
        <div className="pointer-events-none sticky top-[34vh] -z-10 h-0 overflow-x-clip text-center select-none" aria-hidden="true">
          <span key={activeIdx} className="timeline-year-backdrop inline-block">{eras[activeIdx].period}</span>
        </div>
        <div className="space-y-12">
          {eras.map((period, idx) => (
            <section key={period.period} ref={(el) => { eraRefs.current[idx] = el; }} data-era-idx={idx} className="timeline-era grid gap-5 border-t border-primary/20 pt-6 lg:grid-cols-[220px_1fr]">
              <header className="flex flex-wrap items-center gap-3 self-start lg:sticky lg:top-28">
                <h3 className="retro-title text-3xl lg:w-full lg:text-4xl">{period.period}</h3>
                <span className="cassette-label">{period.label}</span>
                <span className="text-xs text-muted">{period.items.length} 部</span>
              </header>
              <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-5 xl:grid-cols-6">
                {period.items.map((item) => (
                  <Link key={item.slug} href={`/archive/${item.slug}`} className="group min-w-0 rounded-lg hover:text-primary-light">
                    <div className="relative aspect-[7/10] overflow-hidden rounded-md bg-card transition-transform duration-300 motion-safe:group-hover:-translate-y-1">
                      <PosterImage src={item.poster} alt="" sizes="(max-width:639px) 31vw, (max-width:1023px) 24vw, (max-width:1279px) 19vw, 180px" />
                    </div>
                    <p className="mt-2 text-sm font-semibold">{item.name}</p>
                    <p className="mt-1 font-mono text-xs text-muted">{item.year}</p>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
