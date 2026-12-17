"use client";

import { useEffect, useRef } from "react";

// トップの「キャンパスマップで探す」に出す、SFC の周りをゆっくり一周するループ動画。
// 最初の読み込みを重くしないよう、この欄が画面に近づいてから動画を読み込んで再生する。
// それまでと、動きを減らす設定の人には、最初のコマ（poster）だけを見せる
export function MapPreview() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let near = false;
    const apply = () => {
      if (!near || mq.matches) {
        v.pause();
        return;
      }
      if (!v.getAttribute("src")) {
        v.src = "/videos/campus-orbit.mp4";
        v.load();
      }
      v.play().catch(() => {});
    };
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        apply();
      },
      { rootMargin: "200px" },
    );
    io.observe(v);
    mq.addEventListener("change", apply);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", apply);
    };
  }, []);

  return (
    <video
      ref={ref}
      className="block h-auto w-full"
      width={840}
      height={674}
      poster="/images/campus-map-3d.webp"
      muted
      loop
      playsInline
      preload="none"
      aria-label="夕暮れのSFCキャンパスの上をゆっくり一周する3Dマップの映像"
    />
  );
}
