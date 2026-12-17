"use client";

import { useEffect, useRef } from "react";

// トップの「キャンパスマップで探す」に出す、SFC の周りをゆっくり一周するループ動画。
// 動きを減らす設定の人には、最初のコマ（poster）だけを見せる
export function MapPreview() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (mq.matches) v.pause();
      else v.play().catch(() => {});
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return (
    <video
      ref={ref}
      className="block h-auto w-full"
      width={840}
      height={674}
      poster="/images/campus-map-3d.webp"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="夕暮れのSFCキャンパスの上をゆっくり一周する3Dマップの映像"
    >
      <source src="/videos/campus-orbit.mp4" type="video/mp4" />
    </video>
  );
}
