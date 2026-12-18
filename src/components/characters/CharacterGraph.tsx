"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Hand,
  Link2,
  Maximize2,
  Minus,
  Network,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Tags,
  Users,
  X,
} from "lucide-react";
import { animations, bilibiliNameSceneUrl, type AnimationRecord } from "@/lib/animations";
import { FEEDBACK_URL } from "@/lib/constants";
import { useUrlParam } from "@/lib/use-url-param";

type CanvasSize = { w: number; h: number; compact: boolean };

const DESKTOP_CANVAS: CanvasSize = { w: 960, h: 600, compact: false };
const COMPACT_CANVAS: CanvasSize = { w: 440, h: 560, compact: true };
const NODE_R = 28;
const MIN_K = 0.55;
const MAX_K = 3.2;
const CLICK_SLOP = 4;

/** 馆藏里有 45 种关系措辞，逐条上色读不过来，先收敛成语义族 */
const RELATION_FAMILIES = [
  { key: "kin", label: "亲缘与情感", color: "#ff8fa3", match: /兄妹|夫妻|恋人|暗恋|青梅竹马|暧昧|父子|兄弟|母女|姐妹/ },
  { key: "lineage", label: "师承与统属", color: "#61c7bb", match: /师徒|师生|传人|传承|统帅|麾下|队长|队员/ },
  { key: "bond", label: "同伴与战友", color: "#ffd24d", match: /同伴|伙伴|搭档|战友|小队|好友|结盟|同盟|协同|守护|并肩|护送/ },
  { key: "rival", label: "对手与宿敌", color: "#ff7a5c", match: /对手|宿敌|敌对|先敌|争|同代/ },
] as const;

const OTHER_FAMILY = { key: "other", label: "其他羁绊", color: "#c9a25f" } as const;

const familyOf = (label: string) =>
  RELATION_FAMILIES.find((family) => family.match.test(label)) ?? OTHER_FAMILY;

type Point = { x: number; y: number };

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

const nodeLabelWidth = (text: string) => Math.max(46, [...text].length * 14 + 22);
const edgeLabelWidth = (text: string) => [...text].length * 12 + 18;
const nodeFontSize = (name: string) => ([...name].length >= 5 ? 12 : [...name].length >= 4 ? 12.5 : 13.5);

/** 深色底上直接用地本色会发闷，向白提亮一档再用作描边与光晕 */
function liftColor(hex: string, amount: number) {
  const digits = hex.replace("#", "");
  const full = digits.length === 3 ? digits.split("").map((digit) => digit + digit).join("") : digits;
  const parsed = Number.parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(parsed)) return hex;
  const channel = (shift: number) => {
    const base = (parsed >> shift) & 0xff;
    return Math.round(base + (255 - base) * amount);
  };
  return `#${[16, 8, 0].map((shift) => channel(shift).toString(16).padStart(2, "0")).join("")}`;
}

/** 计算每个角色在关系里的羁绊数 */
function degreesOf(characters: string[], relations: { from: string; to: string }[]) {
  const degree = new Map(characters.map((name) => [name, 0]));
  relations.forEach((relation) => {
    if (degree.has(relation.from)) degree.set(relation.from, (degree.get(relation.from) ?? 0) + 1);
    if (degree.has(relation.to)) degree.set(relation.to, (degree.get(relation.to) ?? 0) + 1);
  });
  return degree;
}

/** 环上顺序决定读图观感：从羁绊最多的角色起，优先把有关系的角色排到相邻位 */
function orderByBond(characters: string[], relations: { from: string; to: string }[]) {
  const degree = degreesOf(characters, relations);
  const richest = (names: string[]) =>
    names.reduce((best, name) => ((degree.get(name) ?? 0) > (degree.get(best) ?? 0) ? name : best), names[0]);

  const pool = new Set(characters);
  const ordered: string[] = [];
  let cursor = richest(characters);
  while (pool.size > 0) {
    ordered.push(cursor);
    pool.delete(cursor);
    const linked = [...pool].filter((name) =>
      relations.some(
        (relation) =>
          (relation.from === cursor && relation.to === name) ||
          (relation.to === cursor && relation.from === name),
      ),
    );
    cursor = linked.length > 0 ? richest(linked) : [...pool][0];
  }
  return ordered;
}

/**
 * 以某位核心角色为中心做星形排布；没有明显核心时退回椭圆环。
 * 画布尺寸随断点变化，桌面与手机使用同一套坐标单位，保证文字不缩成蚂蚁。
 */
function clusterLayout(
  characters: string[],
  relations: { from: string; to: string }[],
  size: CanvasSize,
): Record<string, Point> {
  const count = characters.length;
  if (count === 0) return {};
  const ordered = orderByBond(characters, relations);
  const center = { x: size.w / 2, y: size.h / 2 };
  if (count === 1) return { [ordered[0]]: center };

  const degrees = degreesOf(characters, relations);
  const ranked = [...ordered].sort((a, b) => (degrees.get(b) ?? 0) - (degrees.get(a) ?? 0));
  const top = ranked[0];
  const second = ranked[1];
  const topDegree = degrees.get(top) ?? 0;
  const secondDegree = degrees.get(second) ?? 0;
  const useHub =
    count >= 3 &&
    topDegree >= 2 &&
    topDegree > secondDegree &&
    topDegree >= Math.ceil((count - 1) * 0.6);

  const rx = size.compact ? 134 : 292;
  const ry = size.compact ? 188 : 182;

  if (useHub) {
    const others = characters.filter((name) => name !== top);
    const points: Record<string, Point> = { [top]: center };
    const start = others.length === 2 ? 0 : -Math.PI / 2;
    others.forEach((name, index) => {
      const angle = start + (index * 2 * Math.PI) / others.length;
      points[name] = {
        x: center.x + Math.cos(angle) * rx,
        y: center.y + Math.sin(angle) * ry,
      };
    });
    return points;
  }

  const start = count === 2 ? 0 : -Math.PI / 2;
  return Object.fromEntries(
    ordered.map((name, index) => {
      const angle = start + (index * 2 * Math.PI) / count;
      return [
        name,
        {
          x: center.x + Math.cos(angle) * rx,
          y: center.y + Math.sin(angle) * ry,
        },
      ];
    }),
  );
}

