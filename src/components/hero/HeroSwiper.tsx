"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Image from "next/image";
import PosterImage from "@/components/ui/PosterImage";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, Shuffle } from "lucide-react";
import { HERO_FEATURED_SLUGS } from "@/lib/constants";
import { getAnimationBySlug } from "@/lib/animations";
import styles from "./ScreeningRoom.module.css";

const channels = HERO_FEATURED_SLUGS.map(getAnimationBySlug).filter((item) => item !== undefined);
const channelLabel = (idx: number) => `CH ${String(idx + 1).padStart(2, "0")}`;
const randomChannelStep = () => 1 + Math.floor(Math.random() * (channels.length - 1));

/** 正在打字（搜索框、表单）时，数字键和方向键不能被电视抢走 */
const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const isOnScreen = (el: HTMLElement | null) => {
  const rect = el?.getBoundingClientRect();
  return Boolean(rect && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight);
};

export default function HeroSwiper() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const controls = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const resumeTimerRef = useRef<number | undefined>(undefined);
  const reduce = useReducedMotion();
  const current = channels[index];

  useEffect(() => {
    if (paused || hovered || reduce) return;
    let timer: number | undefined;
    let inView = false;
    const update = () => {
      window.clearInterval(timer);
      if (inView && !document.hidden) {
        timer = window.setInterval(() => setIndex((i) => (i + 1) % channels.length), 8000);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(controls.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.clearInterval(timer);
    };
  }, [paused, hovered, reduce]);

  useEffect(() => () => window.clearTimeout(resumeTimerRef.current), []);

  const tune = useCallback((next: number) => {
    const normalized = (next + channels.length) % channels.length;
    setIndex(normalized);
    setAnnouncement(`${channelLabel(normalized)} · ${channels[normalized].name}`);
    setPaused(true);
    window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => setPaused(false), 8000);
  }, []);

  const step = useCallback((delta: number) => tune(index + delta), [index, tune]);

  /* 电视在视口里时才接管数字键 1–6 */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
      if (!isOnScreen(controls.current)) return;
      const channel = Number(event.key);
      if (Number.isInteger(channel) && channel >= 1 && channel <= channels.length) {
        event.preventDefault();
        tune(channel - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tune]);

  /* 焦点落在遥控器/电视控制区里时，方向键也用来换台 */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    step(delta);
  };

  return (
    <>
      <div className={styles.scene}>
        <Image src="/images/memories/tv-room-hero.webp" alt="" fill unoptimized preload />
        <Link
          className={styles.screen}
          href={`/archive/${current.slug}`}
          aria-label={`查看${current.name}档案`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setPaused(true)}
          onTouchStart={(event) => { startX.current = event.touches[0].clientX; }}
          onTouchEnd={(event) => {
            const distance = event.changedTouches[0].clientX - startX.current;
            if (Math.abs(distance) > 36) {
              event.preventDefault();
              tune(index + (distance < 0 ? 1 : -1));
            }
          }}
        >
          <PosterImage key={current.slug} src={current.poster} alt="" sizes="(max-width: 740px) 23vw, (max-width: 1100px) 148px, 14vw" />
        </Link>
      </div>
      <div
        ref={controls}
        className={`site-shell ${styles.remote}`}
        role="group"
        aria-roledescription="电视"
        aria-label="馆藏电视：数字键 1–6 换台，焦点在电视里时可用方向键"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
        <div className={styles.channel}>
          <span className="tv-channel-badge font-mono text-xs tracking-wider text-primary-light">{channelLabel(index)}</span>
          <Link href={`/archive/${current.slug}`} className="truncate font-semibold text-foreground hover:text-primary-light">{current.name}</Link>
          <span className="hidden font-mono text-sm text-muted sm:block">{current.year}</span>
        </div>
        <div className={styles.tuner}>
          {channels.map((item, i) => (
            <button type="button" key={item.slug} aria-label={`切换到 ${item.name}`} aria-pressed={index === i} onClick={() => tune(i)} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button className="retro-icon-button tv-knob" aria-label="随机换台" onClick={() => tune(index + randomChannelStep())}><Shuffle size={15} /></button>
          <button className="retro-icon-button" aria-label="上一个频道" onClick={() => step(-1)}><ChevronLeft size={18} /></button>
          <button className="retro-icon-button motion-reduce:hidden" aria-label={paused ? "自动换台" : "暂停换台"} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
          </button>
          <button className="retro-icon-button" aria-label="下一个频道" onClick={() => step(1)}><ChevronRight size={18} /></button>
        </div>
      </div>
    </>
  );
}
