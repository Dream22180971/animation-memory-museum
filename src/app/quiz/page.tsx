import type { Metadata } from "next";
import ChildhoodQuiz from "@/components/quiz/ChildhoodQuiz";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "童年浓度测试",
  description: "六道题，测出你的童年浓度：守电视的频率、追更的记忆，还有那些台词、主题曲和角色。",
  path: "quiz",
});

export default function QuizPage() {
  return (
    <div className="museum-page relative min-h-screen">
      <Navbar />
      <main className="page-main">
        <div className="site-shell mx-auto max-w-[860px]">
          <header className="page-heading">
            <p className="archive-kicker">A LITTLE TRIP BACK</p>
            <h1 className="page-title">童年浓度测试</h1>
            <p className="page-deck">
              六道题，测出你的童年浓度。有守着电视的记忆，也有台词、主题曲和角色的默契。凭第一感觉选就好。
            </p>
          </header>
          <ChildhoodQuiz />
        </div>
      </main>
      <Footer />
    </div>
  );
}
