"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { allNeta, netaHref, thumb, type Neta } from "@/lib/neta";
import "./gacha.css";

type Rarity = "SSR" | "SR" | "R";
type Pull = { neta: Neta; rarity: Rarity };

// SSR は2種類だけ（どれを SSR・SR にするかは仮）
const SSR = ["professor", "talk"];
const SR = ["studio", "learnsum", "relaxsum", "softsum", "gutenberg", "water", "kocha", "toilet", "stairs", "rain"];
const rarityOf = (n: Neta): Rarity => (SSR.includes(n.slug) ? "SSR" : SR.includes(n.slug) ? "SR" : "R");
// Figma の「出やすさ：SSR 1、SR 2、R 4 の重み」
const weight: Record<Rarity, number> = { SSR: 1, SR: 2, R: 4 };
const rarityStyle: Record<Rarity, string> = {
  SSR: "bg-gradient-to-r from-[#ffd52e] via-[#ff8ad8] to-[#7cd8ff]",
  SR: "bg-[#e6e9ef]",
  R: "bg-[#e7c9a5]",
};
const rarityText: Record<Rarity, string> = { SSR: "#ffd52e", SR: "#e6e9ef", R: "#e7c9a5" };
const rank = { SSR: 3, SR: 2, R: 1 };

// 記事ごとのおすすめポイント（Figma にあるもの）。ないときは記事の決めゼリフを使う
const points: Record<string, string> = {
  studio: "一発撮りに失敗しても、スタジオ代は減らない。",
};
const firstSentence = (t: string) => (t.match(/^.*?。/)?.[0] ?? t);
const pointOf = (n: Neta) => points[n.slug] ?? (n.quote || firstSentence(n.lead));

// 重みつきで、ちがうネタを3つ引く
function draw(): Pull[] {
  const pool = allNeta.map((neta) => ({ neta, rarity: rarityOf(neta) }));
  const out: Pull[] = [];
  while (out.length < 3) {
    const total = pool.reduce((sum, p) => sum + weight[p.rarity], 0);
    let r = Math.random() * total;
    const i = pool.findIndex((p) => (r -= weight[p.rarity]) < 0);
    out.push(pool.splice(i, 1)[0]);
  }
  return out.sort((a, b) => rank[b.rarity] - rank[a.rarity]);
}

function share(kind: "x" | "line", pulls: Pull[]) {
  const url = window.location.href;
  const text = `学費回収ガチャで「${pulls[0].neta.title}」（${pulls[0].rarity}）が出た！今日の回収ミッションはこれ。`;
  const href =
    kind === "x"
      ? `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
      : `https://line.me/R/share?text=${encodeURIComponent(`${text} ${url}`)}`;
  window.open(href, "_blank", "noopener");
}

function Badge({ r }: { r: Rarity }) {
  return <span className={`inline-block min-w-[38px] self-start border-2 border-ink px-2 text-center font-dela text-sm ${rarityStyle[r]}`}>{r}</span>;
}

type Phase = "idle" | "turning" | "dropping" | "opening" | "done";

// カプセルの色（レア度ごと）
const capsuleTop: Record<Rarity, string> = {
  SSR: "linear-gradient(135deg, #fff1a8, #f5c542 45%, #d99a1e)",
  SR: "linear-gradient(135deg, #ffffff, #c9d1de 50%, #8e9bb0)",
  R: "#2f80ed",
};

// 角度（度）。画面の座標は下向きが +y なので、時計回りが +
const angleOf = (e: { clientX: number; clientY: number }, el: Element) => {
  const r = el.getBoundingClientRect();
  return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
};

