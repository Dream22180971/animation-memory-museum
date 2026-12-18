"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import Link from "next/link";
import { animations } from "@/lib/animations";
import PosterImage from "@/components/ui/PosterImage";

const genres = new Map<string, number>();
for (const item of animations) {
  for (const genre of item.genre) genres.set(genre, (genres.get(genre) ?? 0) + 1);
}
const genresByCount = [...genres].sort((a, b) => b[1] - a[1]);

export default function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");

  useEffect(() => {
    if (!open) return;
    const dialog = ref.current!;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  const q = query.trim().toLowerCase();
  const results = animations.filter((item) =>
    (!genre || item.genre.includes(genre)) &&
    (!q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) ||
      item.genre.some((g) => g.toLowerCase().includes(q)) ||
      item.songs.some((song) => song.name.toLowerCase().includes(q) || song.singer.toLowerCase().includes(q))),
  );

  return (
    <dialog
      ref={ref}
      aria-label="搜索动画馆藏"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="menu-panel m-auto w-[min(92vw,720px)] max-w-none rounded-2xl border border-white/15 bg-card text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex shrink-0 items-center gap-3 border-b border-card-border px-4 py-3 sm:px-6">
          <Search size={20} className="text-primary" />
          <input aria-label="搜索关键词" className="min-w-0 flex-1 py-2 text-base outline-none placeholder:text-muted/80" placeholder="搜索动画、歌曲、歌手、题材..." value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="retro-icon-button" onClick={onClose} aria-label="关闭搜索"><X size={18} /></button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6">
          <details className="border-b border-card-border py-2">
            <summary className="py-2.5 text-sm text-primary-light">按题材筛选{genre && ` · ${genre}`}</summary>
            <div className="flex flex-wrap gap-2 py-2">
              {genresByCount.map(([label, count]) => (
                <button key={label} aria-pressed={genre === label} onClick={() => setGenre(genre === label ? "" : label)} className="min-h-10 rounded-md bg-white/5 px-3 text-sm text-muted hover:text-foreground aria-pressed:bg-primary aria-pressed:text-background">
                  {label} <span className="font-mono text-xs">{count}</span>
                </button>
              ))}
            </div>
          </details>
          <p className="py-4 text-sm text-muted" role="status">{results.length ? `找到 ${results.length} 部动画` : "没有找到相关动画，试试其他关键词或清除题材筛选。"}</p>
          <div key={`${q}/${genre}`} className="divide-y divide-card-border pb-4">
            {results.map((item) => (
              <Link key={item.slug} href={`/archive/${item.slug}`} onClick={onClose} className="group flex items-center gap-4 py-3 hover:text-primary-light focus-visible:-outline-offset-1">
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded"><PosterImage src={item.poster} alt="" sizes="48px" /></div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold">{item.name}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">{item.year} · {item.genre.join(" / ")}{item.songs.length > 0 && ` · ${item.songs.length} 首歌`}</p>
                  <p className="mt-1 hidden truncate text-sm text-muted sm:block">{item.description}</p>
                </div>
                <ArrowUpRight size={17} className="text-primary" />
              </Link>
            ))}
          </div>
        </div>
        <div className="hidden border-t border-card-border px-6 py-3 text-xs text-muted sm:block">按 Esc 关闭 · 按 / 快捷搜索</div>
      </div>
    </dialog>
  );
}
