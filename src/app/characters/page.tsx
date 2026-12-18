import type { Metadata } from "next";
import CharacterGraph from "@/components/characters/CharacterGraph";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "角色关系图谱",
  description: "从虹猫蓝兔到熊出没——用一张星座图看懂馆藏动画里的角色羁绊。",
  path: "characters",
});

export default function CharactersPage() {
  return (
    <div className="museum-page">
      <Navbar />
      <main className="page-main">
        <div className="site-shell">
          <CharacterGraph />
        </div>
      </main>
      <Footer />
    </div>
  );
}
