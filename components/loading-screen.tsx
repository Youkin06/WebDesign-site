"use client";

import { useEffect, useState } from "react";
import { preload } from "react-dom";
import "./loading-screen.css";

// 最初にサイトを開いたときだけ、読み込みが終わるまで福沢諭吉像を回して見せる。
// 像は tools/statue で作った3Dモデルを1周24コマに書き出したもの（3Dのライブラリは読み込まない）
const MIN_SHOW_MS = 900;
const MAX_SHOW_MS = 8000;

export function LoadingScreen() {
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  preload("/images/loader/statue.webp", { as: "image", fetchPriority: "high" });

  useEffect(() => {
    const finish = () => {
      const wait = Math.max(0, MIN_SHOW_MS - performance.now());
      setTimeout(() => setDone(true), wait);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });
    const fallback = setTimeout(() => setDone(true), MAX_SHOW_MS);
    return () => {
      window.removeEventListener("load", finish);
      clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    if (!done) return;
    // 読み込み画面が消えてから、ページの出てくる動きを始める（loading-screen.css）
    document.documentElement.dataset.loaded = "true";
    const id = setTimeout(() => setGone(true), 600);
    return () => clearTimeout(id);
  }, [done]);

  if (gone) return null;

  return (
    <div className={`loading-screen ${done ? "is-done" : ""}`} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div>
          <div className="loading-statue" aria-hidden />
          <div className="loading-shadow" aria-hidden />
        </div>
        <p className="font-rock text-lg">
          学費を回収中
          <span className="loading-dots" aria-hidden>
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
      </div>
    </div>
  );
}
