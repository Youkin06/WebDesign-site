"use client";

import { useRef, useState } from "react";
import { NetaCard } from "@/components/neta-card";
import { Campus3D, type MapControl } from "@/components/map/campus-3d";
import { allNeta } from "@/lib/neta";
import { countOf, places } from "@/lib/places";

// 番号一覧（Figma の順）。key があるものはネタのある建物、anchor は 3D の地図での位置（OSM の建物名）
const numbered: { label: string; key?: string; anchor?: string }[] = [
  { label: "Δ デルタ館", anchor: "Δ館" },
  { label: "τ タウ館", key: "tau", anchor: "τ館" },
  { label: "Ψ サイ館", anchor: "Ψ館" },
  { label: "クラブハウス棟" },
  { label: "Φ フィー館", anchor: "Φ館" },
  { label: "大学グラウンド" },
  { label: "Σ シグマ館", anchor: "Σ館" },
  { label: "κ カッパ館", anchor: "κ館" },
  { label: "ι イオタ館", anchor: "ι館" },
  { label: "ε エプシロン館", anchor: "ε館" },
  { label: "ο オミクロン館", anchor: "ο館" },
  { label: "Λ ラムダ館", key: "lambda", anchor: "λ館" },
  { label: "Γ ガンマ館（体育館）", key: "gamma", anchor: "Γ館" },
  { label: "Μ ミュー館（メディアセンター）", key: "mu", anchor: "Μ館" },
  { label: "Θ シータ館", anchor: "Θ館" },
  { label: "Η イータヴィレッジ（ソルト・ハウス）", key: "eta" },
  { label: "学生ラウンジ", anchor: "学生ラウンジ" },
  { label: "ガリバー池（鴨池）", anchor: "ガリバー池" },
  { label: "Ω オメガ館", anchor: "Ω館" },
  { label: "Α アルファ館", anchor: "A館" },
  { label: "バス停（慶応大学本館前）", anchor: "慶応大学本館前" },
  { label: "β ベータヴィレッジ", anchor: "β" },
  { label: "Ζ ゼータ館", anchor: "Ζ館" },
  { label: "ν ニュー棟" },
];

export function CampusMap({ svg, dotFont }: { svg: string; dotFont: string }) {
  const [selected, setSelected] = useState("gamma");
  const control = useRef<MapControl>(null);
  const place = places.find((p) => p.key === selected)!;
  const list = allNeta.filter((n) => n.place === selected);
  const spots = numbered.map((b, i) => ({ no: i + 1, short: b.label.split(/[ （]/)[0], anchor: b.anchor }));

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-[22px] px-4 pb-16 md:flex-row md:items-start">
      <style>{`.map-svg svg { width: 100%; height: auto; display: block; }`}</style>

      <div className="flex min-w-0 flex-col gap-3.5 md:w-[672px] md:shrink-0">
        <Campus3D selected={selected} onSelect={setSelected} spots={spots} fallbackSvg={svg} control={control} />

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

        <ol className={`grid grid-cols-2 gap-x-2 gap-y-1.5 border-[3px] border-ink bg-[#0f1f45] p-3 md:grid-cols-3 md:gap-2 md:p-3.5 ${dotFont}`}>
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
                    className={`flex w-full items-center gap-2 px-1.5 py-[3px] text-left text-[13px] transition-colors hover:bg-white/15 ${active ? "bg-white" : ""}`}
                  >
                    {inner}
                  </button>
                ) : b.anchor ? (
                  <button
                    type="button"
                    onClick={() => control.current?.focus(b.anchor!)}
                    className="flex w-full items-center gap-2 px-1.5 py-[3px] text-left text-[13px] transition-colors hover:bg-white/15"
                  >
                    {inner}
                  </button>
                ) : (
                  <span className="flex items-center gap-2 px-1.5 py-[3px] text-[13px]">{inner}</span>
                )}
              </li>
            );
          })}
        </ol>

        <p className="text-xs font-bold text-muted">
          黄色い建物や赤い旗を押すと、右の欄にその場所のネタが出ます。下の番号を押すと、地図がその建物に寄ります。地図で押せない場所のネタは上のボタンから見られます。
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