export function Gacha({ machine }: { machine: string }) {
  const [pulls, setPulls] = useState<Pull[] | null>(null);
  const [caps, setCaps] = useState<Pull[] | null>(null);
  const [opened, setOpened] = useState([false, false, false]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [modal, setModal] = useState(false);
  const [knob, setKnob] = useState(0);
  const [knobAnim, setKnobAnim] = useState(true);
  const knobBase = useRef(0);
  const drag = useRef<{ last: number; moved: number } | null>(null);
  const suppressClick = useRef(false);
  const timers = useRef<number[]>([]);

  const speed = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.15 : 1);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms * speed()));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  const busy = phase === "turning" || phase === "dropping";

  // ① つまみを1回転させて ② 中が混ざり ③ カプセルが3つ転がり出る
  const spin = () => {
    if (busy) return;
    const result = draw();
    setModal(false);
    setPulls(null);
    setCaps(result);
    setOpened([false, false, false]);
    knobBase.current += 360;
    setKnobAnim(true);
    setKnob(knobBase.current);
    setPhase("turning");
    later(1100, () => setPhase("dropping"));
    later(1100 + 2 * 350 + 950, () => setPhase("opening"));
  };

  // ④ カプセルを開ける。3つとも開いたら、おすすめを出す
  const open = (i: number) => setOpened((o) => (o[i] ? o : o.map((v, j) => v || j === i)));
  useEffect(() => {
    if (phase !== "opening" || !opened.every(Boolean)) return;
    const id = window.setTimeout(() => {
      setPulls(caps);
      setPhase("done");
      setModal(true);
    }, 900 * speed());
    return () => clearTimeout(id);
  }, [opened, phase, caps]);
  const openAll = () => [0, 1, 2].forEach((i) => later(i * 180, () => open(i)));

  // つまみをドラッグで回す。時計回りに 300° 回したらガチャが回る
  const onKnobDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { last: angleOf(e, e.currentTarget), moved: 0 };
    suppressClick.current = false;
    setKnobAnim(false);
  };
  const onKnobMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = angleOf(e, e.currentTarget);
    let delta = a - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    if (delta <= 0) return;
    d.moved += delta;
    if (d.moved > 8) suppressClick.current = true;
    setKnob(knobBase.current + Math.min(d.moved, 359));
    if (d.moved >= 300) {
      drag.current = null;
      spin();
    }
  };
  const onKnobUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && d.moved > 8) {
      // 回しきらなかったら戻す
      setKnobAnim(true);
      setKnob(knobBase.current);
    }
  };

  const top = pulls?.[0];
  const allOpened = opened.every(Boolean);

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-8 px-4 pb-16 md:flex-row md:items-start">
      <div className="flex flex-col items-center gap-[18px] border-[3px] border-ink bg-white px-2 pt-7 pb-8 shadow-hard md:w-[490px] md:shrink-0 md:px-4">
        <div
          className="gm-machine relative h-[420px] w-[300px]"
          data-phase={phase}
          data-anim={knobAnim ? "1" : "0"}
          style={{ "--knob": `${knob}deg` } as React.CSSProperties}
        >
          <div className="h-full w-full" role="img" aria-label="学費回収ガチャのマシン" dangerouslySetInnerHTML={{ __html: machine }} />
          {/* つまみ（押す・ドラッグで回す） */}
          <button
            type="button"
            aria-label="つまみを回してガチャを回す"
            disabled={busy}
            onClick={() => {
              if (suppressClick.current) {
                suppressClick.current = false;
                return;
              }
              spin();
            }}
            onPointerDown={onKnobDown}
            onPointerMove={onKnobMove}
            onPointerUp={onKnobUp}
            onPointerCancel={onKnobUp}
            className="absolute top-[248px] left-[134px] size-[72px] cursor-grab touch-none rounded-full focus-visible:outline-4 focus-visible:outline-yellow active:cursor-grabbing"
          />
          {(phase === "idle" || phase === "done") && (
            <span aria-hidden className="gm-hint pointer-events-none absolute top-[258px] left-[206px] font-dela text-3xl text-red [-webkit-text-stroke:2px_#fff] [paint-order:stroke_fill]">
              ↻
            </span>
          )}
        </div>

        {/* 出てきたカプセル */}
        <div className="grid w-full max-w-[330px] grid-cols-3 gap-3" aria-live="polite">
          {[0, 1, 2].map((i) => {
            const p = caps?.[i];
            const show = p && phase !== "idle" && phase !== "turning";
            const isOpen = opened[i];
            return (
              <div key={i} className="flex min-h-[80px] flex-col items-center">
                {show && !isOpen && (
                  <div
                    className="gm-capsule"
                    style={{ "--fx": `calc(${1 - i} * (100% + 12px))`, "--fy": "-136px", animationDelay: `${i * 350}ms` } as React.CSSProperties}
                  >
                    <span className={`block rounded-full ${p.rarity === "SSR" ? "gm-ssr" : ""}`}>
                    <button
                      type="button"
                      onClick={() => open(i)}
                      aria-label={`${i + 1}つめのカプセルを開ける`}
                      className={`relative block size-[72px] rounded-full ${phase === "opening" ? "gm-capsule-wait" : ""}`}
                      style={{ animationDelay: `${i * 0.2}s` }}
                    >
                      <span className="gm-top absolute inset-x-0 top-0 h-1/2 rounded-t-full border-[3px] border-b-[1.5px] border-ink" style={{ background: capsuleTop[p.rarity] }}>
                        <span className="absolute top-2 left-3 size-3 rounded-full bg-white/70" />
                      </span>
                      <span className="gm-bottom absolute inset-x-0 bottom-0 h-1/2 rounded-b-full border-[3px] border-t-[1.5px] border-ink bg-white" />
                      <span className="absolute inset-0 grid place-items-center font-dela text-lg text-ink">?</span>
                    </button>
                    </span>
                  </div>
                )}
                {show && isOpen && (
                  <Link href={netaHref(p.neta.slug)} className="gm-reveal group block w-full">
                    <Image src={thumb(p.neta.slug)} alt="" width={300} height={169} className="w-full border-2 border-ink" />
                    <span className="mt-1 flex">
                      <Badge r={p.rarity} />
                    </span>
                    <span className="mt-1 line-clamp-3 block text-[11px] leading-snug font-black group-hover:underline">{p.neta.title}</span>
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {phase === "opening" && !allOpened ? (
          <button type="button" onClick={openAll} className="press h-[60px] border-[3px] border-ink bg-white px-9 text-xl font-black shadow-drop">
            まとめて開ける
          </button>
        ) : (
          <button type="button" onClick={spin} disabled={busy || (phase === "opening" && !allOpened)} className="press h-[60px] border-[3px] border-ink bg-yellow px-11 text-xl font-black shadow-drop disabled:opacity-60">
            {busy ? "回しています…" : phase === "done" ? "もう1回まわす" : "ガチャを回す"}
          </button>
        )}
        <p className="text-center text-sm font-black text-muted">
          {phase === "opening" && !allOpened ? "カプセルを押して開けよう" : "つまみを回すか、ボタンを押してね。1回で3つ出ます。SSRは2種類だけ"}
        </p>
      </div>

      <div className="flex-1">
        <h2 className="font-rock text-[30px]">今日の回収ミッション</h2>
        {!pulls && <p className="mt-3 text-sm font-black text-muted">レバーを回すと、ここに3つのネタが出てきます。SSRは2種類だけ。</p>}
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
        {pulls && (
          <>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button type="button" onClick={spin} className="press h-12 border-[3px] border-ink bg-yellow px-7 text-[15px] font-black shadow-drop">
                もう1回まわす
              </button>
              <button type="button" onClick={() => share("x", pulls)} className="press h-12 border-[3px] border-ink bg-white px-7 text-[15px] font-black shadow-drop">
                結果をXでシェア
              </button>
              <button type="button" onClick={() => share("line", pulls)} className="press h-12 border-[3px] border-ink bg-white px-7 text-[15px] font-black shadow-drop">
                LINEで送る
              </button>
            </div>
            <p className="mt-4 text-xs font-black text-muted">出やすさ：SSR 1、SR 2、R 4 の重みで、ちがうネタが3つ出ます。</p>
          </>
        )}
      </div>

      {modal && top && (
        <div role="dialog" aria-modal="true" aria-label="ガチャの結果" className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[#12183a]/75 p-4" onClick={() => setModal(false)}>
          <div aria-hidden className="sunburst absolute top-1/2 left-1/2 size-[200vmax]" style={{ transform: "translate(-50%, -50%)" }} />
          <div className="modal-in relative max-h-[90dvh] w-full max-w-[556px] overflow-y-auto border-[3px] border-ink bg-white px-5 pt-6 pb-5 shadow-[14px_14px_0_#1a1a1a]" onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="閉じる" onClick={() => setModal(false)} className="absolute top-3 right-3 grid size-11 place-items-center font-inter text-2xl leading-none font-bold">
              ✕
            </button>
            <p
              style={{ color: rarityText[top.rarity] }}
              className={`text-center font-dela text-[40px] [-webkit-text-stroke:3px_#1a1a1a] [paint-order:stroke_fill] [text-shadow:0_4px_0_#1a1a1a] ${top.rarity === "SSR" ? "rarity-shine" : ""}`}
            >
              {top.rarity} 当たり！
            </p>
            <p className="text-center font-rock text-[22px]">今日のおすすめネタは…</p>
            <Image src={thumb(top.neta.slug)} alt={top.neta.title} width={760} height={428} className="mt-3 w-full border-[3px] border-ink" />
            <p className="mt-3 text-center text-[21px] font-black">{top.neta.title}</p>
            <div className="mt-3 border-2 border-ink bg-[#fff6d6] px-4 py-2.5 text-center">
              <p className="text-xs font-black text-red">おすすめポイント</p>
              <p className="text-[15px] font-bold">{pointOf(top.neta)}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href={netaHref(top.neta.slug)} className="press grid h-[54px] place-items-center border-[3px] border-ink bg-yellow font-rock text-base shadow-drop md:text-xl">
                この記事を読む
              </Link>
              <button type="button" onClick={spin} className="press h-[54px] border-[3px] border-ink bg-white font-rock text-base shadow-drop md:text-xl">
                もう1回まわす
              </button>
            </div>
            <p className="mt-4 text-center text-xs font-black text-muted">ほかに出たネタ</p>
            <div className="mt-2 flex flex-col gap-2">
              {pulls!.slice(1).map((p) => (
                <Link key={p.neta.slug} href={netaHref(p.neta.slug)} className="flex items-center gap-2 border-2 border-line bg-white px-2.5 py-[7px] text-[13px] font-black hover:bg-paper">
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
