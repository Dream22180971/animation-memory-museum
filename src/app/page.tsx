import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/hero/HeroSection";
import FilmStrip from "@/components/hero/FilmStrip";
import AnimationArchive from "@/components/archive/AnimationArchive";
import ContributionPanel from "@/components/engagement/ContributionPanel";
import YearTimeline from "@/components/timeline/YearTimeline";
import MemoryQuotes from "@/components/memories/MemoryQuotes";
import SongCards from "@/components/songs/SongCards";
import JsonLd from "@/components/seo/JsonLd";
import { websiteJsonLd } from "@/lib/structured-data";

export default function Home() {
  return (
    <div className="museum-page">
      <JsonLd data={websiteJsonLd()} />
      <Navbar />
      <main className="pt-[72px]">
        <HeroSection />
        <div className="site-shell">
          <FilmStrip />
          <AnimationArchive />
          <MemoryQuotes />
          <YearTimeline preview />
          <SongCards preview />
          <ContributionPanel />
        </div>
      </main>
      <Footer />
    </div>
  );
}
