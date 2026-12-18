import type { Metadata } from "next";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import SeriesExplorer from "@/components/series/SeriesExplorer";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { seriesList } from "@/lib/series";

export const metadata: Metadata = {
  title: `系列关系 | ${SITE_NAME}`,
  description: "按系列查看动画的 TV 正剧、贺岁片与院线电影关系，每部作品的主题曲和剧情简介。",
  alternates: {
    canonical: `${SITE_URL}series`,
  },
};

export default function SeriesPage() {
  return (
    <div className="museum-page">
      <Navbar />
      <main className="page-main site-shell">
        <header className="page-heading">
          <p className="archive-kicker">Series &amp; Sequels</p>
          <h1 className="page-title mt-3">系列关系</h1>
          <p className="page-deck">
            有些童年不止一部：把同一系列的正剧、贺岁片和大电影按关系摆在一起，每一部都附上主题曲和剧情简介。
          </p>
        </header>
        <SeriesExplorer series={seriesList} />
      </main>
      <Footer />
    </div>
  );
}
