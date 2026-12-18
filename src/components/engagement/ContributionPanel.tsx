"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { BookMarked, CheckCircle2, Download, FileDown, FileUp, HeartHandshake, PenLine, Share2, Trash2 } from "lucide-react";
import { FEEDBACK_URL, SITE_NAME, SITE_URL } from "@/lib/constants";
import { isMemoryEntry, mergeEntries, parseBackup, serializeBackup } from "@/lib/memory-backup";

const STORAGE_KEY = "animation-memory-user-contributions";
const MAX_ENTRIES = 20;

type MemoryEntry = {
  animationName: string;
  memory: string;
  nickname: string;
  createdAt: string;
};

function readEntries(): MemoryEntry[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isMemoryEntry);
  } catch {
    return [];
  }
}

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let current = "";
  for (const char of text) {
    if (current && ctx.measureText(current + char).width > maxWidth) {
      lines.push(current);
      current = char;
      if (lines.length >= maxLines) return lines;
    } else {
      current += char;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/** 卡片用 canvas 画，避免为一张分享图引入截图依赖 */
async function drawMemoryCard(entry: MemoryEntry) {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  await document.fonts.ready;

  ctx.fillStyle = "#1a1b19";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255,255,255,.025)";
  for (let y = 0; y < height; y += 8) ctx.fillRect(0, y, width, 1);

  ctx.strokeStyle = "rgba(237,191,118,.4)";
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 46, width - 92, height - 92);

  ctx.fillStyle = "rgba(237,191,118,.86)";
  ctx.font = "700 22px 'Noto Sans SC', sans-serif";
  ctx.fillText("我的回忆册 · DIGITAL CHILDHOOD MUSEUM", 92, 130);

  ctx.fillStyle = "#fff4df";
  ctx.font = "900 56px 'Noto Sans SC', serif";
  ctx.fillText(`《${entry.animationName}》`, 92, 210);

  ctx.fillStyle = "#edbf76";
  ctx.font = "700 26px 'Noto Sans SC', sans-serif";
  ctx.fillText(`—— ${entry.nickname || "匿名观众"} · ${formatDate(entry.createdAt)}`, 92, 262);

  ctx.fillStyle = "#e5dfd3";
  ctx.font = "400 34px 'Noto Sans SC', serif";
  const lines = wrapLines(ctx, entry.memory, width - 196, 6);
  lines.forEach((line, index) => ctx.fillText(line, 92, 340 + index * 52));

  ctx.fillStyle = "rgba(217,195,154,.62)";
  ctx.font = "600 22px 'Geist Mono', monospace";
  ctx.fillText(SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, ""), 92, height - 92);

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

function fileNameFor(entry: MemoryEntry) {
  const safe = entry.animationName.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 24) || "memory";
  return `回忆册-${safe}.png`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * 桌面 Chrome 上 canShare(文件) 会返回 true，但 navigator.share 在没有分享目标时
 * 可能永远不 settle，所以必须带超时兜底，否则按钮会卡在「生成中」。
 */
