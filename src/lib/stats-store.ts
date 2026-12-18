export type StatAction = "view" | "watched";

export type ArchiveStatCounts = {
  views: number;
  watched: number;
};

const KEY_PREFIX = "animation-memory-museum";
const VIEW_DEDUPE_SECONDS = 24 * 60 * 60;
const WATCHED_DEDUPE_SECONDS = 365 * 24 * 60 * 60;

const viewKey = (slug: string) => `${KEY_PREFIX}:views:${slug}`;
const watchedKey = (slug: string) => `${KEY_PREFIX}:watched:${slug}`;
const seenKey = (action: StatAction, slug: string, visitorKey: string) =>
  `${KEY_PREFIX}:seen:${action}:${slug}:${visitorKey}`;

type MemoryStore = {
  counts: Map<string, number>;
  seen: Map<string, number>;
};

const globalStore = globalThis as typeof globalThis & {
  __animationMuseumStats?: MemoryStore;
};

/** 本地开发兜底：模块级内存计数，不落盘；生产环境未配 Upstash 时不会走到这里 */
const getMemoryStore = (): MemoryStore => {
  globalStore.__animationMuseumStats ??= { counts: new Map(), seen: new Map() };
  return globalStore.__animationMuseumStats;
};

const readMemoryCounts = (slug: string): ArchiveStatCounts => {
  const { counts } = getMemoryStore();
  return {
    views: counts.get(viewKey(slug)) ?? 0,
    watched: counts.get(watchedKey(slug)) ?? 0,
  };
};

const recordMemoryStat = (
  slug: string,
  action: StatAction,
  visitorKey: string,
): ArchiveStatCounts => {
  const store = getMemoryStore();
  const key = seenKey(action, slug, visitorKey);
  const now = Date.now();
  const expiresAt = store.seen.get(key);
  const ttlMs = (action === "view" ? VIEW_DEDUPE_SECONDS : WATCHED_DEDUPE_SECONDS) * 1000;

  if (expiresAt === undefined || expiresAt <= now) {
    store.seen.set(key, now + ttlMs);
    const countKey = action === "view" ? viewKey(slug) : watchedKey(slug);
    store.counts.set(countKey, (store.counts.get(countKey) ?? 0) + 1);
  }

  return readMemoryCounts(slug);
};

type RedisConfig = {
  url: string;
  token: string;
};

const getRedisConfig = (): RedisConfig | null => {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)?.trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
};

const redisCommand = async <T>(config: RedisConfig, command: (string | number)[]): Promise<T> => {
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Upstash request failed: ${response.status}`);
  }
  const payload = (await response.json()) as { result?: T; error?: string };
  if (payload.error) {
    throw new Error(payload.error);
  }
  return payload.result as T;
};

const toCount = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
};

const recordRedisStat = async (
  config: RedisConfig,
  slug: string,
  action: StatAction,
  visitorKey: string,
): Promise<ArchiveStatCounts> => {
  const ttl = action === "view" ? VIEW_DEDUPE_SECONDS : WATCHED_DEDUPE_SECONDS;
  const setResult = await redisCommand<string | null>(config, [
    "SET",
    seenKey(action, slug, visitorKey),
    "1",
    "NX",
    "EX",
    String(ttl),
  ]);

  if (setResult === "OK") {
    await redisCommand<number>(config, [
      "INCR",
      action === "view" ? viewKey(slug) : watchedKey(slug),
    ]);
  }

  const [views, watched] = await redisCommand<Array<string | number | null>>(config, [
    "MGET",
    viewKey(slug),
    watchedKey(slug),
  ]);

  return { views: toCount(views), watched: toCount(watched) };
};

/**
 * 记录一次匿名浏览或「我也看过」，返回最新计数。
 * - 配了 Upstash Redis（Vercel Marketplace）→ 持久化计数；
 * - 未配且处于本地开发 → 进程内内存计数，便于预览；
 * - 生产未配 → 返回 null，由接口返回 503，前端隐藏数字而不是造假。
 */
export const recordArchiveStat = async (
  slug: string,
  action: StatAction,
  visitorKey: string,
): Promise<ArchiveStatCounts | null> => {
  const redis = getRedisConfig();
  if (redis) {
    return recordRedisStat(redis, slug, action, visitorKey);
  }

  const useMemory = process.env.STATS_LOCAL_MEMORY === "1" || process.env.NODE_ENV !== "production";
  if (useMemory) {
    return recordMemoryStat(slug, action, visitorKey);
  }

  return null;
};
