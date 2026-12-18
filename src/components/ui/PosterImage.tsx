"use client";

import Image from "next/image";

type PosterImageProps = {
  src: string;
  alt: string;
  sizes: string;
  preload?: boolean;
};

export default function PosterImage({ src, alt, sizes, preload }: PosterImageProps) {
  return (
    <span className="poster-frame">
      <Image
        src={src}
        alt={alt}
        fill
        preload={preload}
        sizes={sizes}
        className="object-contain"
        onLoad={({ currentTarget: image }) => {
          // 复用浏览器选中的尺寸补齐空边，不再请求原图，也不裁掉片名。
          const frame = image.parentElement!;
          const ratio = image.naturalWidth / image.naturalHeight;
          const gap = Math.abs(image.clientWidth - image.clientHeight * ratio);
          if (gap > 2 && image.clientWidth > 48) {
            frame.style.setProperty("--poster-art", `url("${image.currentSrc}")`);
          } else {
            frame.style.removeProperty("--poster-art");
          }
        }}
      />
    </span>
  );
}
