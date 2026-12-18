import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AUTHOR_GITHUB, COPYRIGHT_YEAR, FEEDBACK_URL, NAV_LINKS, REPOSITORY_URL, SECTION_LINKS, SITE_NAME, SITE_NAME_EN } from "@/lib/constants";

const siteLinks = [...NAV_LINKS.slice(1), ...SECTION_LINKS];
const externalLinks = [
  { label: "联系作者", href: AUTHOR_GITHUB },
  { label: "GitHub 反馈", href: FEEDBACK_URL },
  { label: "项目仓库", href: REPOSITORY_URL },
];

export default function Footer() {
  return (
    <footer id="about" className="border-t border-card-border bg-[#0c0d0c] text-sm text-muted [&_a:hover]:text-primary-light">
      <div className="site-shell py-9 md:py-12">
        <div className="grid gap-7 lg:grid-cols-[1fr_1.7fr_auto]">
          <Link href="/" className="w-fit self-start">
            <div className="retro-title text-2xl">{SITE_NAME}</div>
            <div className="archive-kicker mt-2 text-[11px]">{SITE_NAME_EN}</div>
          </Link>
          <nav aria-label="页脚导航" className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            {siteLinks.map(({ href, label }) => <Link key={href} href={href} className="w-fit py-1">{label}</Link>)}
          </nav>
          <div className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col">
            {externalLinks.map(({ href, label }) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 py-1">{label}<ArrowUpRight size={14} /></a>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-2 border-t border-white/10 pt-5 text-xs leading-6 text-[#aaa69c]">
          <p>© {COPYRIGHT_YEAR} {SITE_NAME} · 我们仍然怀念过去的童年。</p>
          <p>动画名称、海报与台词等素材版权归原作者所有，本站仅作非商业展示 · <Link className="underline underline-offset-4" href="/about#copyright">版权与致谢</Link></p>
        </div>
      </div>
    </footer>
  );
}
