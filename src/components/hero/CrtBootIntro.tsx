"use client";

import { useEffect } from "react";

/** 首次打开首页由 layout 的预绘制脚本标记。遮罩开始淡出时，下面的房间已可见。 */
export default function CrtBootIntro() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.crtBoot !== "on") return;
    const overlay = document.createElement("div");
    overlay.className = "crt-boot-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML =
      '<div class="crt-boot-clock"><span class="crt-boot-clock-a">17:29</span><span class="crt-boot-clock-b">17:30</span></div>' +
      '<div class="crt-boot-line"></div>';
    document.body.prepend(overlay);

    const reveal = window.requestAnimationFrame(() => {
      delete root.dataset.crtBoot;
      try {
        sessionStorage.setItem("museum-crt-booted", "1");
      } catch {
        // 私密浏览也要能正常开机。
      }
    });
    const finish = window.setTimeout(() => overlay.remove(), 1100);
    return () => {
      window.cancelAnimationFrame(reveal);
      window.clearTimeout(finish);
      overlay.remove();
    };
  }, []);
  return null;
}
