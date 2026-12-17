"use client";

import { useState } from "react";
import { NetaCard } from "@/components/neta-card";
import { Campus3D } from "@/components/map/campus-3d";
import { allNeta } from "@/lib/neta";
import { places } from "@/lib/places";

export function CampusMap({ svg }: { svg: string }) {
  const [selected, setSelected] = useState("gamma");
  const place = places.find((p) => p.key === selected)!;
  const list = allNeta.filter((n) => n.place === selected);

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-[22px] px-4 pb-16 md:flex-row md:items-start">
      <style>{`.map-svg svg { width: 100%; height: auto; display: block; }`}</style>

      <div className="flex min-w-0 flex-col gap-3.5 md:w-[672px] md:shrink-0">
        <Campus3D selected={selected} onSelect={setSelected} fallbackSvg={svg} />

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


        <p className="text-xs font-bold text-muted">
          赤い旗か、旗の立った建物を押すと、その場所のネタが出ます。地図で押せない場所のネタは上のボタンから見られます。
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
