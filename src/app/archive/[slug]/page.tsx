import type { Metadata } from "next";
import PosterImage from "@/components/ui/PosterImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, ExternalLink, MessageSquareQuote, PenLine, Tv } from "lucide-react";
import ArchiveCard from "@/components/archive/ArchiveCard";
import { ArchiveStatsProvider } from "@/components/archive/ArchiveStatsProvider";
import ArchiveViews from "@/components/archive/ArchiveViews";
import ShareDetailButton from "@/components/archive/ShareDetailButton";
import WatchedButton from "@/components/archive/WatchedButton";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import Navbar from "@/components/layout/Navbar";
import { animations, bilibiliDanmakuUrl, bilibiliNameSceneUrl, getAnimationBySlug } from "@/lib/animations";
import { FEEDBACK_URL, SITE_URL } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";
import { getSeriesByArchiveSlug } from "@/lib/series";
import { animationJsonLd } from "@/lib/structured-data";

type ArchiveDetailProps = {
  params: Promise<{ slug: string }>;
};

/** 正版观看入口的品牌字标（图标位 + 悬浮提示显示完整平台名） */
const PLATFORM_MARKS: Record<string, string> = {
  腾讯视频: "腾",
  哔哩哔哩: "B",
  爱奇艺: "爱",
  优酷: "优",
  央视频: "央",
  西瓜视频: "西",
};

export function generateStaticParams() {
  return animations.map((animation) => ({ slug: animation.slug }));
}

export async function generateMetadata({ params }: ArchiveDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const animation = getAnimationBySlug(slug);

  if (!animation) return {};

  return pageMetadata({
    title: animation.name,
    description: animation.description,
    path: `archive/${animation.slug}`,
    images: [animation.poster],
  });
};

