"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { netaHref, thumbMd, type Neta } from "@/lib/neta";

type Props = {
  popular: Neta[];
  hall: Neta[];
};

function Arrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "前へ" : "次へ"}
      className="absolute top-1/2 z-10 hidden size-[46px] -translate-y-1/2 place-items-center rounded-full bg-black/35 transition hover:scale-110 hover:bg-black/55 md:grid"
      style={dir === "prev" ? { left: -58 } : { right: -58 }}
    >
      <svg width="12" height="20" viewBox="0 0 12 20" fill="none">
        <path d={dir === "prev" ? "M10 2 2 10l8 8" : "M2 2l8 8-8 8"} stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

// 「いま人気のネタ」「殿堂入りのネタ」のタブとカルーセル。
// 1枚ずつ横に送り、最後まで行ったら最初に戻る。丸は今いちばん左にあるネタを表す
export function Popular({ popular, hall }: Props) {
  const [tab, setTab] = useState<"popular" | "hall">("popular");
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const items = tab === "popular" ? popular : hall;
  const n = items.length;
  const page = ((index % n) + n) % n;

  // カード1枚ぶんの幅（カードの幅＋すきま）を測る
  useEffect(() => {
    const measure = () => {
      const el = track.current;
      const [a, b] = [el?.children[0] as HTMLElement | undefined, el?.children[1] as HTMLElement | undefined];
      if (a && b) setStep(b.offsetLeft - a.offsetLeft);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tab]);

  const go = useCallback(
    (to: number) => {
      if (to < 0) {
        // 先頭より前：同じ並びの2周目に瞬間移動してから、1枚戻す
        setAnimate(false);
        setIndex(n);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          setAnimate(true);
          setIndex(n - 1);
        }));
        return;
      }
      if (to > n) {
        // 2周目の途中から先へ：速く押し続けると動きの終わりを待てないので、1周目の同じ位置に瞬間移動してから1枚送る
        setAnimate(false);
        setIndex(to - 1 - n);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          setAnimate(true);
          setIndex(to - n);
        }));
        return;
      }
      setAnimate(true);
      setIndex(to);
    },
    [n],
  );

  // 2周目に入ったら、動きが終わったところで1周目の同じ位置に瞬間移動する
  const onTransitionEnd = () => {
    if (index >= n) {
      setAnimate(false);
      setIndex(index - n);
    }
  };

  // 自動で送る。マウスを乗せている間は止める
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => go(index + 1), 4500);
    return () => clearInterval(id);
  }, [paused, index, go]);

  const tabs = [
    { key: "popular" as const, label: "いま人気のネタ", icon: "/images/medal.svg" },
    { key: "hall" as const, label: "殿堂入りのネタ", icon: "/images/trophy.svg" },
  ];

  return (
    <section className="relative isolate overflow-hidden border-y-4 border-ink bg-sky px-4 pt-5 pb-6 md:px-20 md:pt-6">
      {/* 背景：SFC のキャンパスをイラストにしたもの（ようへいが用意した写真を Codex CLI で描き直した）。カードと字が読めるよう、少し暗くする */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/popular-bg.webp" alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_60%]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/10 via-transparent to-black/25" />
      <div role="tablist" className="flex justify-center gap-3.5 md:gap-10">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => {
              setTab(t.key);
              setAnimate(false);
              setIndex(0);
            }}
            className="group flex flex-col gap-2"
          >
            <span className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.icon} alt="" className="hidden size-9 transition-transform group-hover:-rotate-12 md:block" />
              <span
                className={`font-rock text-xl [-webkit-text-stroke:5px_#1a1a1a] [paint-order:stroke_fill] [text-shadow:0_4px_0_#1a1a1a] md:text-[30px] ${tab === t.key ? "text-yellow" : "text-[#e9eef3]"}`}
              >
                {t.label}
              </span>
            </span>
            <span className={`h-[5px] rounded-[3px] transition-colors ${tab === t.key ? "bg-red" : "bg-white/55"}`} />
          </button>
        ))}
      </div>

      <div
        className="relative mx-auto mt-[22px] max-w-[1120px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <Arrow dir="prev" onClick={() => go(index - 1)} />
        <div className="overflow-hidden pb-3">
          <div
            ref={track}
            key={tab}
            onTransitionEnd={onTransitionEnd}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
              touchX.current = null;
            }}
            className={`flex gap-4 md:gap-8 ${animate ? "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" : ""}`}
            style={{ transform: `translateX(${-index * step}px)` }}
          >
            {[...items, ...items].map((item, i) => (
              <Link
                key={`${item.slug}-${i}`}
                href={netaHref(item.slug)}
                aria-hidden={i >= n ? true : undefined}
                tabIndex={i >= n ? -1 : undefined}
                style={{ animationDelay: `${(i % n) * 80}ms` }}
                className="group animate-fade-up w-[300px] shrink-0 shadow-[0_6px_0_rgba(0,0,0,0.25)] transition-transform hover:-translate-y-1.5 md:w-[352px]"
              >
                <div className="overflow-hidden">
                  <Image src={thumbMd(item.slug)} alt="" width={760} height={428} className="aspect-[352/198] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <p className="h-[88px] bg-red px-[18px] py-3.5 text-[17px] leading-normal font-black text-white">{item.title}</p>
              </Link>
            ))}
          </div>
        </div>
        <Arrow dir="next" onClick={() => go(index + 1)} />
      </div>

      <div className="mt-2 flex justify-center">
        {items.map((item, i) => (
          <button
            key={item.slug}
            type="button"
            aria-label={`${i + 1}番目へ`}
            aria-current={i === page ? true : undefined}
            onClick={() => go(i)}
            className="grid size-11 place-items-center md:size-[23px]"
          >
            <span className={`block size-[13px] rounded-full border-2 border-ink transition-[background-color,transform] duration-300 ${i === page ? "scale-125 bg-ink" : "bg-white hover:scale-110"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
