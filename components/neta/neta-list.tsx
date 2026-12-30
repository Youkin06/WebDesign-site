"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LikeCount } from "@/components/like";
import { allNeta, categories, netaHref, thumbMd, type CategoryKey, type Neta } from "@/lib/neta";

const keys = Object.keys(categories) as CategoryKey[];

function matches(n: Neta, q: string) {
  if (!q) return true;
  const words = q.replace(/[#＃]/g, "").toLowerCase().split(/[\s　、,]+/).filter(Boolean);
  const hay = [n.title, categories[n.category].label, ...n.tags.map((t) => t.label), n.lead, n.quote].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

// URL の ?q= と ?cat= を読んで一覧に渡す
export function NetaListFromParams() {
  const params = useSearchParams();
  return <NetaList key={params.toString()} q={params.get("q") ?? ""} initial={params.get("cat")} />;
}

// 記事一覧：カテゴリのボタンと検索で絞り込む。HTML にはまず全件を書き出す
export function NetaList({ q = "", initial = null }: { q?: string; initial?: string | null }) {
  const [cat, setCat] = useState<CategoryKey | "all">(initial && initial in categories ? (initial as CategoryKey) : "all");

  const navRef = useRef<HTMLElement>(null);
  const firstRef = useRef(true);

  // スマホで目次を横に流しているとき、選んでいるボタンが見える位置まで目次だけを送る
  useEffect(() => {
    const nav = navRef.current;
    const btn = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const first = firstRef.current;
    firstRef.current = false;
    if (!nav || !btn || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2, behavior: first ? "auto" : "smooth" });
  }, [cat]);

  const list = useMemo(() => allNeta.filter((n) => (cat === "all" || n.category === cat) && matches(n, q)), [cat, q]);

  return (
    <div className="mx-auto max-w-[1152px] px-4 pb-16">
      {/* カテゴリの目次：ステッカー風のボタン。スマホでは目次だけ横に流す */}
      <nav ref={navRef} aria-label="カテゴリで絞り込む" className="relative -mx-4 overflow-x-auto [scrollbar-width:none] md:mx-0 md:overflow-visible [&::-webkit-scrollbar]:hidden">
        <ul className="flex w-max gap-3 px-4 pt-2 pb-4 md:mx-auto md:w-auto md:max-w-[680px] md:flex-wrap md:justify-center md:gap-2 md:px-0">
          {(["all", ...keys] as const).map((k, i) => {
            const active = cat === k;
            const color = k === "all" ? "var(--color-red)" : categories[k].color;
            const count = k === "all" ? allNeta.length : allNeta.filter((n) => n.category === k).length;
            const tilt = i % 2 === 0 ? "-rotate-2" : "rotate-2";
            return (
              <li key={k} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCat(k)}
                  style={active ? { background: color } : undefined}
                  className={`press flex min-h-12 items-stretch overflow-hidden rounded-full border-[3px] border-ink font-rock text-[15px] md:text-base ${
                    active ? `${tilt} shadow-hard-sm` : "bg-white shadow-[0_3px_0_0_var(--color-ink)] hover:shadow-hard-sm"
                  }`}
                >
                  <span
                    className={`flex items-center gap-2 py-1 pr-3 pl-4 whitespace-nowrap lg:pr-2 lg:pl-3 ${active ? "text-white [-webkit-text-stroke:3px_var(--color-ink)] [paint-order:stroke_fill]" : ""}`}
                  >
                    <span aria-hidden className={`size-3 shrink-0 rounded-full border-2 border-ink ${active ? "bg-white" : ""}`} style={active ? undefined : { background: color }} />
                    {k === "all" ? "すべて" : categories[k].short}
                  </span>
                  <span
                    className={`flex min-w-10 items-center justify-center border-l-[3px] border-ink px-2 font-dela text-base md:text-[17px] ${active ? "bg-white" : ""}`}
                    style={active ? undefined : { background: `color-mix(in srgb, ${color} 22%, white)` }}
                  >
                    {count}
                    <span className="sr-only">本</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      {q && (
        <p className="mt-6 text-center font-black">
          「{q}」の検索結果：{list.length}本
          <Link href="/neta/" className="ml-3 text-sm text-red underline">
            検索をやめる
          </Link>
        </p>
      )}
      <ul key={cat + q} className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-3">
        {list.map((n, i) => {
          return (
            <li key={n.slug} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 12) * 50}ms` }}>
              <Link href={netaHref(n.slug)} className="group block">
                <div className="overflow-hidden">
                  <Image src={thumbMd(n.slug)} alt="" width={760} height={428} className="aspect-[357/200] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="mt-3">
                  <p className="text-[15px] leading-snug font-black group-hover:text-red">{n.title}</p>
                  <div className="mt-1.5">
                    <LikeCount slug={n.slug} />
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="mt-10 text-center font-black text-muted">見つかりませんでした。ほかのことばで探してみてください。</p>}
    </div>
  );
}