export default async function ArchiveDetailPage({ params }: ArchiveDetailProps) {
  const { slug } = await params;
  const animation = getAnimationBySlug(slug);

  if (!animation) notFound();

  const relatedAnimations = animations
    .filter((item) => item.slug !== animation.slug && item.genre.some((genre) => animation.genre.includes(genre)))
    .slice(0, 3);
  const series = getSeriesByArchiveSlug(animation.slug);
  const detailUrl = `${SITE_URL}archive/${animation.slug}`;

  return (
    <div className="museum-page">
      <JsonLd data={animationJsonLd(animation)} />
      <Navbar />
      <main className="page-main site-shell">
        <Link href="/archive" className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-primary-light">
          <ArrowLeft size={16} />返回完整档案
        </Link>
        <ArchiveStatsProvider key={animation.slug} slug={animation.slug}>
          <section className="grid grid-cols-[30%_1fr] items-center gap-x-5 gap-y-6 pb-12 sm:grid-cols-[minmax(170px,30%)_1fr] sm:gap-x-8 lg:grid-cols-[minmax(280px,34%)_1fr] lg:gap-x-16 lg:pb-16">
            <div className="detail-art relative aspect-[7/10] w-full max-w-[390px] justify-self-center overflow-hidden rounded-lg bg-card shadow-xl sm:row-span-2 sm:self-start lg:self-center">
              <PosterImage src={animation.poster} alt={`${animation.name} 海报`} preload sizes="(min-width:1200px) 390px, 32vw" />
            </div>
            <header className="page-heading mb-0 min-w-0 sm:self-end">
              <p className="archive-kicker">File {String(animation.id).padStart(3, "0")} / {animation.year}</p>
              <h1 className="retro-title mt-3 text-[clamp(1.75rem,5vw,4.5rem)]">{animation.name}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {animation.genre.map((genre) => <span key={genre} className="cassette-label">{genre}</span>)}
                <ArchiveViews />
              </div>
            </header>
            <div className="col-span-2 min-w-0 self-start sm:col-span-1">
              <p className="memory-text max-w-2xl text-base lg:text-lg">{animation.description}</p>
              <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-3 border-y border-card-border py-5 text-sm leading-6 md:grid-cols-[1.3fr_1fr_auto] [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:text-muted">
                <div><dt>制作方</dt><dd>{animation.studio}</dd></div>
                <div><dt>首播平台</dt><dd>{animation.broadcastPlatform ?? "待考证"}</dd></div>
                <div><dt>入馆日期</dt><dd className="font-mono">{animation.addedAt}</dd></div>
              </dl>
              <p className="mt-4 text-sm leading-6 text-muted">角色：{animation.characters.map((character) => character.name).join("、")}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <WatchedButton slug={animation.slug} name={animation.name} />
                  <a href={animation.baikeUrl} target="_blank" rel="noopener noreferrer"
                    aria-label="百度百科介绍" data-tooltip="百度百科介绍" className="retro-icon-button">
                    <BookOpen size={17} />
                  </a>
                  <Link href="/#contribute" aria-label="写进我的回忆册" data-tooltip="写进我的回忆册" className="retro-icon-button">
                    <PenLine size={17} />
                  </Link>
                  <ShareDetailButton name={animation.name} url={detailUrl} />
                </div>
                <div role="group" aria-label="正版观看" className="flex flex-wrap items-center gap-2 sm:border-l sm:border-card-border sm:pl-3">
                  {animation.watchLinks.map((link, index) => (
                    <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
                      aria-label={`${link.label} 正版观看`} data-tooltip={`${link.label} 正版观看`}
                      className={`retro-icon-button rounded-lg text-primary-light ${index === 0 ? "tooltip-start" : "tooltip-end"}`}>
                      <span className="platform-mark" aria-hidden="true">{PLATFORM_MARKS[link.label] ?? link.label[0]}</span>
                    </a>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted [&>a]:inline-flex [&>a]:min-h-10 [&>a]:items-center [&>a]:gap-2 [&>a:hover]:text-primary-light">
                <a href={bilibiliNameSceneUrl(animation.name)} target="_blank" rel="noopener noreferrer"><Tv size={16} />B站看名场面剪辑<ExternalLink size={13} /></a>
                <a href={bilibiliDanmakuUrl(animation.name)} target="_blank" rel="noopener noreferrer"><MessageSquareQuote size={16} />弹幕打卡 · 在B站一起刷回忆<ExternalLink size={13} /></a>
              </div>
            </div>
          </section>
        </ArchiveStatsProvider>

        {series ? (
          <section className="exhibit-section" aria-labelledby="series-heading">
            <header className="page-heading flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="archive-kicker">Series File</p>
                <h2 id="series-heading" className="section-title mt-2">系列关系 · {series.name}</h2>
              </div>
              <Link href={`/series#${series.id}`} className="retro-button retro-button-secondary text-sm">
                查看系列关系图
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </header>
            <div className="museum-card grid gap-5 p-5 sm:p-6 md:grid-cols-[1.15fr_1fr] md:items-center">
              <div>
                <p className="memory-text text-base">{series.summary}</p>
                <p className="mt-3 text-xs text-muted">{series.coverage}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {series.groups.map((group) => (
                  <Link key={group.id} href={`/series#${series.id}`} className="rounded-xl border border-card-border bg-background/50 p-3 transition-colors hover:border-primary/50 hover:bg-card-hover">
                    <span className="block text-xs font-bold text-primary">{group.label}</span>
                    <span className="mt-1 block font-mono text-lg font-bold text-foreground">{group.works.length}</span>
                    <span className="text-[11px] text-muted">部作品</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="exhibit-section">
          <header className="page-heading flex flex-wrap items-center justify-between gap-4">
            <h2 className="section-title">经典台词</h2>
            <a href={FEEDBACK_URL} target="_blank" rel="noreferrer noopener" className="retro-button retro-button-ghost">补充台词 <ExternalLink size={14} /></a>
          </header>
          <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
            {animation.classicQuotes.map((quote) => (
              <figure key={quote.line} className="border-l-2 border-primary/60 pl-5">
                <blockquote className="font-serif-sc text-xl leading-relaxed font-bold">“{quote.line}”</blockquote>
                <figcaption className="mt-3 flex items-center gap-3 text-sm leading-6 text-muted">
                  <span><b className="text-primary-light">{quote.speaker}</b> · {quote.context}</span>
                  <a href={bilibiliDanmakuUrl(`${animation.name} ${quote.line.slice(0, 10)}`)} target="_blank" rel="noopener noreferrer"
                    className="retro-icon-button tooltip-end ml-auto" aria-label="去B站搜索这句台词的弹幕" data-tooltip="去B站刷这句弹幕">
                    <MessageSquareQuote size={17} />
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        {relatedAnimations.length > 0 && (
          <section className="exhibit-section">
            <h2 className="section-title mb-7">相似记忆</h2>
            <div className="catalog-grid">
              {relatedAnimations.map((item) => <ArchiveCard key={item.slug} item={item} />)}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
