"use client";

import { useEffect, useRef, useState } from "react";
import { Heart } from "lucide-react";
import { formatCount } from "@/lib/format-count";
import { useArchiveStats } from "./ArchiveStatsProvider";

const STORAGE_KEY = "animation-memory-watched";
const BURST_DURATION = 700;
const STAMP_DURATION = 1700;

const readWatchedItems = () => {
  try {
    const parsedItems: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsedItems)
      ? parsedItems.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

export default function WatchedButton({ slug, name }: { slug: string; name: string }) {
  const { watchedCount, markWatched } = useArchiveStats();
  const [watched, setWatched] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [stampVisible, setStampVisible] = useState(false);
  const [burstVisible, setBurstVisible] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const stampTimerRef = useRef<number | undefined>(undefined);
  const burstTimerRef = useRef<number | undefined>(undefined);
  const likedRef = useRef(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = readWatchedItems().includes(slug);
      likedRef.current = stored;
      setWatched(stored);
    });

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(stampTimerRef.current);
      window.clearTimeout(burstTimerRef.current);
    };
  }, [slug]);

  const handleLike = () => {
    if (!likedRef.current) {
      likedRef.current = true;
      setWatched(true);

      try {
        const savedItems = readWatchedItems();
        const nextItems = Array.from(new Set([slug, ...savedItems]));
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }

      /* 只计一次：本地记录 + 服务端按访客去重；重复点击只重放点赞特效 */
      markWatched();
      setStampVisible(true);
      window.clearTimeout(stampTimerRef.current);
      stampTimerRef.current = window.setTimeout(() => setStampVisible(false), STAMP_DURATION);
    }

    setBurstVisible(true);
    setBurstKey((key) => key + 1);
    window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setBurstVisible(false), BURST_DURATION);
  };

  return (
    <div className="relative w-fit">
      <button
        type="button"
        onClick={handleLike}
        className={[
          "retro-button like-button tooltip-start h-10 px-3.5 text-sm",
          watched ? "like-button-active" : "retro-button-secondary",
          burstVisible || stampVisible ? "tooltip-suppressed" : "",
        ].join(" ")}
        aria-pressed={watched}
        aria-label={watched ? `已看过${name}` : `标记我也看过${name}`}
        data-tooltip={watched ? "已看过" : "我也看过"}
      >
        <span key={burstKey} className={burstVisible ? "like-icon-pop" : "inline-flex"}>
          <Heart
            size={18}
            fill={watched ? "currentColor" : "none"}
            strokeWidth={watched ? 1.6 : 2}
          />
        </span>
        {watchedCount !== null ? (
          <span
            key={`count-${burstKey}`}
            className={["watched-count", burstVisible ? "watched-count-pop" : ""].join(" ")}
          >
            {formatCount(watchedCount)}
          </span>
        ) : null}
      </button>

      {burstVisible ? (
        <>
          <span key={`ring-${burstKey}`} className="like-ring" aria-hidden="true" />
          <span key={`burst-${burstKey}`} className="like-burst" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <Heart
                key={index}
                className="like-heart"
                size={16}
                fill="currentColor"
                strokeWidth={0}
              />
            ))}
          </span>
        </>
      ) : null}

      {stampVisible ? (
        <span
          className="pointer-events-none absolute -top-[54px] left-1/2 z-20 w-max -translate-x-1/2"
          aria-hidden="true"
        >
          <span className="stamp-seal">
            <span className="text-[10px] font-black tracking-[.28em]">ARCHIVED</span>
            <span className="text-base font-black leading-none">童年入馆</span>
          </span>
        </span>
      ) : null}

      {storageError ? (
        <span
          role="alert"
          className="absolute left-0 top-full mt-1 w-max max-w-[220px] text-xs font-bold text-[#ff9a85]"
        >
          浏览器无法保存此标记
        </span>
      ) : null}
    </div>
  );
}
