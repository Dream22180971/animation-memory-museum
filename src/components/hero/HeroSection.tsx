import HeroContent from "./HeroContent";
import HeroSwiper from "./HeroSwiper";
import styles from "./ScreeningRoom.module.css";

export default function HeroSection() {
  return (
    <section className={styles.room} aria-labelledby="room-title">
      <HeroContent />
      <HeroSwiper />
    </section>
  );
}
