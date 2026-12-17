"use client";

import { useEffect, useState } from "react";
import { preload } from "react-dom";
import { TUITION } from "@/lib/neta";
import "./loading-screen.css";

// 最初にサイトを開いたときだけ、読み込みが終わるまで出す画面。
// 一万円札風のイラストがひらひら降ってきて、年間の学費（1,581,250円）を 100% 回収するまで数えあがる。
// 数え終わる前には消えない
const MAX_LOAD_MS = 8000;
const BILL = "/images/bill.webp";

// 降ってくるお札の位置・大きさ・速さ（毎回同じ並び）
const RAIN = [
  { left: "6%", w: 110, dur: 2.8, delay: 0, spin: 160 },
  { left: "22%", w: 80, dur: 3.4, delay: 0.9, spin: -220 },
  { left: "40%", w: 96, dur: 2.5, delay: 1.6, spin: 240 },
  { left: "58%", w: 120, dur: 3.1, delay: 0.4, spin: -180 },
  { left: "74%", w: 84, dur: 2.7, delay: 1.2, spin: 200 },
  { left: "88%", w: 104, dur: 3.3, delay: 0.2, spin: -160 },
];

export function LoadingScreen() {
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const [progress, setProgress] = useState(0);
  preload(BILL, { as: "image", fetchPriority: "high" });

  // 読み込み画面が出ている間は、後ろのページを上下にスクロールさせない
  useEffect(() => {
    if (done) return;
    const html = document.documentElement;
    const prev = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });
    return () => {
      [html.style.overflow, document.body.style.overflow] = prev;
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, [done]);

  useEffect(() => {
    // 読み込み中は 85% まで少しずつ、読み込みが終わったら 100% まで進め、数え終わってから消す
    let loaded = document.readyState === "complete";
    const onLoad = () => {
      loaded = true;
    };
    if (!loaded) window.addEventListener("load", onLoad, { once: true });
    const fallback = setTimeout(onLoad, MAX_LOAD_MS);

    let raf = 0;
    let p = 0;
    let last = performance.now();
    let finishTimer = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (loaded) p = Math.min(1, p + dt / 700); // 終わったら 0.7 秒ほどで 100% まで
      else p += (0.85 - p) * (1 - Math.exp(-dt / 900)); // 読み込み中はゆっくり 85% に近づく
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else finishTimer = window.setTimeout(() => setDone(true), 900); // 「回収完了！」を少し見せてから消す
    };
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("load", onLoad);
      clearTimeout(fallback);
      clearTimeout(finishTimer);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!done) return;
    // 読み込み画面が消えてから、ページの出てくる動きを始める（loading-screen.css）
    const show = setTimeout(() => {
      document.documentElement.dataset.loaded = "true";
    }, 250);
    const id = setTimeout(() => setGone(true), 700);
    return () => {
      clearTimeout(show);
      clearTimeout(id);
    };
  }, [done]);

  if (gone) return null;

  return (
    <div className={`loading-screen ${done ? "is-done" : ""}`} role="status" aria-live="polite">
      {RAIN.map((r, i) => (
        <div
          key={i}
          aria-hidden
          className="loading-rain"
          style={{ left: r.left, "--w": `${r.w}px`, "--dur": `${r.dur}s`, "--delay": `${r.delay}s`, "--spin": `${r.spin}deg` } as React.CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BILL} alt="" />
        </div>
      ))}
      <div className="relative flex flex-col items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BILL} alt="" className="loading-bill" />
        <p className="font-rock text-lg">
          学費を回収中
          <span className="loading-dots" aria-hidden>
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
        {/* 158万円（年間の学費）まで数えたら、色が変わって「回収完了！」 */}
        <p className={`loading-count -mt-2 font-dela text-3xl transition-colors duration-300 ${progress >= 1 ? "loading-complete text-teal" : "text-red"}`}>
          ¥{Math.round(TUITION * progress).toLocaleString()}
        </p>
        {/* 回収の進み具合のバー。先端にお札が乗って進み、158万円で緑に変わる */}
        <div className="-mt-2 flex w-[280px] items-center gap-3">
          <div className={`loading-bar relative h-5 flex-1 rounded-full border-[3px] border-ink bg-white shadow-[3px_3px_0_#1a1a1a] ${progress >= 1 ? "is-full" : ""}`}>
            <div className="loading-bar-fill h-full rounded-full" style={{ width: `${progress * 100}%` }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BILL} alt="" className="loading-bar-bill" style={{ left: `${progress * 100}%` }} />
          </div>
          <span className={`loading-count w-14 text-right font-dela text-lg ${progress >= 1 ? "text-teal" : ""}`}>{Math.floor(progress * 100)}%</span>
        </div>
        <p className={`-mt-1 font-dela text-xl text-teal transition-[opacity,transform] duration-300 ${progress >= 1 ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}>回収完了！</p>
      </div>
    </div>
  );
}
