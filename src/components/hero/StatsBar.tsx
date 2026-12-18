import { animations, quoteCount } from "@/lib/animations";

export default function StatsBar() {
  return (
    <p className="mt-5 text-sm text-[#ded4c6]">
      已整理 <b className="font-mono text-primary-light">{animations.length}</b> 部馆藏 · <b className="font-mono text-primary-light">{quoteCount}</b> 条台词
    </p>
  );
}
