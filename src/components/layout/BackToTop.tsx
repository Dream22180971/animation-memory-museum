"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function BackToTop() {
  const top = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting));
    observer.observe(top.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={top} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-[min(80svh,560px)] w-px" />
      {visible && (
        <div className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 sm:right-7 sm:bottom-7">
          <button
            type="button"
            aria-label="回到顶部"
            data-tooltip="回到顶部"
            className="retro-icon-button tooltip-end menu-panel size-12 border-primary/50 bg-card text-primary-light shadow-lg shadow-black/40 hover:bg-card-hover"
            onClick={() => {
              document.getElementById("museum-home")?.focus({ preventScroll: true });
              window.scrollTo({ top: 0 });
            }}
          >
            <ArrowUp size={21} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
