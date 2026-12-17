"use client";

import { useEffect, useRef, useState } from "react";

// トップの「キャンパスマップで探す」に出す、SFC の周りをゆっくり一周するループ動画。
// 最初の読み込みを重くしないよう、この欄が画面に近づいてから動画を読み込んで再生する。
// それまでと、動きを減らす設定の人には、最初のコマの画像だけを見せる。
// 動画は最初のコマが出てから重ねる（再生し始めの一瞬、黒くなる端末があるため）
export function MapPreview() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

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
    <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/campus-map-3d.webp" alt="" width={840} height={674} className="block h-auto w-full" />
      <video
        ref={ref}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${playing ? "opacity-100" : "opacity-0"}`}
        width={840}
        height={674}
        muted
        loop
        playsInline
        preload="none"
        onPlaying={() => setPlaying(true)}
        aria-label="夕暮れのSFCキャンパスの上をゆっくり一周する3Dマップの映像"
      />
    </div>
  );
}