const keepInside = (p: Point, size: CanvasSize): Point => ({
  x: clamp(p.x, size.compact ? 74 : 88, size.w - (size.compact ? 74 : 88)),
  y: clamp(p.y, size.compact ? 84 : 80, size.h - (size.compact ? 88 : 92)),
});

type Gesture = {
  mode: "none" | "pan" | "node" | "pinch";
  node: string | null;
  originNode: Point;
  lastX: number;
  lastY: number;
  originX: number;
  originY: number;
  moved: boolean;
  pinchBase: number;
  pinchK: number;
};

const idleGesture = (): Gesture => ({
  mode: "none",
  node: null,
  originNode: { x: 0, y: 0 },
  lastX: 0,
  lastY: 0,
  originX: 0,
  originY: 0,
  moved: false,
  pinchBase: 0,
  pinchK: 1,
});

const useCompactScreen = () =>
  useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(max-width: 767px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false,
  );

const totalCharacters = animations.reduce((total, item) => total + item.characters.length, 0);

export default function CharacterGraph() {
  const urlAnimation = useUrlParam("animation");
  const reduceMotion = useReducedMotion();
  const compact = useCompactScreen();
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const trayRef = useRef<HTMLDivElement>(null);
  const slug =
    picked ?? (animations.some((item) => item.slug === urlAnimation) ? urlAnimation : animations[0].slug);
  const animation = useMemo(
    () => animations.find((item) => item.slug === slug) ?? animations[0],
    [slug],
  );
  const filteredAnimations = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return animations;
    return animations.filter(
      (item) =>
        item.name.toLowerCase().includes(keyword) ||
        item.characters.some((character) => character.name.toLowerCase().includes(keyword)),
    );
  }, [query]);

  /* 切换作品时只横向滚动选择条，不带动整页跳动 */
  useEffect(() => {
    const tray = trayRef.current;
    if (!tray) return;
    const chip = tray.querySelector<HTMLElement>(`[data-slug="${slug}"]`);
    if (!chip) return;
    const trayRect = tray.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const target = tray.scrollLeft + (chipRect.left - trayRect.left) - (trayRect.width - chipRect.width) / 2;
    tray.scrollTo({ left: Math.max(0, target), behavior: reduceMotion ? "auto" : "smooth" });
  }, [slug, reduceMotion]);

  return (
    <section>
      <header className="page-heading">
        <p className="archive-kicker">Character Constellation · 01—{String(animations.length).padStart(2, "0")}</p>
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="page-title">角色关系图谱</h1>
            <p className="page-deck mt-2 max-w-2xl">
              每一部馆藏都是一个小宇宙。点亮一部动画，拖拽角色、滚轮缩放，看羁绊如何连成星座。
            </p>
          </div>
          <p className="font-mono text-xs tracking-[0.12em] text-[#c5bfb3]">
            {animations.length} 部作品 <span className="px-2 text-[#edbf76]">/</span> {totalCharacters} 位角色
          </p>
        </div>
      </header>

      <div className="graph-picker mb-5 overflow-hidden rounded-2xl border border-[#c99a45]/20 bg-[#11120f]/90">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-3">
          <Network size={15} className="text-[#edbf76]" aria-hidden="true" />
          <span className="text-xs font-black tracking-[0.16em] text-[#edbf76]/85">选择作品</span>
          <span className="rounded-full bg-white/[.05] px-2 py-0.5 font-mono text-[10px] text-[#c5bfb3]/75">
            {filteredAnimations.length} / {animations.length}
          </span>
          <label className="relative ml-auto flex w-full items-center sm:w-56">
            <Search size={14} className="pointer-events-none absolute left-3 text-[#c5bfb3]/70" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索作品或角色"
              aria-label="搜索作品或角色"
              className="h-9 w-full rounded-full border border-white/10 bg-black/30 pl-9 pr-3 text-xs text-[#fff4df] outline-none transition placeholder:text-[#c5bfb3]/55 focus:border-[#edbf76]/60"
            />
          </label>
        </div>
        {filteredAnimations.length > 0 ? (
          <div
            ref={trayRef}
            role="group"
            aria-label="按动画选择角色图谱"
            className="work-tray flex gap-2 overflow-x-auto px-4 py-3"
          >
            {filteredAnimations.map((item) => {
              const active = item.slug === animation.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  data-slug={item.slug}
                  onClick={() => setPicked(item.slug)}
                  aria-pressed={active}
                  className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edbf76] ${
                    active
                      ? "border-[#edbf76] bg-[#edbf76] text-[#1a160d] shadow-[0_6px_20px_rgba(237,191,118,.16)]"
                      : "border-white/10 bg-white/[.025] text-[#c5bfb3] hover:border-[#edbf76]/50 hover:bg-white/[.06] hover:text-[#fff4df]"
                  }`}
                >
                  {item.name}
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active ? "bg-black/10 text-[#1a160d]/70" : "bg-white/[.06] text-[#c5bfb3]/65"
                    }`}
                  >
                    {item.characters.length}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="px-4 py-5 text-xs text-[#c5bfb3]/70">没有匹配的作品，换个关键词试试。</p>
        )}
      </div>

      <Constellation key={`${animation.slug}-${compact ? "compact" : "desktop"}`} animation={animation} compact={compact} />
    </section>
  );
}

