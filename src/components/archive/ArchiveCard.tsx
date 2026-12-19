import Link from "next/link";
import { ArrowRight, BookOpen, PenLine } from "lucide-react";
import PosterImage from "@/components/ui/PosterImage";
import type { AnimationRecord } from "@/lib/animations";

type CardRecord = Pick<AnimationRecord, "name" | "year" | "poster" | "genre" | "slug" | "description" | "baikeUrl">;

export default function ArchiveCard({ item, heading: Heading = "h3" }: { item: CardRecord; heading?: "h2" | "h3" }) {
  return (
    <article className="group relative @container min-w-0 rounded-xl border border-card-border bg-card transition-colors hover:border-primary/60 hover:bg-card-hover focus-within:border-primary-light">
      <div className="flex h-full items-center gap-3 p-2.5 @min-[380px]:gap-4 @min-[380px]:p-3 @min-[450px]:gap-5">
        <div className="relative aspect-[7/10] w-[30%] max-w-36 shrink-0 overflow-hidden rounded-md bg-background transition-transform duration-300 motion-safe:group-hover:-translate-y-1">
          <PosterImage src={item.poster} alt={`${item.name} 海报`} sizes="(min-width: 1280px) 144px, (min-width: 820px) 15vw, (min-width: 540px) 144px, 30vw" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col self-stretch pt-1 @min-[380px]:pr-1 @min-[450px]:pt-2">
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted @min-[380px]:gap-x-3">
            <span className="font-mono text-sm font-semibold text-primary-light">{item.year}</span>
            <span className="border-l border-primary/40 pl-2 @min-[380px]:pl-3">{item.genre.join(" · ")}</span>
          </p>
          <Heading className="retro-title mt-2 text-xl @min-[380px]:text-2xl @min-[450px]:text-[1.65rem]">{item.name}</Heading>
          <p className="mt-2 mb-1 line-clamp-2 text-[13px] leading-relaxed text-muted @min-[400px]:line-clamp-3 @min-[400px]:text-sm">{item.description}</p>
          <div className="mt-auto flex items-center text-muted">
            <Link href={`/archive/${item.slug}`} aria-label={`查看${item.name}详情`} className="mr-auto inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-light after:absolute after:inset-0 after:rounded-xl group-hover:text-link-hover focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary-light">
              查看详情 <ArrowRight size={16} aria-hidden="true" className="transition-transform motion-safe:group-hover:translate-x-1" />
            </Link>
            <a href={item.baikeUrl} target="_blank" rel="noopener noreferrer" aria-label={`${item.name}百度百科`} data-tooltip="百度百科" className="tooltip-end grid size-11 place-items-center rounded-md hover:bg-primary/10 hover:text-primary-light">
              <BookOpen size={17} aria-hidden="true" />
            </a>
            <Link href="/#contribute" aria-label="写进我的回忆册" data-tooltip="写进我的回忆册" className="tooltip-end grid size-11 place-items-center rounded-md hover:bg-primary/10 hover:text-primary-light">
              <PenLine size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
