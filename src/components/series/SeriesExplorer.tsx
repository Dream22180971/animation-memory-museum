"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clapperboard, Film, Music2, Tv } from "lucide-react";
import { countSeriesWorks, type SeriesGroup, type SeriesRecord } from "@/lib/series";

const groupIcons: Record<string, typeof Tv> = {
  tv: Tv,
  newyear: Clapperboard,
  movie: Film,
  live: Clapperboard,
  spinoff: Clapperboard,
};

const groupHints: Record<string, string> = {
  tv: "按季推进",
  newyear: "春节特辑",
  movie: "银幕冒险",
  live: "真人特摄",
  spinoff: "支线故事",
};

type SeriesExplorerProps = {
  series: SeriesRecord[];
};

export default function SeriesExplorer({ series }: SeriesExplorerProps) {
  const [activeSeriesId, setActiveSeriesId] = useState(series[0]?.id ?? "");

  useEffect(() => {
    const syncFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (series.some((item) => item.id === id)) setActiveSeriesId(id);
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [series]);

  const activeSeries = series.find((item) => item.id === activeSeriesId) ?? series[0];
  if (!activeSeries) return null;

  return (
    <div className="space-y-6">
      {series.length > 1 ? (
        <div className="flex flex-wrap gap-2" aria-label="切换系列">
          {series.map((item) => {
            const active = item.id === activeSeries.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveSeriesId(item.id)}
                className={`retro-button text-sm ${active ? "retro-button-primary" : "retro-button-secondary"}`}
              >
                {item.name}
                <span className="font-mono text-[11px] opacity-60">{countSeriesWorks(item)}</span>
              </button>
            );
          })}
        </div>
      ) : null}
      <SeriesView key={activeSeries.id} series={activeSeries} />
    </div>
  );
}

function SeriesView({ series }: { series: SeriesRecord }) {
  const [activeGroupId, setActiveGroupId] = useState(series.groups[0]?.id ?? "");
  const [selectedWorkId, setSelectedWorkId] = useState(series.groups[0]?.works[0]?.id ?? "");

  const activeGroup = series.groups.find((group) => group.id === activeGroupId) ?? series.groups[0];
  const selectedWork = activeGroup?.works.find((work) => work.id === selectedWorkId) ?? activeGroup?.works[0];
  if (!activeGroup || !selectedWork) return null;

  const totalWorks = countSeriesWorks(series);
  const orderedWorks = [...activeGroup.works].sort((a, b) => a.year - b.year);

  const chooseGroup = (group: SeriesGroup) => {
    setActiveGroupId(group.id);
    setSelectedWorkId(group.works[0]?.id ?? "");
  };

  return (
    <div>
      <section id={series.id} className="museum-card series-root relative overflow-hidden p-5 sm:p-7">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(237,191,118,.11),transparent_32%),radial-gradient(circle_at_90%_20%,rgba(195,123,105,.1),transparent_28%)]" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="archive-kicker">Series File · {series.englishName}</p>
            <h2 className="page-title mt-2">{series.name}</h2>
          </div>
          <Link href={`/archive/${series.archiveSlug}`} className="retro-button retro-button-secondary text-sm">
            查看主档案
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <p className="page-deck relative max-w-3xl">{series.summary}</p>
        <div className="relative mt-5 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{series.coverage}</span>
          <span className="font-mono text-xs text-muted">共 {totalWorks} 部作品</span>
        </div>
      </section>

      <div className="hidden h-5 w-px bg-primary/30 md:mx-auto md:block" aria-hidden="true" />
      <div
        className={`series-branches mt-4 grid gap-3 md:mt-0 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] ${series.groups.length > 1 ? "series-branches-multi" : ""}`}
        aria-label="系列分支"
      >
        {series.groups.map((group) => {
          const Icon = groupIcons[group.id] ?? Tv;
          const active = group.id === activeGroup.id;
          return (
            <button
              key={group.id}
              type="button"
              aria-pressed={active}
              onClick={() => chooseGroup(group)}
              className={`series-branch-button relative rounded-xl border p-4 text-left transition-colors ${active ? "border-primary bg-primary/10" : "border-card-border bg-card hover:border-primary/50 hover:bg-card-hover"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Icon size={17} aria-hidden="true" className="text-primary" />
                  {group.label}
                </span>
                <span className="font-mono text-xs text-muted">{group.works.length} 部</span>
              </span>
              <span className="mt-1.5 block text-[11px] font-bold text-primary/70">{groupHints[group.id] ?? "关联作品"}</span>
              <span className="mt-2 block text-xs leading-5 text-muted">{group.description}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] lg:items-start">
        <section className="min-w-0" aria-label={`${activeGroup.label}作品列表`}>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="archive-kicker">Selected Branch</p>
              <h3 className="section-title mt-1 text-2xl">{activeGroup.label}</h3>
            </div>
            <span className="font-mono text-xs text-muted">{activeGroup.works.length} 部</span>
          </div>
          <div className="series-work-rail">
            {orderedWorks.map((work) => {
              const active = work.id === selectedWork.id;
              return (
                <button
                  key={work.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedWorkId(work.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${active ? "border-primary bg-primary/10" : "border-card-border bg-card hover:border-primary/50 hover:bg-card-hover"}`}
                >
                  <span className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted">
                    <span>{work.year}</span>
                    <span>{work.subtitle}</span>
                  </span>
                  <span className="mt-1.5 block text-sm font-bold text-foreground">{work.title}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                    <Music2 size={13} aria-hidden="true" className="text-primary/80" />
                    {work.themeSong.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="museum-card relative p-5 sm:p-7 lg:sticky lg:top-24" aria-live="polite">
          <p className="archive-kicker">{selectedWork.year} · {selectedWork.subtitle}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h3 className="retro-title text-3xl sm:text-4xl">{selectedWork.title}</h3>
            <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{activeGroup.label}</span>
          </div>
          <div className="mt-5 rounded-xl border border-primary/25 bg-background/60 p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-primary">
              <Music2 size={15} aria-hidden="true" />
              {selectedWork.themeSong.kind}
            </p>
            <p className="mt-2 text-lg font-bold text-foreground">《{selectedWork.themeSong.name}》</p>
            {selectedWork.themeSong.artist ? <p className="mt-1 text-sm text-muted">演唱：{selectedWork.themeSong.artist}</p> : null}
          </div>
          <div className="mt-5">
            <p className="archive-kicker mb-2">剧情简介</p>
            <p className="memory-text text-base">{selectedWork.synopsis}</p>
          </div>
        </section>
      </div>

      <footer className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-card-border pt-4 text-xs text-muted">
        <span className="font-bold text-primary">资料来源</span>
        {series.sources.map((source) => (
          <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:text-primary-light hover:underline">
            {source.label}
            <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        ))}
      </footer>
    </div>
  );
}
