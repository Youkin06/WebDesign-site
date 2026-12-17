"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { PER_DAY } from "@/lib/neta";
import "./loading-screen.css";

// 最初にサイトを開いたときだけ、読み込みが終わるまで出す画面。
// 一万円札風のイラストがひらひら降ってきて、1日分の学費（約4,332円）を回収するまで数えあがる
const MIN_SHOW_MS = 1200;
const MAX_SHOW_MS = 8000;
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
  const [yen, setYen] = useState(0);
  const doneRef = useRef(false);
  preload(BILL, { as: "image", fetchPriority: "high" });

  useEffect(() => {
    const finish = () => {
      const wait = Math.max(0, MIN_SHOW_MS - performance.now());
      setTimeout(() => {
        doneRef.current = true;
        setDone(true);
      }, wait);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });
    const fallback = setTimeout(() => {
      doneRef.current = true;
      setDone(true);
    }, MAX_SHOW_MS);

    // 回収した学費の表示：読み込み中は 9 割まで少しずつ、終わったら一気に 1 日分まで
    let raf = 0;
    let shown = 0;
    const tick = () => {
      const target = doneRef.current ? PER_DAY : PER_DAY * 0.9;
      shown += (target - shown) * (doneRef.current ? 0.25 : 0.04);
      setYen(Math.round(shown));
      if (!doneRef.current || PER_DAY - shown > 1) raf = requestAnimationFrame(tick);
      else setYen(Math.round(PER_DAY));
    };
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("load", finish);
      clearTimeout(fallback);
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
        <p className="loading-count -mt-2 font-dela text-3xl text-red">¥{yen.toLocaleString()}</p>
      </div>
    </div>
  );
}
