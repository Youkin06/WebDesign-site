"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { netaHref, thumb, type Neta } from "@/lib/neta";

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

// 「いま人気のネタ」「殿堂入りのネタ」のタブとカルーセル
export function Popular({ popular, hall }: Props) {
  const [tab, setTab] = useState<"popular" | "hall">("popular");
  const [page, setPage] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const items = tab === "popular" ? popular : hall;

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = (i + items.length) % items.length;
    const card = el.children[n] as HTMLElement | undefined;
    el.scrollTo({ left: card ? card.offsetLeft - el.offsetLeft : 0, behavior: "smooth" });
    setPage(n);
  };

  const tabs = [
    { key: "popular" as const, label: "いま人気のネタ", icon: "/images/medal.svg" },
    { key: "hall" as const, label: "殿堂入りのネタ", icon: "/images/trophy.svg" },
  ];

  return (
    <section className="border-y-4 border-ink bg-gradient-to-b from-sky to-[#7db8e8] px-4 pt-5 pb-6 md:px-20 md:pt-6">
      <div role="tablist" className="flex justify-center gap-3.5 md:gap-10">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => {
              setTab(t.key);
              setPage(0);
              track.current?.scrollTo({ left: 0 });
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

      <div className="relative mx-auto mt-[22px] max-w-[1120px]">
        <Arrow dir="prev" onClick={() => go(page - 1)} />
        <div
          ref={track}
          key={tab}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none] md:gap-8"
        >
          {items.map((n, i) => (
            <Link
              key={n.slug}
              href={netaHref(n.slug)}
              style={{ animationDelay: `${i * 80}ms` }}
              className="group animate-fade-up w-[300px] shrink-0 snap-start shadow-[0_6px_0_rgba(0,0,0,0.25)] transition-transform hover:-translate-y-1.5 md:w-[352px]"
            >
              <div className="overflow-hidden">
                <Image src={thumb(n.slug)} alt="" width={760} height={428} className="aspect-[352/198] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <p className="h-[88px] bg-red px-[18px] py-3.5 text-[17px] leading-normal font-black text-white">{n.title}</p>
            </Link>
          ))}
        </div>
        <Arrow dir="next" onClick={() => go(page + 1)} />
      </div>

      <div className="mt-3 flex justify-center gap-2.5">
        {items.map((n, i) => (
          <button
            key={n.slug}
            type="button"
            aria-label={`${i + 1}番目へ`}
            onClick={() => go(i)}
            className={`size-[13px] rounded-full border-2 border-ink transition-colors ${i === page ? "bg-ink" : "bg-white"}`}
          />
        ))}
      </div>
    </section>
  );
}
