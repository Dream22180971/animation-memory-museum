import type { Metadata } from "next";
import { Code2, Heart, Mail, MonitorPlay, Music, Sparkles, Tv } from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { AUTHOR_GITHUB, FEEDBACK_URL, REPOSITORY_URL, SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "关于我们",
  description: "一个非商业的国产动画怀旧项目：不存视频，只收藏放学后 17:30 的那段时间感。版权声明与致谢也在这里。",
  path: "about",
});

const principles = [
  {
    icon: Tv,
    title: "放学后的 17:30",
    text: "书包还没放稳，电视已经亮起来。这里保存的是开播前那几秒的心跳。",
  },
  {
    icon: MonitorPlay,
    title: "不是资源站",
    text: "不存储、不分发视频。它更像一间会发光的数字展厅，用氛围、档案和时间线唤醒记忆。",
  },
  {
    icon: Heart,
    title: "收藏一代人的时间感",
    text: "我们怀念的不只是作品，还有夏天的风、作业本、零食袋和片头曲响起时的自己。",
  },
];

const roomTags = ["CRT 电视", "夏日晚霞", "国产动画", "放学回家", "童年片头"];

export default function AboutPage() {
  return (
    <div className="museum-page relative min-h-screen">
      <Navbar />
      <main className="page-main">
        <div className="site-shell">
          <header className="page-heading">
            <p className="archive-kicker">A ROOM FOR MEMORY</p>
            <h1 className="page-title">关于动画记忆馆</h1>
            <p className="page-deck">{SITE_DESCRIPTION}</p>
          </header>

          <section className="grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-12">
            <div className="max-w-2xl">
              <p className="memory-text text-lg leading-8 text-[#fff4df]">
                {SITE_NAME} 想把国产动画黄金时代里那些熟悉、柔软、带着颗粒感的片段，重新整理成一间可以慢慢逛的数字房间。
                它不追求资料库式的冰冷完整，而是让人一打开页面，就像回到一间被时间封存的客厅。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={AUTHOR_GITHUB} target="_blank" rel="noreferrer" className="retro-button retro-button-primary text-sm">
                  <Code2 aria-hidden="true" size={17} />
                  联系作者
                </a>
                <a href={FEEDBACK_URL} target="_blank" rel="noreferrer" className="retro-button retro-button-secondary text-sm">
                  <Mail aria-hidden="true" size={17} />
                  GitHub 反馈
                </a>
              </div>
            </div>

            <figure className="museum-card overflow-hidden rounded-2xl p-2">
              <div
                role="img"
                aria-label="一间在黄昏里亮着电视的客厅"
                className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[url('/images/memories/tv-room-hero.webp')] bg-cover bg-center"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#101110]/85 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6">
                  <p className="archive-kicker text-[#edbf76]">ON AIR · 17:30</p>
                  <p className="retro-title mt-1 text-2xl text-[#fff4df] sm:text-3xl">一间回忆客厅</p>
                </div>
              </div>
              <figcaption className="flex flex-wrap gap-x-4 gap-y-2 px-3 py-3">
                {roomTags.map((item) => <span key={item} className="cassette-label">{item}</span>)}
              </figcaption>
            </figure>
          </section>

          <section className="exhibit-section mt-12">
            <div className="mb-6 flex items-end justify-between gap-5">
              <div>
                <p className="archive-kicker">THE IDEA</p>
                <h2 className="section-title mt-2">这间展馆记得什么</h2>
              </div>
              <p className="hidden max-w-xs text-sm leading-6 text-[#c5bfb3] sm:block">片名之外，还有那段时间里的声音与光。</p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {principles.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="museum-card group rounded-xl p-5 transition-colors duration-300 hover:border-[#edbf76]/35 hover:bg-[#1d1e1b] motion-reduce:transition-none">
                    <Icon aria-hidden="true" className="text-[#edbf76]" size={22} />
                    <h3 className="retro-title mt-4 text-2xl text-[#fff4df]">{item.title}</h3>
                    <p className="memory-text mt-2 text-sm leading-6 text-[#c5bfb3]">{item.text}</p>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="grid gap-5 border-t border-[#edbf76]/15 py-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-12">
            <div>
              <p className="archive-kicker">WHY BUILD IT</p>
              <h2 className="section-title mt-2 max-w-sm">把放学后的电视时光，留在一个可以慢慢逛的地方。</h2>
            </div>
            <div className="memory-text space-y-4 text-base leading-7 text-[#c5bfb3]">
              <p>
                很多童年记忆不适合只用片名和年份保存。它们需要光线、声音、场景和一点点等待感。
                这个项目尝试把“放学回家打开电视”的体验，翻译成一个可以浏览、截图、继续扩展的网页。
              </p>
              <p>
                角色关系图谱、名台词档案馆与童年浓度测试已经上线。后续可以继续扩展更多 old web 与数字记忆的互动。
              </p>
              <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className="retro-button retro-button-ghost text-sm">
                <Sparkles aria-hidden="true" size={17} />
                查看项目仓库
              </a>
            </div>
          </section>

          <section id="copyright" className="grid scroll-mt-24 gap-5 border-t border-[#edbf76]/15 py-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-12">
            <div>
              <p className="archive-kicker">COPYRIGHT &amp; CREDITS</p>
              <h2 className="section-title mt-2">版权与致谢</h2>
              <p className="memory-text mt-3 text-sm leading-6 text-[#c5bfb3]">
                本站为非商业的个人怀旧项目，不提供任何影片或音频资源的在线播放与下载。
              </p>
            </div>
            <div className="memory-text space-y-4 text-base leading-7 text-[#c5bfb3]">
              <p>
                所有动画名称、海报、角色、台词与歌曲等素材的版权归原作者及出品方所有。
                海报图片来自 Bangumi、爱奇艺、哔哩哔哩和萌娘百科的公开作品页，仅用于本站非商业的展示与介绍；
                数据考据参考了百度百科等公开资料，来源均在各条目中注明。
              </p>
              <p>
                若你是相关权利人，不希望自己的作品素材在本站展示，请通过 GitHub Issue 联系我们，
                说明对应条目即可，核实后会在 24 小时内下架或替换。
              </p>
              <a href={FEEDBACK_URL} target="_blank" rel="noreferrer" className="retro-button retro-button-ghost text-sm">
                <Mail aria-hidden="true" size={16} />
                联系作者 · 提交下架申请
              </a>
            </div>
          </section>

          <div className="museum-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Music aria-hidden="true" className="text-[#edbf76]" size={19} />
              <p className="retro-title text-xl text-[#fff4df]">歌曲还在播放</p>
              <p className="hidden text-sm text-[#c5bfb3] sm:block">一间持续整理中的数字展馆。</p>
            </div>
            <span className="cassette-label">Archive Alive</span>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
