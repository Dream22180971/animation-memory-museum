"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Library, PenLine, RotateCcw, Search } from "lucide-react";
import { animations } from "@/lib/animations";
import ArchiveCard from "./ArchiveCard";

const genres = ["全部类型", ...Array.from(new Set(animations.flatMap((item) => item.genre))).sort()];
const years = ["全部年份", ...Array.from(new Set(animations.map((item) => item.year))).sort((a, b) => b - a).map(String)];
const sorts = ["最新收录", "年份从晚到早", "年份从早到晚", "名称排序"];

export default function ArchiveExplorer() {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("全部类型");
  const [year, setYear] = useState("全部年份");
  const [sort, setSort] = useState("最新收录");

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return animations
      .filter((item) => {
        const matchesQuery =
          !normalizedQuery ||
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery) ||
          item.genre.some((itemGenre) => itemGenre.toLowerCase().includes(normalizedQuery));
        const matchesGenre = genre === "全部类型" || item.genre.includes(genre);
        const matchesYear = year === "全部年份" || String(item.year) === year;

        return matchesQuery && matchesGenre && matchesYear;
      })
      .sort((a, b) => {
        if (sort === "年份从早到晚") return a.year - b.year;
        if (sort === "年份从晚到早") return b.year - a.year;
        if (sort === "名称排序") return a.name.localeCompare(b.name, "zh-CN");
        return b.addedAt.localeCompare(a.addedAt) || b.id - a.id;
      });
  }, [genre, query, sort, year]);

  const resetFilters = () => {
    setQuery("");
    setGenre("全部类型");
    setYear("全部年份");
    setSort("最新收录");
  };

  return (
    <section aria-label="馆藏筛选">
      <div className="grid gap-3 lg:grid-cols-[1fr_1.25fr]">
        <label className="relative flex items-center">
          <Search size={18} aria-hidden="true" className="absolute left-4 text-muted" />
          <input
            type="search"
            aria-label="搜索馆藏"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索动画名、类型或回忆关键词"
            className="retro-field w-full bg-card py-3 pr-3 pl-11 text-sm"
          />
        </label>
        <div className="grid grid-cols-2 gap-2 max-[400px]:[&>label:last-child]:col-span-2 min-[400px]:grid-cols-3 sm:gap-3">
          <FilterSelect label="类型" value={genre} onChange={setGenre} options={genres} />
          <FilterSelect label="年份" value={year} onChange={setYear} options={years} />
          <FilterSelect label="排序" value={sort} onChange={setSort} options={sorts} />
        </div>
      </div>
      <div className="my-3 flex items-center gap-4">
        <p role="status" className="flex items-center gap-2 text-sm text-[#eadabe]">
          <Library aria-hidden="true" size={18} className="text-primary-light" />
          {filteredItems.length === animations.length ? "全部馆藏" : "筛选结果"}
          <span className="font-mono text-base font-bold text-primary-light">{filteredItems.length}</span>
          部
        </p>
        <div className="h-px flex-1 bg-primary/20" />
        <button
          type="button"
          onClick={resetFilters}
          className="flex min-h-11 items-center gap-2 rounded-sm text-sm text-[#d3bea0] hover:text-primary-light focus-visible:outline-2 focus-visible:outline-primary-light"
        >
          <RotateCcw size={15} aria-hidden="true" />
          重置筛选
        </button>
      </div>

      {filteredItems.length > 0 ? (
        <div className="catalog-grid">
          {filteredItems.map((item) => <ArchiveCard key={item.id} item={item} heading="h2" />)}
        </div>
      ) : (
        <div className="museum-card mt-6 p-8 text-center">
          <h2 className="section-title">这部动画还没被找到</h2>
          <p className="memory-text mx-auto mt-3 max-w-xl text-sm text-[#d9c39a]/82">
            馆藏里还没有它。换个关键词试试，或者把它先写进你自己的回忆册。
          </p>
          <Link
            href="/#contribute"
            className="retro-button retro-button-primary mt-5 text-sm"
          >
            <PenLine size={16} />
            写进我的回忆册
          </Link>
        </div>
      )}
    </section>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="min-w-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="retro-field w-full bg-card px-1 py-3 text-xs sm:px-3 sm:text-sm"
      >
        {options.map((option) => (
          <option key={option} value={option} className="bg-[#100d08] text-[#fff6e8]">
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
