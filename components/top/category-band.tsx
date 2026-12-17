"use client";

import Link from "next/link";
import { useRef } from "react";
import { Reveal } from "@/components/reveal";
import { categories, type CategoryKey } from "@/lib/neta";

type Props = {
  counts: { key: CategoryKey; count: number }[];
};

function Arrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "前のカテゴリ" : "次のカテゴリ"}
      className={`absolute top-1/2 z-10 hidden size-[46px] -translate-y-1/2 place-items-center rounded-full bg-black/35 transition hover:scale-110 hover:bg-black/55 md:grid ${dir === "prev" ? "left-5" : "right-5"}`}
    >
      <svg width="12" height="20" viewBox="0 0 12 20" fill="none">
        <path d={dir === "prev" ? "M10 2 2 10l8 8" : "M2 2l8 8-8 8"} stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

// カテゴリの帯。左右の矢印でカード1枚ぶんずつ動く
export function CategoryBand({ counts }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const move = (d: number) => track.current?.scrollBy({ left: d * 284, behavior: "smooth" });

  return (
    <section className="rainbow-band relative border-b-4 border-ink py-2 md:py-[18px]">
      <Arrow dir="prev" onClick={() => move(-1)} />
      <div ref={track} className="mx-auto flex max-w-[1152px] snap-x gap-4 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
        {counts.map(({ key, count }, i) => {
          const c = categories[key];
          return (
            <Reveal key={key} delay={i * 60} className="shrink-0 snap-start">
              <Link
                href={`/neta/?cat=${key}`}
                className="group relative block h-[121px] w-[272px] overflow-hidden border-2 border-ink transition-transform hover:-translate-y-1 hover:rotate-[-1deg]"
                style={{ background: c.color }}
              >
                <span className="absolute top-1.5 left-2.5 rounded-[3px] bg-ink px-1.5 text-[11px] font-black text-white">{count}本</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/illust/${c.illust}.svg`} alt="" className="absolute -top-2 right-0 size-[131px] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />
                <span aria-hidden className="pointer-events-none absolute inset-0 z-10 border-4 border-white" />
                <span className="absolute bottom-2 left-3 font-rock text-[19px] text-white [-webkit-text-stroke:4px_#1a1a1a] [paint-order:stroke_fill]">{c.label}</span>
              </Link>
            </Reveal>
          );
        })}
      </div>
      <Arrow dir="next" onClick={() => move(1)} />
    </section>
  );
}
