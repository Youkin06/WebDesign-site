"use client";

import { useEffect, useRef, useState } from "react";
import { NetaCard } from "@/components/neta-card";
import { allNeta } from "@/lib/neta";

type Place = { key: string; label: string; onMap: boolean };

const places: Place[] = [
  { key: "tau", label: "τ タウ館", onMap: true },
  { key: "gamma", label: "Γ ガンマ館（体育館）", onMap: true },
  { key: "mu", label: "Μ ミュー館（メディアセンター）", onMap: true },
  { key: "eta", label: "Η イータヴィレッジ（ソルト・ハウス）", onMap: true },
  { key: "lambda", label: "Λ ラムダ館", onMap: true },
  { key: "health", label: "保健管理センター", onMap: false },
  { key: "studio", label: "工房・スタジオ", onMap: false },
  { key: "campus", label: "キャンパス各所", onMap: false },
  { key: "anywhere", label: "どこでも（オンライン・申請）", onMap: false },
];

// 番号一覧（Figma の順）。key があるものはネタのある建物
const numbered: { label: string; key?: string }[] = [
  { label: "Δ デルタ館" },
  { label: "τ タウ館", key: "tau" },
  { label: "Ψ サイ館" },
  { label: "クラブハウス棟" },
  { label: "Φ フィー館" },
  { label: "大学グラウンド" },
  { label: "Σ シグマ館" },
  { label: "κ カッパ館" },
  { label: "ι イオタ館" },
  { label: "ε エプシロン館" },
  { label: "ο オミクロン館" },
  { label: "Λ ラムダ館", key: "lambda" },
  { label: "Γ ガンマ館（体育館）", key: "gamma" },
  { label: "Μ ミュー館（メディアセンター）", key: "mu" },
  { label: "Θ シータ館" },
  { label: "Η イータヴィレッジ（ソルト・ハウス）", key: "eta" },
  { label: "学生ラウンジ" },
  { label: "ガリバー池（鴨池）" },
  { label: "Ω オメガ館" },
  { label: "Α アルファ館" },
  { label: "バス停（慶応大学本館前）" },
  { label: "β ベータヴィレッジ" },
  { label: "Ζ ゼータ館" },
  { label: "ν ニュー棟" },
];

const countOf = (key: string) => allNeta.filter((n) => n.place === key).length;

export function CampusMap({ svg }: { svg: string }) {
  const [selected, setSelected] = useState("gamma");
  const mapRef = useRef<HTMLDivElement>(null);
  const place = places.find((p) => p.key === selected)!;
  const list = allNeta.filter((n) => n.place === selected);

  // 地図の建物を押せるようにする
  useEffect(() => {
    const root = mapRef.current;
    if (!root) return;
    const cleanups: (() => void)[] = [];
    for (const p of places.filter((x) => x.onMap)) {
      const el = root.querySelector<SVGGElement>(`[id="建物/${p.key}"]`);
      if (!el) continue;
      el.classList.add("map-building");
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", `${p.label}のネタを見る`);
      const pick = () => setSelected(p.key);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
      };
      el.addEventListener("click", pick);
      el.addEventListener("keydown", onKey);
      cleanups.push(() => {
        el.removeEventListener("click", pick);
        el.removeEventListener("keydown", onKey);
      });
    }
    return () => cleanups.forEach((f) => f());
  }, []);

  // 選んだ建物に印を付ける
  useEffect(() => {
    const root = mapRef.current;
    if (!root) return;
    root.querySelectorAll(".map-building").forEach((el) => {
      el.classList.toggle("is-selected", el.id === `建物/${selected}`);
    });
  }, [selected]);

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-[22px] px-4 pb-16 md:flex-row md:items-start">
      <style>{`
        .map-building { cursor: pointer; transition: transform .25s cubic-bezier(.34,1.56,.64,1), filter .25s; transform-box: fill-box; transform-origin: 50% 100%; outline: none; }
        .map-building:hover, .map-building:focus-visible { transform: translateY(-6px); filter: brightness(1.08) drop-shadow(0 6px 0 rgba(0,0,0,.25)); }
        .map-building.is-selected { filter: brightness(1.05) drop-shadow(0 0 6px #ffd52e) drop-shadow(0 6px 0 rgba(0,0,0,.25)); animation: building-bob 1.4s ease-in-out infinite; }
        @keyframes building-bob { 0%,100% { transform: translateY(-4px); } 50% { transform: translateY(-10px); } }
        @media (prefers-reduced-motion: reduce) { .map-building.is-selected { animation: none; } }
        .map-svg svg { width: 100%; height: auto; display: block; }
      `}</style>

      <div className="flex min-w-0 flex-col gap-3.5 md:w-[672px] md:shrink-0">
        <div ref={mapRef} className="map-svg border-[3px] border-ink bg-white shadow-hard" dangerouslySetInnerHTML={{ __html: svg }} />

        <div className="flex flex-wrap gap-2">
          {places.map((p) => {
            const active = p.key === selected;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setSelected(p.key)}
                aria-pressed={active}
                className={`press min-h-10 border-2 border-ink px-3 text-[13px] font-black ${active ? "bg-ink text-white" : "bg-white"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <ol className="grid grid-cols-1 gap-2 border-[3px] border-ink bg-[#0f1f45] p-3.5 sm:grid-cols-2 md:grid-cols-3">
          {numbered.map((b, i) => {
            const count = b.key ? countOf(b.key) : 0;
            const active = b.key === selected;
            const inner = (
              <>
                <span className="grid size-[22px] shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-xs text-ink">{i + 1}</span>
                <span className={active ? "text-ink" : count ? "text-yellow" : "text-white"}>
                  {b.label}
                  {count > 0 && ` ★${count}`}
                </span>
              </>
            );
            return (
              <li key={b.label}>
                {b.key ? (
                  <button
                    type="button"
                    onClick={() => setSelected(b.key!)}
                    className={`flex w-full items-center gap-2 px-1.5 py-[3px] text-left text-[13px] font-bold transition-colors hover:bg-white/15 ${active ? "bg-white" : ""}`}
                  >
                    {inner}
                  </button>
                ) : (
                  <span className="flex items-center gap-2 px-1.5 py-[3px] text-[13px] font-bold">{inner}</span>
                )}
              </li>
            );
          })}
        </ol>

        <p className="text-xs font-bold text-muted">
          建物を押すと、右の欄にその場所のネタが出ます。地図にない場所（メディアセンターなど）のネタは上のボタンから見られます。
        </p>
      </div>

      <section aria-live="polite" className="flex-1 border-[3px] border-ink bg-white p-[18px] md:w-[426px] md:flex-none">
        <h2 className="font-rock text-[26px] leading-snug">{place.label}</h2>
        <p className="mt-1 text-[13px] font-bold text-muted">この建物で使えるネタ {list.length}本</p>
        <div key={selected} className="mt-3 grid grid-cols-2 gap-3.5">
          {list.map((n, i) => (
            <div key={n.slug} className="animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
              <NetaCard neta={n} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