async function tryShareFile(file: File, title: string, text: string): Promise<"shared" | "cancelled" | "unsupported"> {
  const data = { files: [file], title, text };
  if (!navigator.canShare?.(data)) return "unsupported";

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      navigator.share(data),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new DOMException("timeout", "TimeoutError")), 4000);
      }),
    ]);
    return "shared";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    return "unsupported";
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export default function ContributionPanel() {
  const [draft, setDraft] = useState({ animationName: "", memory: "", nickname: "" });
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [submitState, setSubmitState] = useState<"idle" | "saved" | "error">("idle");
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared" | "error">("idle");
  const [cardState, setCardState] = useState<{ key: string; tone: "busy" | "done" | "error" } | null>(null);
  const [backupNote, setBackupNote] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setEntries(readEntries()));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const persist = (next: MemoryEntry[]) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setEntries(next);
  };

  const updateDraft = (field: keyof typeof draft, value: string) => {
    setSubmitState("idle");
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const entry: MemoryEntry = { ...draft, createdAt: new Date().toISOString() };
      persist([entry, ...readEntries()].slice(0, MAX_ENTRIES));
      setDraft({ animationName: "", memory: "", nickname: "" });
      setSubmitState("saved");
    } catch {
      setSubmitState("error");
    }
  };

  const handleDelete = (target: MemoryEntry) => {
    persist(entries.filter((entry) => entry !== target));
  };

  const handleCard = async (entry: MemoryEntry) => {
    const key = entry.createdAt + entry.animationName;
    setCardState({ key, tone: "busy" });
    try {
      const blob = await drawMemoryCard(entry);
      if (!blob) throw new Error("canvas unavailable");
      const file = new File([blob], fileNameFor(entry), { type: "image/png" });
      const outcome = await tryShareFile(
        file,
        `${SITE_NAME} · 我的回忆册`,
        `我和《${entry.animationName}》的那段回忆。`,
      );
      if (outcome === "unsupported") downloadBlob(blob, fileNameFor(entry));
      setCardState(outcome === "cancelled" ? null : { key, tone: "done" });
    } catch {
      setCardState({ key, tone: "error" });
    }
  };

  const handleBackup = () => {
    const blob = new Blob([serializeBackup(entries)], { type: "application/json" });
    const today = formatDate(new Date().toISOString()).replaceAll(".", "");
    downloadBlob(blob, `回忆册备份-${today}.json`);
    setBackupNote({ tone: "ok", text: `已导出 ${entries.length} 条回忆，换设备时用「从备份恢复」导回来。` });
  };

  const handleRestore = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // 清空选择，同一个文件可以再选一次
    input.value = "";
    if (!file) return;

    const incoming = parseBackup(await file.text());
    if (!incoming) {
      setBackupNote({ tone: "error", text: "这个文件不是回忆册备份，没有导入任何内容。" });
      return;
    }
    try {
      const { entries: merged, added, dropped } = mergeEntries(readEntries(), incoming, MAX_ENTRIES);
      persist(merged);
      const droppedText = dropped > 0 ? `册子最多留 ${MAX_ENTRIES} 条，最早的 ${dropped} 条没有保留。` : "";
      setBackupNote({
        tone: "ok",
        text: added > 0 ? `已恢复 ${added} 条回忆。${droppedText}` : "备份里的回忆都已经在册子里了。",
      });
    } catch {
      setBackupNote({ tone: "error", text: "恢复失败，请检查浏览器存储权限后重试。" });
    }
  };

  const handleInvite = async () => {
    const shareText = `${SITE_NAME}：放学后的 17:30，是我们等了很久的动画时间。`;
    try {
      if (navigator.share) {
        await navigator.share({ title: SITE_NAME, text: shareText, url: SITE_URL });
        setShareState("shared");
        return;
      }
      await navigator.clipboard.writeText(`${shareText} ${SITE_URL}`);
      setShareState("copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareState("error");
    }
  };

  return (
    <section
      id="contribute"
      className="exhibit-section"
      aria-labelledby="memory-book-title"
    >
      <div className="grid gap-5 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
        <div className="museum-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
          <div className="relative">
            <p className="archive-kicker">A NOTE TO YOURSELF</p>
            <h2 id="memory-book-title" className="retro-title mt-2 text-3xl text-[#fff4df] sm:text-4xl">我的回忆册</h2>
            <p className="memory-text mt-3 max-w-md text-sm leading-6 text-[#c5bfb3]">
              这里收下你和动画之间的小事。内容只保存在这台设备的浏览器里，不上传、不公开；想分享时，再把它导出成一张卡片。
            </p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#edbf76]">
              {["写下动画", "存进册子", "导出卡片"].map((label, index) => (
                <span key={label} className="inline-flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#edbf76]/65">0{index + 1}</span>{label}
                </span>
              ))}
            </div>
            <button onClick={handleInvite} className="retro-button retro-button-secondary mt-5 text-sm">
              <Share2 size={16} />
              把记忆馆分享给朋友
            </button>
            <p aria-live="polite" className="mt-2 min-h-5 text-xs text-[#c5bfb3]">
              {shareState === "shared"
                ? "已打开分享面板。"
                : shareState === "copied"
                  ? "分享文案和链接已复制。"
                  : shareState === "error"
                    ? "分享失败，请稍后重试。"
                    : "分享链接会带上本站地址。"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="museum-card rounded-2xl p-5 sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#edbf76]/25 bg-[#edbf76]/[0.06] text-[#edbf76]">
              <HeartHandshake aria-hidden="true" size={19} />
            </span>
            <div>
              <h3 className="text-lg font-semibold text-[#fff4df]">记一段回忆</h3>
              <p className="mt-1 text-xs leading-5 text-[#c5bfb3]">
                只写入本机浏览器，最多留 {MAX_ENTRIES} 条，可随时导出或删除。
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-[#fff4df]">
              动画名称
              <input
                required
                value={draft.animationName}
                onChange={(event) => updateDraft("animationName", event.target.value)}
                placeholder="例如：超兽武装"
                className="retro-field mt-1.5 min-h-11 w-full rounded-lg px-3 py-2.5 text-sm transition"
              />
            </label>
            <label className="block text-sm text-[#fff4df]">
              昵称
              <input
                required
                value={draft.nickname}
                onChange={(event) => updateDraft("nickname", event.target.value)}
                placeholder="例如：放学别跑"
                className="retro-field mt-1.5 min-h-11 w-full rounded-lg px-3 py-2.5 text-sm transition"
              />
            </label>
            <label className="block text-sm text-[#fff4df] sm:col-span-2">
              你的回忆
              <textarea
                required
                value={draft.memory}
                onChange={(event) => updateDraft("memory", event.target.value)}
                placeholder="写一句最难忘的片段、台词或当时的心情。"
                rows={3}
                className="retro-field mt-1.5 min-h-24 w-full resize-y rounded-lg px-3 py-2.5 text-sm leading-6 transition"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#edbf76]/15 pt-4">
            <button type="submit" className="retro-button retro-button-primary text-sm">
              <PenLine size={16} />
              存进我的回忆册
            </button>
            {submitState === "saved" ? (
              <span role="status" className="inline-flex items-center gap-2 text-sm text-[#a8d3a1]">
                <CheckCircle2 size={16} />
                已写进册子，往下翻就能看到
                <span aria-hidden="true" className="stamp-seal">
                  <span className="text-[10px] font-bold tracking-[.2em]">MEMORY SAVED</span>
                  <span className="text-base font-bold leading-none">已收藏</span>
                </span>
              </span>
            ) : submitState === "error" ? (
              <span role="alert" className="text-sm text-[#ff9a85]">保存失败，请检查浏览器存储权限后重试</span>
            ) : null}
          </div>
        </form>
      </div>

      <div className="mt-6 border-t border-[#edbf76]/15 pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <BookMarked aria-hidden="true" className="text-[#edbf76]" size={18} />
          <h3 className="retro-title text-xl text-[#fff4df]">册子里的回忆</h3>
          <span className="cassette-label">{entries.length} 条</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBackup}
              disabled={entries.length === 0}
              className="retro-button retro-button-ghost text-xs disabled:cursor-not-allowed disabled:opacity-45"
            >
              <FileDown size={14} aria-hidden="true" />
              备份回忆册
            </button>
            <label className="retro-button retro-button-ghost cursor-pointer text-xs focus-within:ring-2 focus-within:ring-[#edbf76]/60">
              <FileUp size={14} aria-hidden="true" />
              从备份恢复
              <input type="file" accept="application/json,.json" onChange={handleRestore} className="sr-only" />
            </label>
          </div>
          <a
            href={FEEDBACK_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="text-xs text-[#c5bfb3] underline decoration-dotted underline-offset-4 transition-colors hover:text-[#edbf76] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#edbf76] sm:ml-auto"
          >
            想让某段回忆进入公开馆藏？提 issue
          </a>
        </div>

        {backupNote ? (
          <p
            role={backupNote.tone === "error" ? "alert" : "status"}
            className={`mt-3 text-xs font-bold ${backupNote.tone === "error" ? "text-[#ff9a85]" : "text-[#9ee6a8]"}`}
          >
            {backupNote.text}
          </p>
        ) : null}

        {entries.length === 0 ? (
          <p className="memory-text mt-3 text-sm text-[#c5bfb3]">
            册子还是空的。写下第一部在你记忆里亮着的动画吧。
          </p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {entries.map((entry) => {
              const key = entry.createdAt + entry.animationName;
              const state = cardState?.key === key ? cardState.tone : null;
              return (
                <li key={key} className="memory-entry museum-card flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h4 className="text-base font-semibold text-[#fff4df]">《{entry.animationName}》</h4>
                    <p className="memory-text mt-1 line-clamp-3 text-sm leading-6 text-[#c5bfb3]">{entry.memory}</p>
                    <p className="mt-2 font-mono text-[11px] text-[#c5bfb3]/75">
                      {entry.nickname || "匿名观众"}
                      {formatDate(entry.createdAt) ? ` · ${formatDate(entry.createdAt)}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => handleCard(entry)}
                      disabled={state === "busy"}
                      className="retro-button retro-button-ghost text-xs"
                    >
                      <Download size={14} />
                      {state === "busy" ? "生成中…" : state === "done" ? "已导出" : "导出卡片"}
                    </button>
                    <button
                      type="button"
                      aria-label={`删除《${entry.animationName}》的回忆`}
                      onClick={() => handleDelete(entry)}
                      className="retro-icon-button"
                    >
                      <Trash2 aria-hidden="true" size={15} />
                    </button>
                    {state === "error" ? (
                      <p role="alert" className="text-xs text-[#ff9a85]">这台设备的浏览器没能生成图片。</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
