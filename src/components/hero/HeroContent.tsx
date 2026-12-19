import { ArrowRight, PenLine } from "lucide-react";
import StatsBar from "./StatsBar";
import styles from "./ScreeningRoom.module.css";

export default function HeroContent() {
  return (
    <div className={`site-shell ${styles.intro}`}>
      <h1 id="room-title" className="retro-title">
        放学后的 <span className={styles.time}>17:30</span>
      </h1>
      <p className={styles.subline}>是我们等了很久的动画时间。</p>
      <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9">
        <a href="#archive" className="retro-button retro-button-primary sm:px-6">开启回忆之旅 <ArrowRight size={17} /></a>
        <a href="#contribute" className="retro-button border-white/25 bg-black/30 hover:bg-background/80 light:border-ink/30 light:bg-card/80"><PenLine size={16} />写进我的回忆册</a>
      </div>
      <StatsBar />
    </div>
  );
}
