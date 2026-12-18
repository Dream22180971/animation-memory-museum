import type { Metadata } from "next";
import QuoteGuessGame from "@/components/quotes/QuoteGuessGame";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { pageMetadata } from "@/lib/metadata";
import { GUESS_ROUNDS } from "@/lib/quote-guess";

export const metadata: Metadata = pageMetadata({
  title: "台词猜出处",
  description: `随机抽 ${GUESS_ROUNDS} 句国产动画名台词，四选一猜出处：一句话就能认出是哪部，才是真的守过电视。`,
  path: "guess",
});

export default function GuessPage() {
  return (
    <div className="museum-page relative min-h-screen">
      <Navbar />
      <main className="page-main">
        <section className="site-shell mx-auto max-w-[860px]">
          <header className="page-heading">
            <p className="archive-kicker">Quote Guess</p>
            <h1 className="page-title mt-2">台词猜出处</h1>
            <p className="page-deck mt-3 max-w-2xl">
              只给一句台词，四个片名里挑出它的出处。每局 {GUESS_ROUNDS} 句，每次随机，答完会告诉你是谁、在什么场景说的。
            </p>
          </header>
          <QuoteGuessGame />
        </section>
      </main>
      <Footer />
    </div>
  );
}