function Constellation({ animation, compact }: { animation: AnimationRecord; compact: boolean }) {
  const reduceMotion = useReducedMotion();
  const size = compact ? COMPACT_CANVAS : DESKTOP_CANVAS;
  const W = size.w;
  const H = size.h;
  const CX = W / 2;
  const CY = H / 2;
  const slug = animation.slug;

  const layout = useMemo(
    () => clusterLayout(animation.characters.map((character) => character.name), animation.relations, size),
    [animation, size],
  );
  const ink = useMemo(() => liftColor(animation.color, 0.34), [animation.color]);
  const degreeByNode = useMemo(
    () => degreesOf(animation.characters.map((character) => character.name), animation.relations),
    [animation],
  );
  const [positions, setPositions] = useState<Record<string, Point>>(layout);
  /** 渲染帧里的最新节点坐标，pointerdown 时同步读取用 */
  const positionsRef = useRef<Record<string, Point>>(positions);
  useEffect(() => {
    positionsRef.current = positions;
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [grabbed, setGrabbed] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [zoomLabel, setZoomLabel] = useState(100);
  const [gestureOn, setGestureOn] = useState(false);
  const [showEdgeLabels, setShowEdgeLabels] = useState(false);
  /** 指针按下的瞬间就点亮节点，不等松手判定点击 */
  const [pressedNode, setPressedNode] = useState<string | null>(null);
  /** 节点 pointerdown 之后、pointerup 之前发生的 React 状态写入（如右栏羁绊跳转），
      不应被这次 pointerup 的「空白取消选中」逻辑覆盖 */
  const selectionBumpedRef = useRef(0);
  const selectedVersionRef = useRef(0);
  useEffect(() => {
    selectedVersionRef.current += 1;
  }, [selected]);

  const isCoarse = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(pointer: coarse)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );

  const gestureUnlocked = !isCoarse || gestureOn;

  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef<SVGGElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture>(idleGesture());

  const vx = useMotionValue(0);
  const vy = useMotionValue(0);
  const k = useMotionValue(1);

  /* Pan and zoom write straight to the SVG transform attribute through motion
     values, so dragging never waits on a React render. */
  useEffect(() => {
    const group = viewRef.current;
    if (!group) return;
    const apply = () =>
      group.setAttribute("transform", `translate(${vx.get()} ${vy.get()}) scale(${k.get()})`);
    const report = () => {
      const next = Math.round(k.get() * 100);
      setZoomLabel((prev) => (prev === next ? prev : next));
    };
    const unsubscribes = [
      vx.on("change", apply),
      vy.on("change", apply),
      k.on("change", apply),
      k.on("change", report),
    ];
    apply();
    return () => unsubscribes.forEach((stop) => stop());
  }, [vx, vy, k]);

  const stopViewAnimations = useCallback(() => {
    [vx, vy, k].forEach((value) => value.stop());
  }, [k, vx, vy]);

  const clusterBounds = useMemo(() => {
    const points = Object.values(positions);
    const pad = 64;
    if (points.length === 0) return { minX: 0, maxX: W, minY: 0, maxY: H };
    return {
      minX: Math.min(...points.map((p) => p.x)) - pad,
      maxX: Math.max(...points.map((p) => p.x)) + pad,
      minY: Math.min(...points.map((p) => p.y)) - pad,
      maxY: Math.max(...points.map((p) => p.y)) + pad,
    };
  }, [H, W, positions]);

  /**
   * 可见窗口必须始终与角色簇相交：tx ∈ [need-high, W-need-low]（×scale），
   * need 取「簇跨度 × 85%」，放大时等于强制留一截簇在屏内，拖不出去。
   */
  const clampTranslate = useCallback(
    (tx: number, ty: number, scale: number) => {
      const axis = (span: number, low: number, high: number, value: number) => {
        const need = Math.min((high - low) * 0.85, span * 0.85);
        const lo = scale * (need - high);
        const hi = scale * (span - need - low);
        if (lo > hi) return (scale * (span - low - high)) / 2;
        return clamp(value, lo, hi);
      };
      return {
        x: axis(W, clusterBounds.minX, clusterBounds.maxX, tx),
        y: axis(H, clusterBounds.minY, clusterBounds.maxY, ty),
      };
    },
    [clusterBounds, H, W],
  );

  const animateView = useCallback(
    (targetK: number, tx: number, ty: number) => {
      stopViewAnimations();
      const spring = { type: "spring", stiffness: 430, damping: 42, mass: 0.6 } as const;
      animate(k, targetK, spring);
      animate(vx, tx, spring);
      animate(vy, ty, spring);
    },
    [k, stopViewAnimations, vx, vy],
  );

  const setView = useCallback(
    (targetK: number, tx: number, ty: number) => {
      k.set(targetK);
      vx.set(tx);
      vy.set(ty);
    },
    [k, vx, vy],
  );

  /**
   * 环状布局的包围盒中间是空的，「窗口与包围盒相交」不保证看得见人。
   * 最后一道保证：画面里没有任何角色时，把最近的角色弹回画面中心。
   */
  const ensureNodeInFrame = useCallback(() => {
    const scale = k.get();
    const tx = vx.get();
    const ty = vy.get();
    const points = Object.values(positions);
    if (points.length === 0) return;

    const screenOf = (p: Point) => ({ x: tx + p.x * scale, y: ty + p.y * scale });
    if (
      points.some((p) => {
        const s = screenOf(p);
        return s.x > 0 && s.x < W && s.y > 0 && s.y < H;
      })
    )
      return;

    const nearest = points.reduce((best, p) => {
      const b = screenOf(best);
      const s = screenOf(p);
      return Math.hypot(s.x - W / 2, s.y - H / 2) < Math.hypot(b.x - W / 2, b.y - H / 2) ? p : best;
    }, points[0]);

    stopViewAnimations();
    const nextX = W / 2 - nearest.x * scale;
    const nextY = H / 2 - nearest.y * scale;
    if (reduceMotion) {
      vx.set(nextX);
      vy.set(nextY);
      return;
    }
    const spring = { type: "spring", stiffness: 200, damping: 26, mass: 0.9 } as const;
    animate(vx, nextX, spring);
    animate(vy, nextY, spring);
  }, [H, W, k, positions, reduceMotion, stopViewAnimations, vx, vy]);

  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** 松手/缩放后先兜底找回角色，再把视图回弹进合法边界（橡皮筋手感） */
  const settleView = useCallback(() => {
    ensureNodeInFrame();
    const scale = k.get();
    const target = clampTranslate(vx.get(), vy.get(), scale);
    if (Math.abs(target.x - vx.get()) < 0.5 && Math.abs(target.y - vy.get()) < 0.5) return;
    stopViewAnimations();
    if (reduceMotion) {
      vx.set(target.x);
      vy.set(target.y);
      return;
    }
    const spring = { type: "spring", stiffness: 320, damping: 32, mass: 0.7 } as const;
    animate(vx, target.x, spring);
    animate(vy, target.y, spring);
  }, [clampTranslate, ensureNodeInFrame, k, reduceMotion, stopViewAnimations, vx, vy]);

  const scheduleFrameCheck = useCallback(() => {
    if (reduceMotion) {
      settleView();
      return;
    }
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(settleView, 420);
  }, [reduceMotion, settleView]);

  useEffect(
    () => () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
    },
    [],
  );

  const resetView = useCallback(() => {
    stopViewAnimations();
    if (reduceMotion) {
      setView(1, 0, 0);
      return;
    }
    const spring = { type: "spring", stiffness: 260, damping: 32, mass: 0.8 } as const;
    animate(k, 1, spring);
    animate(vx, 0, spring);
    animate(vy, 0, spring);
  }, [k, reduceMotion, setView, stopViewAnimations, vx, vy]);

  const toViewBox = useCallback((clientX: number, clientY: number): Point & { scale: number } => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return { x: clientX, y: clientY, scale: 1 };
    const inverse = ctm.inverse();
    return {
      x: clientX * inverse.a + clientY * inverse.c + inverse.e,
      y: clientX * inverse.b + clientY * inverse.d + inverse.f,
      scale: ctm.a || 1,
    };
  }, []);

  const projectZoom = useCallback(
    (px: number, py: number, nextK: number) => {
      const kk = clamp(nextK, MIN_K, MAX_K);
      const k0 = k.get();
      const wx = (px - vx.get()) / k0;
      const wy = (py - vy.get()) / k0;
      const moved = clampTranslate(px - wx * kk, py - wy * kk, kk);
      return { kk, tx: moved.x, ty: moved.y };
    },
    [clampTranslate, k, vx, vy],
  );

  const zoomAt = useCallback(
    (px: number, py: number, nextK: number) => {
      const { kk, tx, ty } = projectZoom(px, py, nextK);
      if (reduceMotion) setView(kk, tx, ty);
      else animateView(kk, tx, ty);
      scheduleFrameCheck();
    },
    [animateView, projectZoom, reduceMotion, scheduleFrameCheck, setView],
  );

  const zoomFromToolbar = useCallback(
    (factor: number) => zoomAt(CX, CY, k.get() * factor),
    [CX, CY, k, zoomAt],
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = toViewBox(event.clientX, event.clientY);
      const delta = clamp(event.deltaY, -140, 140);
      zoomAt(point.x, point.y, k.get() * Math.exp(-delta * 0.0016));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [k, toViewBox, zoomAt]);

  const beginGesture = (event: ReactPointerEvent) => {
    svgRef.current?.setPointerCapture(event.pointerId);
    const current = gesture.current;
    current.lastX = event.clientX;
    current.lastY = event.clientY;
    current.originX = event.clientX;
    current.originY = event.clientY;
    current.moved = false;
  };

  const startPinch = () => {
    const [a, b] = [...pointers.current.values()];
    gesture.current = {
      ...idleGesture(),
      mode: "pinch",
      pinchBase: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      pinchK: k.get(),
    };
    setIsPanning(false);
    setGrabbed(null);
  };

  const onNodePointerDown = (name: string) => (event: ReactPointerEvent<SVGGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const touchLocked = event.pointerType !== "mouse" && !gestureUnlocked;
    event.stopPropagation();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!touchLocked && pointers.current.size === 2) {
      startPinch();
      return;
    }
    gesture.current.mode = "node";
    gesture.current.node = name;
    gesture.current.originNode = positionsRef.current[name] ?? layout[name] ?? { x: CX, y: CY };
    setGrabbed(name);
    setPressedNode(name);
    if (touchLocked) {
      const current = gesture.current;
      current.lastX = event.clientX;
      current.lastY = event.clientY;
      current.originX = event.clientX;
      current.originY = event.clientY;
      current.moved = false;
      return;
    }
    beginGesture(event);
  };

  const onCanvasPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.pointerType !== "mouse" && !gestureUnlocked) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      startPinch();
      return;
    }
    gesture.current.mode = "pan";
    selectionBumpedRef.current = selectedVersionRef.current;
    setIsPanning(true);
    beginGesture(event);
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const tracked = pointers.current;
    if (!tracked.has(event.pointerId)) return;
    tracked.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = gesture.current;

    if (current.mode === "pinch" && tracked.size >= 2) {
      const [a, b] = [...tracked.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > 0) {
        const mid = toViewBox((a.x + b.x) / 2, (a.y + b.y) / 2);
        const { kk, tx, ty } = projectZoom(mid.x, mid.y, (current.pinchK * distance) / current.pinchBase);
        setView(kk, tx, ty);
      }
      return;
    }

    if (current.mode === "none") return;
    if (event.pointerType !== "mouse" && !gestureUnlocked) return;
    if (Math.hypot(event.clientX - current.originX, event.clientY - current.originY) > CLICK_SLOP) {
      current.moved = true;
    }

    const scale = toViewBox(event.clientX, event.clientY).scale;
    const dx = (event.clientX - current.lastX) / scale;
    const dy = (event.clientY - current.lastY) / scale;
    current.lastX = event.clientX;
    current.lastY = event.clientY;

    if (current.mode === "pan") {
      stopViewAnimations();
      const next = clampTranslate(vx.get() + dx, vy.get() + dy, k.get());
      vx.set(next.x);
      vy.set(next.y);
      return;
    }

    if (current.mode === "node" && current.node) {
      const name = current.node;
      const viewScale = toViewBox(event.clientX, event.clientY).scale || 1;
      const kk = k.get();
      setPositions((prev) => {
        const origin = prev[name] ?? current.originNode;
        if (!origin) return prev;
        return {
          ...prev,
          [name]: keepInside(
            {
              x: origin.x + (event.clientX - current.originX) / (viewScale * kk),
              y: origin.y + (event.clientY - current.originY) / (viewScale * kk),
            },
            size,
          ),
        };
      });
    }
  };

  const endGesture = (event: ReactPointerEvent<SVGSVGElement>, allowClick = true) => {
    selectionBumpedRef.current = selectedVersionRef.current;
    const tracked = pointers.current;
    const wasThere = tracked.delete(event.pointerId);
    if (gesture.current.mode === "pinch" && tracked.size === 1) {
      const [, remaining] = [...tracked.entries()][0];
      gesture.current = {
        ...idleGesture(),
        mode: "pan",
        lastX: remaining.x,
        lastY: remaining.y,
        originX: remaining.x,
        originY: remaining.y,
        moved: true,
      };
      setIsPanning(true);
      return;
    }

    const current = gesture.current;
    if (allowClick && wasThere && !current.moved) {
      if (current.mode === "node" && current.node) {
        const name = current.node;
        setSelected((prev) => (prev === name ? null : name));
      } else if (current.mode === "pan") {
        setSelected((prev) => {
          if (selectedVersionRef.current > selectionBumpedRef.current) return prev;
          return null;
        });
      }
    }
    gesture.current = idleGesture();
    setGrabbed(null);
    setPressedNode(null);
    setIsPanning(false);
    scheduleFrameCheck();
  };

  const onDoubleClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    const point = toViewBox(event.clientX, event.clientY);
    if (k.get() >= MAX_K - 0.01) resetView();
    else zoomAt(point.x, point.y, k.get() * 1.7);
  };

  const panBy = (dx: number, dy: number) => {
    stopViewAnimations();
    const next = clampTranslate(vx.get() + dx, vy.get() + dy, k.get());
    vx.set(next.x);
    vy.set(next.y);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      setSelected(null);
      return;
    }
    const step = event.shiftKey ? 90 : 45;
    if (event.key === "+" || event.key === "=") zoomFromToolbar(1.25);
    else if (event.key === "-" || event.key === "_") zoomFromToolbar(0.8);
    else if (event.key === "0") resetView();
    else if (event.key === "ArrowLeft") panBy(step, 0);
    else if (event.key === "ArrowRight") panBy(-step, 0);
    else if (event.key === "ArrowUp") panBy(0, step);
    else if (event.key === "ArrowDown") panBy(0, -step);
    else return;
    event.preventDefault();
  };

  const nodes = useMemo(
    () =>
      animation.characters.map((character) => ({
        name: character.name,
        ...(positions[character.name] ?? layout[character.name]),
      })),
    [animation.characters, layout, positions],
  );

  const nodeByName = useMemo(() => new Map(nodes.map((node) => [node.name, node])), [nodes]);

  const relationEdges = useMemo(
    () =>
      animation.relations
        .map((relation, index) => {
          const from = nodeByName.get(relation.from);
          const to = nodeByName.get(relation.to);
          if (!from || !to) return null;
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const distance = Math.hypot(dx, dy) || 1;
          // 轻微外弧让多条关系错开，同时避免线从圆心穿过时糊成星芒
          const bend = clamp(distance * 0.075, 10, 34) * (index % 2 === 0 ? 1 : -1);
          const nx = -dy / distance;
          const ny = dx / distance;
          const ctrlX = (from.x + to.x) / 2 + nx * bend;
          const ctrlY = (from.y + to.y) / 2 + ny * bend;
          return {
            ...relation,
            family: familyOf(relation.label),
            x1: from.x,
            y1: from.y,
            x2: to.x,
            y2: to.y,
            path: `M ${from.x} ${from.y} Q ${ctrlX} ${ctrlY} ${to.x} ${to.y}`,
            mx: (from.x + 2 * ctrlX + to.x) / 4,
            my: (from.y + 2 * ctrlY + to.y) / 4,
          };
        })
        .filter((edge): edge is NonNullable<typeof edge> => edge !== null),
    [animation.relations, nodeByName],
  );

  const activeName = pressedNode ?? hovered ?? selected;

  const spotlight = useMemo(() => {
    if (!activeName) return null;
    const names = new Set([activeName]);
    animation.relations.forEach((relation) => {
      if (relation.from === activeName) names.add(relation.to);
      if (relation.to === activeName) names.add(relation.from);
    });
    return names;
  }, [activeName, animation.relations]);

  const legendRows = useMemo(() => {
    const counts = new Map<string, { key: string; label: string; color: string; count: number }>();
    animation.relations.forEach((relation) => {
      const family = familyOf(relation.label);
      const row = counts.get(family.key);
      if (row) row.count += 1;
      else counts.set(family.key, { key: family.key, label: family.label, color: family.color, count: 1 });
    });
    return [...counts.values()];
  }, [animation.relations]);

  const interactionHint = isCoarse
    ? gestureOn
      ? "拖动改位 · 拖空白平移 · 双指缩放"
      : "点角色看档案 · 开启画布手势后可编辑"
    : "拖动角色改位置 · 拖空白平移 · 滚轮缩放 · 双击放大";

  return (
    <div className="museum-card overflow-hidden border border-white/10 bg-[#171814]">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-3 py-3 sm:px-4">
        <div className="flex items-center gap-0.5 rounded-full border border-white/10 bg-black/25 p-1">
          <button type="button" className="graph-tool" aria-label="缩小图谱" onClick={() => zoomFromToolbar(0.8)}>
            <Minus size={15} />
          </button>
          <span className="min-w-[48px] text-center font-mono text-[11px] font-bold text-[#edbf76]">
            {zoomLabel}%
          </span>
          <button type="button" className="graph-tool" aria-label="放大图谱" onClick={() => zoomFromToolbar(1.25)}>
            <Plus size={15} />
          </button>
        </div>
        <button type="button" className="graph-tool gap-1.5 px-3" onClick={resetView}>
          <Maximize2 size={14} />
          <span className="text-[11px] font-black">适应画布</span>
        </button>
        <button
          type="button"
          className="graph-tool gap-1.5 px-3"
          onClick={() => {
            setPositions(layout);
            setSelected(null);
          }}
        >
          <RotateCcw size={14} />
          <span className="text-[11px] font-black">重新排布</span>
        </button>
        <button
          type="button"
          className="graph-tool gap-1.5 px-3"
          aria-pressed={showEdgeLabels}
          onClick={() => setShowEdgeLabels((prev) => !prev)}
        >
          <Tags size={14} />
          <span className="text-[11px] font-black">关系标签</span>
        </button>
        {isCoarse ? (
          <button
            type="button"
            className="graph-tool gap-1.5 px-3"
            aria-pressed={gestureOn}
            onClick={() => setGestureOn((prev) => !prev)}
          >
            <Hand size={14} />
            <span className="text-[11px] font-black">画布手势：{gestureOn ? "开" : "关"}</span>
          </button>
        ) : null}
        <p className="ml-auto hidden max-w-[300px] text-right text-[11px] leading-4 text-[#c5bfb3]/70 lg:block">
          {interactionHint}
        </p>
      </div>

      <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 p-3 sm:p-4">
          <div
            className="graph-stage relative overflow-hidden rounded-2xl border border-white/10"
            role="region"
            aria-label={`${animation.name}角色关系图`}
            tabIndex={0}
            onKeyDown={onKeyDown}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-4">
              <div>
                <p className="archive-kicker text-[10px] text-[#edbf76]/80">
                  Exhibit {String(animation.id).padStart(2, "0")} · {animation.name}
                </p>
                <p className="mt-1 font-mono text-[10px] tracking-[0.06em] text-[#c5bfb3]/70">
                  {animation.year} · {animation.genre.join(" / ")}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 font-mono text-[10px] text-[#d9c39a]/75 backdrop-blur-sm">
                {animation.characters.length} 角色 · {animation.relations.length} 关系
              </span>
            </div>

            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="constellation-canvas h-auto w-full"
              style={{ touchAction: gestureUnlocked ? "none" : "pan-y" }}
              data-panning={isPanning || grabbed ? "true" : "false"}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={(event) => endGesture(event, true)}
              onPointerCancel={(event) => endGesture(event, false)}
              onDoubleClick={onDoubleClick}
            >
              <defs>
                <radialGradient id={`graph-bg-${slug}`} cx="50%" cy="46%" r="70%">
                  <stop offset="0%" stopColor={animation.color} stopOpacity="0.12" />
                  <stop offset="48%" stopColor="#141510" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#0b0c0a" />
                </radialGradient>
                <pattern id={`graph-dots-${slug}`} width="30" height="30" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="#edbf76" fillOpacity="0.14" />
                </pattern>
              </defs>

              <rect width={W} height={H} fill={`url(#graph-bg-${slug})`} />

              <g ref={viewRef}>
                <rect x={-W} y={-H} width={W * 3} height={H * 3} fill={`url(#graph-dots-${slug})`} />

                <g fill="none" stroke="#edbf76" pointerEvents="none">
                  <circle
                    cx={CX}
                    cy={CY}
                    r={compact ? 118 : 176}
                    strokeOpacity="0.055"
                    strokeWidth="1"
                    strokeDasharray="2 12"
                  />
                  <circle cx={CX} cy={CY} r={compact ? 190 : 248} strokeOpacity="0.035" strokeWidth="1" />
                </g>

                <g fill="none" strokeLinecap="round">
                  {relationEdges.map((edge, index) => {
                    const lit = !activeName || edge.from === activeName || edge.to === activeName;
                    const width = edgeLabelWidth(edge.label);
                    const showLabel = showEdgeLabels || Boolean(activeName && lit);
                    return (
                      <g key={`rel-${index}`} opacity={lit ? 1 : 0.26} style={{ transition: "opacity .22s ease" }}>
                        <path
                          d={edge.path}
                          stroke={edge.family.color}
                          strokeOpacity={lit ? 0.17 : 0.06}
                          strokeWidth={lit ? 11 : 6}
                        />
                        <path
                          d={edge.path}
                          stroke={edge.family.color}
                          strokeOpacity={lit ? 0.92 : 0.42}
                          strokeWidth={lit ? 2.4 : 1.6}
                        />
                        {showLabel ? (
                          <g transform={`translate(${edge.mx} ${edge.my})`}>
                            <rect
                              x={-width / 2}
                              y={-11}
                              width={width}
                              height="22"
                              rx="11"
                              fill="#10110e"
                              stroke={edge.family.color}
                              strokeOpacity={lit ? 0.6 : 0.2}
                              strokeWidth="1"
                            />
                            <text
                              textAnchor="middle"
                              y="4"
                              fontSize="11.5"
                              fontWeight="800"
                              letterSpacing=".4"
                              fill={lit ? edge.family.color : "#8c7b5b"}
                            >
                              {edge.label}
                            </text>
                          </g>
                        ) : null}
                      </g>
                    );
                  })}
                </g>

                {nodes.map((node) => {
                  const isActive = activeName === node.name;
                  const isSelected = selected === node.name;
                  const isGrabbed = grabbed === node.name;
                  const dimmed = Boolean(spotlight && !spotlight.has(node.name));
                  const bondCount = degreeByNode.get(node.name) ?? 0;
                  const nameWidth = nodeLabelWidth(node.name);
                  const initial = [...node.name][0];
                  return (
                    <g
                      key={node.name}
                      transform={`translate(${node.x} ${node.y})`}
                      className="constellation-node"
                      data-grabbed={isGrabbed ? "true" : "false"}
                      role="button"
                      tabIndex={0}
                      aria-label={`角色 ${node.name}，${bondCount} 段关系`}
                      aria-pressed={isSelected}
                      onPointerDown={onNodePointerDown(node.name)}
                      onPointerEnter={() => setHovered(node.name)}
                      onPointerLeave={() => setHovered((prev) => (prev === node.name ? null : prev))}
                      onFocus={() => setHovered(node.name)}
                      onBlur={() => setHovered((prev) => (prev === node.name ? null : prev))}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelected((prev) => (prev === node.name ? null : node.name));
                        }
                      }}
                    >
                      <motion.g
                        initial={false}
                        animate={{
                          opacity: dimmed ? 0.36 : 1,
                          scale: isGrabbed ? 1.12 : isSelected ? 1.08 : isActive ? 1.04 : 1,
                        }}
                        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
                      >
                        {isActive || isSelected ? (
                          <circle r={40} fill={ink} fillOpacity={isSelected ? 0.1 : 0.06} />
                        ) : null}
                        <circle
                          className="node-halo"
                          r={36}
                          fill="none"
                          stroke="#edbf76"
                          strokeOpacity={isSelected ? 0.85 : 0}
                          strokeWidth="1.3"
                          strokeDasharray="3 5"
                        />
                        <circle
                          r={NODE_R}
                          fill="#141511"
                          stroke={isSelected ? "#edbf76" : ink}
                          strokeOpacity={isActive || isSelected ? 1 : 0.55}
                          strokeWidth={isActive || isSelected ? 2.2 : 1.4}
                        />
                        <circle r={NODE_R - 5} fill={ink} fillOpacity={isSelected ? 0.16 : 0.07} />
                        <text
                          textAnchor="middle"
                          y="8"
                          fontSize="24"
                          fontWeight="900"
                          fontFamily="var(--font-serif-sc)"
                          fill={isActive || isSelected ? "#fff6e8" : "#e9dfcc"}
                          aria-hidden="true"
                        >
                          {initial}
                        </text>
                        <g transform="translate(0 44)">
                          <rect
                            x={-nameWidth / 2}
                            y={-11}
                            width={nameWidth}
                            height="22"
                            rx="11"
                            fill="#10110e"
                            stroke={isSelected ? "#edbf76" : ink}
                            strokeOpacity={isActive || isSelected ? 0.8 : 0.26}
                            strokeWidth="1"
                          />
                          <text
                            textAnchor="middle"
                            y="4.5"
                            fontSize={nodeFontSize(node.name)}
                            fontWeight="800"
                            fill={isActive || isSelected ? "#fff6e8" : "#ded3bd"}
                          >
                            {node.name}
                          </text>
                        </g>
                        <rect
                          x={-Math.max(34, nameWidth / 2 + 6)}
                          y={-40}
                          width={Math.max(68, nameWidth + 12)}
                          height="101"
                          fill="transparent"
                        />
                      </motion.g>
                    </g>
                  );
                })}
              </g>
            </svg>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-[#0b0c0a] via-[#0b0c0a]/80 to-transparent px-4 pb-3 pt-9 text-[10px] text-[#c5bfb3]/70">
              <span className="truncate">{interactionHint}</span>
              {selected ? (
                <span className="shrink-0 font-mono text-[#d9c39a]/75">已选 · {selected}</span>
              ) : null}
            </div>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-4 border-t border-white/8 p-4 xl:border-l xl:border-t-0">
          <section>
            <div className="flex items-center justify-between gap-2">
              <p className="archive-kicker text-[11px] font-black text-[#edbf76]/80">角色档案</p>
              {selected ? (
                <span className="font-mono text-[10px] tracking-[.12em] text-[#edbf76]/60">SELECTED</span>
              ) : null}
            </div>
            {selected ? (
              <motion.div
                key={selected}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <CharacterCard
                  animation={animation}
                  name={selected}
                  onPick={(next) => setSelected(next)}
                  onClose={() => setSelected(null)}
                />
              </motion.div>
            ) : (
              <div className="mt-2 rounded-xl border border-dashed border-[#c99a45]/22 bg-[#10110e]/60 px-4 py-4">
                <Users size={16} className="text-[#edbf76]/70" aria-hidden="true" />
                <p className="mt-2 text-sm leading-6 text-[#d9c39a]/75">
                  点击画布里的任意角色，这里会展开 TA 的人物小传与羁绊。
                </p>
              </div>
            )}
          </section>

          <section>
            <p className="archive-kicker border-b border-white/8 pb-2 text-[11px] font-black text-[#edbf76]/80">
              已标注的关系
            </p>
            <ul className="mt-2 max-h-[15rem] space-y-1 overflow-y-auto pr-1">
              {animation.relations.map((relation) => {
                const focused = selected === relation.from || selected === relation.to;
                return (
                  <li key={`${relation.from}-${relation.to}`}>
                    <button
                      type="button"
                      className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs font-bold transition ${
                        focused
                          ? "bg-[#edbf76]/10 text-[#fff6e8]"
                          : "text-[#f0ddba]/80 hover:bg-white/[.045] hover:text-[#fff6e8]"
                      }`}
                      onClick={() => setSelected((prev) => (prev === relation.from ? null : relation.from))}
                    >
                      <span className="truncate">{relation.from}</span>
                      <span className="shrink-0 rounded border border-[#ffd24d]/30 bg-[#ffd24d]/[.08] px-1.5 py-0.5 text-[10px] text-[#ffd24d]">
                        {relation.label}
                      </span>
                      <span className="truncate">{relation.to}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <p className="archive-kicker text-[11px] font-black text-[#edbf76]/80">关系图例</p>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5">
              {legendRows.map((row) => (
                <li key={row.key} className="flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="h-[3px] w-5 rounded-full" style={{ background: row.color }} />
                  <span className="text-[#f0ddba]/90">{row.label}</span>
                  <span className="font-mono text-[10px] text-[#d9c39a]/55">{row.count}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] leading-5 text-[#d9c39a]/65">
              默认只画线不画标签；悬停角色或打开「关系标签」，可查看每一段关系。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/archive/${animation.slug}`} className="retro-button retro-button-ghost text-xs">
                完整档案 →
              </Link>
              <Link href={`/quotes?animation=${animation.slug}`} className="retro-button retro-button-ghost text-xs">
                看这部作品的台词 →
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function CharacterCard({
  animation,
  name,
  onClose,
  onPick,
}: {
  animation: AnimationRecord;
  name: string;
  onClose: () => void;
  onPick: (next: string) => void;
}) {
  const profile = useMemo(
    () => animation.characters.find((character) => character.name === name),
    [animation.characters, name],
  );

  const bonds = useMemo(
    () =>
      animation.relations
        .filter((relation) => relation.from === name || relation.to === name)
        .map((relation) => ({
          other: relation.from === name ? relation.to : relation.from,
          label: relation.label,
        })),
    [animation.relations, name],
  );

  return (
    <div
      role="region"
      aria-label={`${name} 的人物档案`}
      className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-[#11120f]"
      style={{ borderTopColor: animation.color, borderTopWidth: 2 }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="grid size-11 shrink-0 place-items-center rounded-full border font-serif-sc text-xl font-black text-[#fff6e8]"
            style={{ borderColor: animation.color, backgroundColor: `${animation.color}1f` }}
            aria-hidden="true"
          >
            {[...name][0]}
          </span>
          <div className="min-w-0">
            <p className="archive-kicker text-[9px] font-black text-[#d8ac55]/65">Character Profile</p>
            <h2 className="retro-title truncate text-2xl leading-tight text-[#fff6e8]">{name}</h2>
          </div>
        </div>
        <button
          type="button"
          aria-label="关闭人物档案"
          onClick={onClose}
          className="graph-tool shrink-0 border-[#c99a45]/25"
        >
          <X size={14} />
        </button>
      </div>

      <div className="max-h-[30rem] overflow-y-auto p-4">
        {profile?.role ? <p className="text-sm font-black text-[#ffe4a3]">{profile.role}</p> : null}
        <p className="mt-1 font-mono text-[11px] font-black text-[#f2c96a]/80">
          《{animation.name}》 · {animation.year} · {animation.genre.join(" / ")}
        </p>

        <section className="mt-4">
          <p className="archive-kicker flex items-center gap-1.5 text-[10px] font-black text-[#d8ac55]/70">
            <Link2 size={12} /> 羁绊
          </p>
          {bonds.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {bonds.map((bond) => (
                <li key={`${bond.label}-${bond.other}`}>
                  <button
                    type="button"
                    onClick={() => onPick(bond.other)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1 text-xs font-bold text-[#f0ddba]/90 transition hover:border-[#ffd24d]/45 hover:bg-[#ffd24d]/[.06] hover:text-[#fff6e8]"
                  >
                    <span className="text-[10px] text-[#ffd24d]">{bond.label}</span>
                    {bond.other}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[#d9c39a]/65">这位角色还没有被标注羁绊，欢迎来补一笔。</p>
          )}
        </section>

        <section className="mt-4">
          <p className="archive-kicker flex items-center gap-1.5 text-[10px] font-black text-[#d8ac55]/70">
            <BookOpen size={12} /> 作品简介
          </p>
          <p className="memory-text mt-2 text-sm leading-6 text-[#d9c39a]/82">{animation.description}</p>
        </section>

        <section className="mt-4 rounded-xl border border-dashed border-[#c99a45]/22 bg-white/[.02] px-3 py-2.5">
          <p className="archive-kicker flex items-center gap-1.5 text-[10px] font-black text-[#d8ac55]/70">
            <Sparkles size={12} /> 人物小传
          </p>
          {profile?.bio ? (
            <p className="memory-text mt-1.5 text-sm leading-6 text-[#e6cf9f]">{profile.bio}</p>
          ) : (
            <a
              href={FEEDBACK_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-1.5 inline-block text-sm text-[#e6cf9f]/78 underline decoration-dotted underline-offset-4 transition hover:text-[#ffd24d]"
            >
              这段人物小传待考证 · 提 issue 补资料源
            </a>
          )}
          {profile?.sourceUrl ? (
            <a
              href={profile.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-block font-mono text-[10px] font-black text-[#f2c96a]/60 underline decoration-dotted underline-offset-4 transition hover:text-[#ffd24d]"
            >
              资料源
            </a>
          ) : null}
        </section>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/archive/${animation.slug}`} className="retro-button retro-button-secondary text-xs">
            完整档案
          </Link>
          <a
            href={bilibiliNameSceneUrl(`${animation.name} ${name}`)}
            target="_blank"
            rel="noreferrer noopener"
            className="retro-button retro-button-ghost text-xs"
          >
            B站看 TA 的片段
          </a>
          <Link
            href={animation.baikeUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="retro-button retro-button-ghost text-xs"
          >
            百度百科
          </Link>
        </div>
      </div>
    </div>
  );
}
