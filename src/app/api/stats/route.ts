import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getAnimationBySlug } from "@/lib/animations";
import { recordArchiveStat, type StatAction } from "@/lib/stats-store";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const VISITOR_ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

/** 只存匿名哈希，不落原始 IP / 访客 ID */
const hashVisitor = (request: Request) => {
  const headerVisitor = request.headers.get("x-visitor-id");
  const visitor =
    headerVisitor && VISITOR_ID_PATTERN.test(headerVisitor) ? headerVisitor : "anonymous";
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "local";
  const salt = process.env.STATS_HASH_SALT ?? "animation-memory-museum";
  return createHash("sha256").update(`${visitor}|${ip}|${salt}`).digest("hex").slice(0, 24);
};

const errorResponse = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: NO_STORE_HEADERS });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("invalid_body", 400);
  }

  if (typeof body !== "object" || body === null) {
    return errorResponse("invalid_body", 400);
  }

  const { slug, action } = body as { slug?: unknown; action?: unknown };
  if (typeof slug !== "string" || !getAnimationBySlug(slug)) {
    return errorResponse("unknown_archive", 400);
  }
  if (action !== "view" && action !== "watched") {
    return errorResponse("invalid_action", 400);
  }

  const statAction: StatAction = action;

  try {
    const stats = await recordArchiveStat(slug, statAction, hashVisitor(request));
    if (!stats) {
      return errorResponse("stats_unavailable", 503);
    }
    return NextResponse.json(stats, { headers: NO_STORE_HEADERS });
  } catch {
    return errorResponse("stats_unavailable", 503);
  }
}
