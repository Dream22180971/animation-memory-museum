"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Share2 } from "lucide-react";

type ShareStatus = "idle" | "copied" | "shared" | "error";

const STATUS_LABELS: Record<ShareStatus, string> = {
  idle: "分享这部动画",
  copied: "链接已复制",
  shared: "已打开分享",
  error: "分享失败，重试",
};

const FEEDBACK_DURATION = 2200;

export default function ShareDetailButton({ name, url }: { name: string; url: string }) {
  const [status, setStatus] = useState<ShareStatus>("idle");
  const resetTimerRef = useRef<number | undefined>(undefined);
  const shareText = `我在动画记忆馆重温了《${name}》，这部动画也在你的童年里出现过吗？`;

  useEffect(() => () => window.clearTimeout(resetTimerRef.current), []);

  const showStatus = (next: ShareStatus) => {
    setStatus(next);
    window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => setStatus("idle"), FEEDBACK_DURATION);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `我在动画记忆馆重温了《${name}》`,
          text: shareText,
          url,
        });
        showStatus("shared");
        return;
      }

      await navigator.clipboard.writeText(`${shareText} ${url}`);
      showStatus("copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      showStatus("error");
    }
  };

  const label = STATUS_LABELS[status];

  return (
    <>
      <button
        type="button"
        onClick={handleShare}
        className={[
          "retro-icon-button tooltip-end h-10 w-10 text-[#f4d57d]",
          status === "idle" ? "" : "tooltip-open",
        ].join(" ")}
        aria-label={label}
        data-tooltip={label}
      >
        {status === "idle" || status === "error" ? (
          <Share2 size={17} />
        ) : (
          <CheckCircle2 size={17} />
        )}
      </button>
      <span className="sr-only" role="status">
        {status === "idle" ? "" : label}
      </span>
    </>
  );
}
