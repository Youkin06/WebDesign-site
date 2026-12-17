"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LikeCount } from "@/components/like";
import { allNeta, categories, netaHref, noLabel, thumbMd, type CategoryKey, type Neta } from "@/lib/neta";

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

  const list = useMemo(() => allNeta.filter((n) => (cat === "all" || n.category === cat) && matches(n, q)), [cat, q]);

  return (
    <div className="mx-auto max-w-[1152px] px-4 pb-16">
      <div className="flex flex-wrap justify-center gap-2.5">
        {(["all", ...keys] as const).map((k) => {
          const active = cat === k;
          const count = k === "all" ? allNeta.length : allNeta.filter((n) => n.category === k).length;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setCat(k)}
              className={`press flex min-h-11 items-center gap-2 border-2 border-ink px-4 text-[13px] font-black ${active ? "bg-ink text-white" : "bg-white"}`}
            >
              {k !== "all" && <span className="size-2.5 border border-ink" style={{ background: categories[k].color }} />}
              {k === "all" ? "すべて" : categories[k].short} {count}
            </button>
          );
        })}
      </div>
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
          const c = categories[n.category];
          return (
            <li key={n.slug} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 12) * 50}ms` }}>
              <Link href={netaHref(n.slug)} className="group block">
                <div className="overflow-hidden rounded-md">
                  <Image src={thumbMd(n.slug)} alt="" width={760} height={428} className="aspect-[357/200] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="mt-3 flex gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full text-xs font-black text-white" style={{ background: c.color }}>
                    {c.short[0]}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] leading-snug font-black group-hover:text-red">{n.title}</p>
                    <p className="mt-1 text-xs font-bold text-subtle">
                      {n.author}・{noLabel(n.no)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {n.tags.map((t) => (
                        <span key={t.label} className="rounded-full border-[1.5px] bg-white px-2 py-px text-[11px] font-black" style={{ borderColor: t.color, color: t.color }}>
                          #{t.label}
                        </span>
                      ))}
                      <LikeCount slug={n.slug} />
                    </div>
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
