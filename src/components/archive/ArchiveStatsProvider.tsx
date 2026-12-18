"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ArchiveStats = {
  views: number;
  watched: number;
};

type StatAction = "view" | "watched";

type ArchiveStatsContextValue = {
  views: number | null;
  watchedCount: number | null;
  markWatched: () => void;
};

const ArchiveStatsContext = createContext<ArchiveStatsContextValue | null>(null);

const VISITOR_STORAGE_KEY = "animation-memory-visitor";

const createVisitorId = () => {
  try {
    return crypto.randomUUID();
  } catch {
    return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
};

const getVisitorId = () => {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing) return existing;
    const created = createVisitorId();
    window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return createVisitorId();
  }
};

const isArchiveStats = (value: unknown): value is ArchiveStats => {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.views === "number" && typeof candidate.watched === "number";
};

export function ArchiveStatsProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const [state, setState] = useState<{ slug: string; stats: ArchiveStats | null }>({
    slug,
    stats: null,
  });
  const latestSeqRef = useRef(0);
  const mountedRef = useRef(true);

  const requestStats = useCallback(
    async (action: StatAction) => {
      const seq = ++latestSeqRef.current;
      try {
        const response = await fetch("/api/stats", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-visitor-id": getVisitorId(),
          },
          body: JSON.stringify({ slug, action }),
          cache: "no-store",
        });
        if (!response.ok) return null;
        const data: unknown = await response.json();
        return isArchiveStats(data) ? { seq, stats: data } : null;
      } catch {
        return null;
      }
    },
    [slug],
  );

  useEffect(() => {
    mountedRef.current = true;
    latestSeqRef.current = 0;
    void requestStats("view").then((result) => {
      if (!mountedRef.current || !result || result.seq !== latestSeqRef.current) return;
      setState({ slug, stats: result.stats });
    });
    return () => {
      mountedRef.current = false;
    };
  }, [requestStats, slug]);

  const markWatched = useCallback(() => {
    setState((previous) => {
      const base = previous.slug === slug ? previous.stats : null;
      if (!base) return previous;
      return { slug, stats: { ...base, watched: base.watched + 1 } };
    });

    void requestStats("watched").then((result) => {
      if (!mountedRef.current || !result || result.seq !== latestSeqRef.current) return;
      setState({ slug, stats: result.stats });
    });
  }, [requestStats, slug]);

  const stats = state.slug === slug ? state.stats : null;

  const value = useMemo<ArchiveStatsContextValue>(
    () => ({
      views: stats ? stats.views : null,
      watchedCount: stats ? stats.watched : null,
      markWatched,
    }),
    [markWatched, stats],
  );

  return <ArchiveStatsContext.Provider value={value}>{children}</ArchiveStatsContext.Provider>;
}

export const useArchiveStats = () => {
  const context = useContext(ArchiveStatsContext);
  if (!context) {
    throw new Error("useArchiveStats must be used within ArchiveStatsProvider");
  }
  return context;
};
