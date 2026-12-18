/**
 * 海报替换管线：Bangumi 搜索匹配 → 下载 → sharp 转 webp → 更新 animations.json
 *
 * 用法：
 *   node scripts/fetch-posters.mjs            # dry-run：只打印匹配报告，不写任何文件
 *   node scripts/fetch-posters.mjs --apply    # 实际下载并更新
 *   node scripts/fetch-posters.mjs --apply --only qin-shi-ming-yue,kuiba
 *
 * 约定：
 *   - 真实海报写 public/images/posters/real/{slug}.webp，现有设计图原地保留作为回退
 *   - 匹配失败的条目不动 poster 字段（继续用设计图）
 *   - poster-credits.json 中已核对的节目图或 Bangumi 条目优先，不重新猜测季别
 *   - 新条目只自动匹配同名、年份相差不超过一年的动画
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const APPLY = process.argv.includes("--apply");
const onlyIdx = process.argv.indexOf("--only");
const onlyEq = process.argv.find((a) => a.startsWith("--only="));
const only = onlyIdx !== -1
  ? process.argv[onlyIdx + 1]?.split(",")
  : onlyEq
    ? onlyEq.split("=")[1].split(",")
    : null;

const UA = "museum-poster-sync/1.0 (https://museum.seanwalter.cn; contact via github issues)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const data = JSON.parse(readFileSync(join(root, "src/data/animations.json"), "utf-8"));
const creditsPath = join(root, "scripts/poster-credits.json");
const credits = existsSync(creditsPath) ? JSON.parse(readFileSync(creditsPath, "utf-8")) : {};

const titles = data.animations.filter((a) => !only || only.includes(a.slug));

async function searchBangumi(title, year) {
  const url = `https://api.bgm.tv/search/subject/${encodeURIComponent(title)}?responseGroup=large&max_results=20`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const norm = (v) => (v ?? "").replace(/[《》\s]/g, "");
  const expected = norm(title);
  return (json.list ?? [])
    .filter((s) => s.type === 2 && [s.name_cn, s.name].some((name) => norm(name) === expected))
    .map((s) => ({ ...s, date: s.air_date || s.date }))
    .filter((s) => s.date && Math.abs(Number(s.date.slice(0, 4)) - year) <= 1)
    .sort((a, b) => Math.abs(Number(a.date.slice(0, 4)) - year) - Math.abs(Number(b.date.slice(0, 4)) - year))[0];
}

const report = [];
for (const anim of titles) {
  process.stdout.write(`${anim.slug} 「${anim.name}」 ... `);
  try {
    const credit = credits[anim.slug];
    if (credit?.image) {
      report.push({ slug: anim.slug, name: anim.name, ok: true, credit, image: credit.image });
      console.log(`使用已核对的节目封面：${credit.subject}`);
      continue;
    }
    const overrideId = credit?.bangumiId;
    let best;
    if (overrideId) {
      const res = await fetch(`https://api.bgm.tv/v0/subjects/${overrideId}`, { headers: { "User-Agent": UA } });
      if (!res.ok) throw new Error(`覆盖条目 HTTP ${res.status}`);
      best = await res.json();
    } else {
      best = await searchBangumi(anim.name, anim.year);
    }
    if (!best || !best.images) {
      report.push({ slug: anim.slug, name: anim.name, ok: false, reason: "无动画类匹配" });
      console.log("未命中");
    } else {
      report.push({
        slug: anim.slug,
        name: anim.name,
        ok: true,
        credit: {
          name: anim.name,
          bangumiId: best.id,
          subject: `https://bgm.tv/subject/${best.id}`,
          matchedName: best.name || best.name_cn,
          date: best.date ?? "",
        },
        image: best.images.large ?? best.images.common ?? best.images.medium,
      });
      console.log(`命中 bgm.tv/subject/${best.id} 「${best.name || best.name_cn}」 ${best.date ?? ""}`);
    }
  } catch (e) {
    report.push({ slug: anim.slug, name: anim.name, ok: false, reason: e.message });
    console.log(`查询失败: ${e.message}`);
  }
  await sleep(800); // Bangumi 限流礼仪
}

console.log("\n===== 匹配报告 =====");
const hit = report.filter((r) => r.ok);
console.log(`命中 ${hit.length}/${report.length}`);
for (const r of report) {
  console.log(`${r.ok ? "✓" : "✗"} ${r.slug} ${r.name}${r.ok ? ` ← ${r.credit.matchedName} (${r.credit.date})` : ` — ${r.reason}`}`);
}

if (!APPLY) {
  console.log("\n[dry-run] 未写任何文件。确认匹配无误后加 --apply 执行。");
  process.exit(0);
}

// 下载 + 压缩 + 更新数据
const realDir = join(root, "public/images/posters/real");
mkdirSync(realDir, { recursive: true });
let updated = 0;

for (const r of report.filter((x) => x.ok)) {
  const anim = data.animations.find((a) => a.slug === r.slug);
  const outPath = join(realDir, `${r.slug}.webp`);
  try {
    const res = await fetch(r.image, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`图片下载 HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const poster = sharp(buf);
    const { width, height } = await poster.metadata();
    if (width >= height) throw new Error(`非竖版封面 ${width}×${height}，请人工核对`);
    const webp = await poster.resize({ width: 600, withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
    const version = createHash("sha256").update(webp).digest("hex").slice(0, 8);
    writeFileSync(outPath, webp);
    anim.poster = `/images/posters/real/${r.slug}.webp?v=${version}`;
    credits[r.slug] = {
      ...r.credit,
      fetchedAt: new Date().toISOString().slice(0, 10),
    };
    updated += 1;
    console.log(`✓ ${r.slug} 已写入 (${Math.round(webp.length / 1024)}KB)`);
    await sleep(500);
  } catch (e) {
    console.log(`✗ ${r.slug} 写入失败: ${e.message}`);
  }
}

writeFileSync(join(root, "src/data/animations.json"), JSON.stringify(data, null, 2) + "\n", "utf-8");
writeFileSync(creditsPath, JSON.stringify(credits, null, 2) + "\n", "utf-8");
console.log(`\n完成：更新 ${updated} 张海报。未命中的作品继续使用设计图。`);
