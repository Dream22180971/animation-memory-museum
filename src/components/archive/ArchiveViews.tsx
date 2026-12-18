"use client";

import { Eye } from "lucide-react";
import { formatCount } from "@/lib/format-count";
import { useArchiveStats } from "./ArchiveStatsProvider";

export default function ArchiveViews() {
  const { views } = useArchiveStats();
  if (views === null) return null;

  return (
    <span className="cassette-label cassette-label-muted" aria-label={`${views} 次浏览`}>
      <Eye size={14} aria-hidden="true" />
      {formatCount(views)} 次浏览
    </span>
  );
}
