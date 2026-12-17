"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { allNeta, netaHref, thumb, type Neta } from "@/lib/neta";
import "./gacha.css";

type Rarity = "SSR" | "SR" | "R";
type Pull = { neta: Neta; rarity: Rarity };

// SSR は2種類だけ
const SSR = ["professor", "talk"];
const rarityOf = (n: Neta): Rarity => (SSR.includes(n.slug) ? "SSR" : n.category === "full" || n.slug.endsWith("sum") ? "SR" : "R");
const rarityStyle: Record<Rarity, string> = {
  SSR: "bg-gradient-to-r from-[#ffd52e] via-[#ff8ad8] to-[#7cd8ff]",
  SR: "bg-[#c9d6ea]",
  R: "bg-[#e7c9a5]",
};
const rank = { SSR: 3, SR: 2, R: 1 };

function draw(): Pull[] {
  const pool = [...allNeta];
  const out: Pull[] = [];
  while (out.length < 3) {
    const n = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const r = rarityOf(n);
    // SSR は出にくくする
    if (r === "SSR" && Math.random() > 0.35) {
      pool.push(n);
      continue;
    }
    out.push({ neta: n, rarity: r });
  }
  return out.sort((a, b) => rank[b.rarity] - rank[a.rarity]);
}

function Badge({ r }: { r: Rarity }) {
  return <span className={`inline-block min-w-[38px] border-2 border-ink px-2 text-center font-dela text-sm ${rarityStyle[r]}`}>{r}</span>;
}

export function Gacha() {
  const [pulls, setPulls] = useState<Pull[] | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [modal, setModal] = useState(false);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  const spin = () => {
    if (spinning) return;
    setModal(false);
    setSpinning(true);
    const result = draw();
    setTimeout(() => {
      setPulls(result);
      setSpinning(false);
      setModal(true);
    }, 1300);
  };

  const top = pulls?.[0];

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-8 px-4 pb-16 md:flex-row md:items-start">
      <div className="flex flex-col items-center gap-[18px] border-[3px] border-ink bg-white px-4 pt-7 pb-10 shadow-hard md:w-[490px] md:shrink-0">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/gacha-machine.svg" alt="学費回収ガチャのマシン" className={`h-[420px] ${spinning ? "machine-shake" : ""}`} />
          {spinning && <span className="capsule-drop absolute top-[66%] left-1/2 size-12 rounded-full border-[3px] border-ink bg-[linear-gradient(180deg,#ffd52e_50%,#fff_50%)]" />}
        </div>
        <button type="button" onClick={spin} disabled={spinning} className="press h-[60px] border-[3px] border-ink bg-yellow px-11 text-xl font-black shadow-drop disabled:opacity-60">
          {spinning ? "回しています…" : "ガチャを回す"}
        </button>
        <p className="text-sm font-black text-muted">1回で3つ出ます。SSRは2種類だけ</p>
      </div>

      <div className="flex-1">
        <h2 className="font-rock text-[30px]">今日の回収ミッション</h2>
        <p className="mt-3 text-sm font-black text-muted">レバーを回すと、ここに3つのネタが出てきます。SSRは2種類だけ。</p>
        <div className="mt-4 flex flex-col gap-3">
          {pulls ? (
            pulls.map((p, i) => (
              <Link
                key={p.neta.slug + i}
                href={netaHref(p.neta.slug)}
                style={{ animationDelay: `${i * 120}ms` }}
                className="group flex animate-fade-up items-center gap-3.5 border-[3px] border-ink bg-white p-2.5 transition-transform hover:-translate-y-1"
              >
                <Image src={thumb(p.neta.slug)} alt="" width={300} height={169} className="w-[150px] shrink-0 border-2 border-ink" />
                <span className="flex flex-col gap-1.5">
                  <Badge r={p.rarity} />
                  <span className="text-[15px] font-black group-hover:underline">{p.neta.title}</span>
                </span>
              </Link>
            ))
          ) : (
            <div className="flex items-center gap-3.5 border-[3px] border-[#8a807e] bg-[#f4efee] p-2.5">
              <span className="h-[84px] w-[150px] border-2 border-[#8a807e] bg-[#e5e1e0]" />
              <span className="flex flex-col gap-1.5">
                <span className="w-16 border-2 border-[#8a807e] bg-[#e7c9a5] text-center font-black text-[#8a807e]">???</span>
                <span className="font-black text-[#8a807e]">まだ回していません</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {modal && top && (
        <div role="dialog" aria-modal="true" aria-label="ガチャの結果" className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[#12183a]/75 p-4" onClick={() => setModal(false)}>
          <div aria-hidden className="sunburst absolute top-1/2 left-1/2 size-[200vmax]" style={{ transform: "translate(-50%, -50%)" }} />
          <div className="modal-in relative max-h-[90dvh] w-full max-w-[556px] overflow-y-auto border-[3px] border-ink bg-white px-5 pt-6 pb-5 shadow-[14px_14px_0_#1a1a1a]" onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="閉じる" onClick={() => setModal(false)} className="absolute top-3 right-3 grid size-11 place-items-center text-3xl leading-none">
              ×
            </button>
            <p className={`text-center font-dela text-[40px] text-white [-webkit-text-stroke:6px_#1a1a1a] [paint-order:stroke_fill] [text-shadow:3px_4px_0_#1a1a1a] ${top.rarity === "SSR" ? "rarity-shine" : ""}`}>
              {top.rarity}当たり！
            </p>
            <p className="text-center text-xl font-black">今日のおすすめネタは…</p>
            <Image src={thumb(top.neta.slug)} alt={top.neta.title} width={760} height={428} className="mt-3 w-full border-[3px] border-ink" />
            <p className="mt-3 text-center text-xl font-black">{top.neta.title}</p>
            <div className="mt-3 border-[3px] border-ink bg-note px-4 py-2 text-center">
              <p className="text-xs font-black text-red">おすすめポイント</p>
              <p className="font-black">{top.neta.quote || top.neta.lead}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href={netaHref(top.neta.slug)} className="press grid h-[54px] place-items-center border-[3px] border-ink bg-yellow text-lg font-black">
                この記事を読む
              </Link>
              <button type="button" onClick={spin} className="press h-[54px] border-[3px] border-ink bg-white text-lg font-black">
                もう1回まわす
              </button>
            </div>
            <p className="mt-4 text-center text-xs font-black text-muted">ほかに出たネタ</p>
            <div className="mt-2 flex flex-col gap-2">
              {pulls!.slice(1).map((p) => (
                <Link key={p.neta.slug} href={netaHref(p.neta.slug)} className="flex items-center gap-2.5 border-2 border-line px-3 py-2 text-sm font-black hover:bg-paper">
                  <Badge r={p.rarity} />
                  {p.neta.title}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
