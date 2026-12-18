import Link from "next/link";
import { ArrowRight, ArrowUpRight, Disc3 } from "lucide-react";
import { animations as animationRecords, bilibiliSongUrl } from "@/lib/animations";

const typeColors: Record<string, string> = {
  "主题曲": "border-[#edbf76]/35 bg-[#edbf76]/10 text-[#edbf76]",
  "片头曲": "border-[#9db78d]/35 bg-[#9db78d]/10 text-[#c4d5b7]",
  "片尾曲": "border-[#c17b69]/35 bg-[#c17b69]/10 text-[#e4b0a1]",
};

/** 卡带 A/B 面编号，最多展示 4 首 */
const SIDE_LETTERS = ["A1", "A2", "B1", "B2"];

type SongCardsProps = {
  /** 预览模式：首页只放 6 盘磁带，正片在 /songs */
  preview?: boolean;
};

export default function SongCards({ preview = false }: SongCardsProps) {
  const cassettes = preview ? animationRecords.slice(0, 6) : animationRecords;
  const songCount = cassettes.reduce((total, animation) => total + (animation.songs?.length ?? 0), 0);
  return (
    <section
      id="songs"
      className={`scroll-mt-24 ${preview ? "exhibit-section" : ""}`}
    >
      <header className={`page-heading flex flex-wrap items-end justify-between gap-5 ${preview ? "" : "mb-10"}`}>
        <div>
          <p className="archive-kicker">Side A / B · The soundtrack archive</p>
          {preview ? (
            <h2 className="section-title mt-2 flex items-center gap-3">
              动画歌曲 <Disc3 size={22} aria-hidden="true" />
            </h2>
          ) : (
            <h1 className="page-title mt-2 flex items-center gap-3">
              动画歌曲 <Disc3 size={26} aria-hidden="true" />
            </h1>
          )}
          <p className="page-deck">
            把放学后的旋律收进一盘盘磁带。选一首，去 B 站把记忆倒带重听。
          </p>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden font-mono text-xs tracking-[.16em] text-[#c5bfb3] sm:block">
            {cassettes.length} TAPES <span className="mx-1 text-[#edbf76]">/</span> {songCount} TRACKS
          </p>
          {preview ? (
            <Link href="/songs" className="retro-button retro-button-ghost">
              全部歌曲 <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </header>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cassettes.map((animation) => (
          <article
            key={animation.slug}
            className="group/cassette cassette-shell relative p-4 transition-transform duration-300 motion-safe:hover:-translate-y-1"
          >
            {/* 四角螺丝 */}
            <span className="cassette-screw left-2 top-2" aria-hidden />
            <span className="cassette-screw right-2 top-2" aria-hidden />
            <span className="cassette-screw bottom-6 left-2" aria-hidden />
            <span className="cassette-screw bottom-6 right-2" aria-hidden />

            <div className="relative z-10">
              {/* 贴纸区：标题 + 双卷轴窗口 */}
              <div className="cassette-face">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="retro-title min-w-0 truncate text-xl leading-tight text-[#fff4df] sm:text-2xl">{animation.name}</h3>
                  <span className="cassette-side shrink-0">{animation.year}</span>
                </div>
                <div className="cassette-window mt-3" aria-hidden="true">
                  <span className="cassette-reel" />
                  <span className="cassette-reel" />
                </div>
              </div>

              {/* 曲目列表：A/B 面 */}
              <ol className="mt-3 space-y-1 px-1" aria-label={`${animation.name}歌曲`}>
                {animation.songs?.slice(0, 4).map((song, index) => (
                  <li key={`${song.name}-${song.type}`}>
                    <a
                      href={bilibiliSongUrl(song)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`在 B 站搜索《${song.name}》`}
                      className="cassette-track min-h-12 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edbf76]"
                    >
                      <span className="cassette-side">{SIDE_LETTERS[index] ?? `·${index + 1}`}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-[#fff7e8]">{song.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-[#d9c39a]/60">{song.singer}</span>
                      </span>
                      <span
                        className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] font-bold ${
                          typeColors[song.type] ?? "bg-[#c99a45]/10 text-[#d9c39a]/70 border-[#c99a45]/20"
                        }`}
                      >
                        {song.type}
                      </span>
                      <ArrowUpRight size={13} aria-hidden="true" className="shrink-0 text-[#c5bfb3]/0 transition-colors group-hover/cassette:text-[#edbf76] group-focus-visible/cassette:text-[#edbf76]" />
                    </a>
                  </li>
                ))}
              </ol>

              <div className="cassette-grip" aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
