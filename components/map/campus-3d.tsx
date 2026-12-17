"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { MapFlags } from "@/components/map/map-flags";
import type { CampusData, CampusScene } from "@/components/map/campus-scene";
import { countOf, places } from "@/lib/places";

// 3D の地図で、ネタのある建物（place の key）と OSM の建物名の対応
export const placeAnchors: Record<string, string> = {
  tau: "τ館",
  gamma: "Γ館",
  mu: "Μ館",
  lambda: "λ館",
};

export type MapControl = { focus: (anchor: string) => void };
export type NumberedSpot = { no: number; short: string; anchor?: string };

type Props = {
  selected: string;
  onSelect: (key: string) => void;
  spots: NumberedSpot[];
  fallbackSvg: string;
  control?: Ref<MapControl>;
};

export function Campus3D({ selected, onSelect, spots, fallbackSvg, control }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CampusScene | null>(null);
  const labelRefs = useRef(new Map<string, HTMLElement>());
  const dataRef = useRef<CampusData | null>(null);
  const onSelectRef = useRef(onSelect);
  const [state, setState] = useState<"loading" | "ready" | "fallback">("loading");
  const [night, setNight] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 3D の地図を作る
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let disposed = false;
    (async () => {
      try {
        // WebGL2 が使えない端末では、今までの平面の地図を出す
        if (!document.createElement("canvas").getContext("webgl2")) throw new Error("no webgl2");
        const [{ createCampusScene }, data] = await Promise.all([
          import("@/components/map/campus-scene"),
          fetch("/models/sfc-campus.json").then((r) => r.json() as Promise<CampusData>),
        ]);
        if (disposed) return;
        dataRef.current = data;
        const toKey = Object.fromEntries(Object.entries(placeAnchors).map(([k, v]) => [v, k]));
        const scene = await createCampusScene(el, {
          data,
          pickable: Object.values(placeAnchors),
          onPick: (name) => toKey[name] && onSelectRef.current(toKey[name]),
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
        if (disposed) {
          scene.dispose();
          return;
        }
        sceneRef.current = scene;
        setState("ready");
      } catch {
        if (!disposed) setState("fallback");
      }
    })();
    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // ラベルの位置を 3D の地図に渡す
  useEffect(() => {
    const scene = sceneRef.current;
    const data = dataRef.current;
    if (state !== "ready" || !scene || !data) return;
    const list = [...labelRefs.current.entries()].flatMap(([anchor, el]) => {
      const p = posOf(data, anchor);
      return p ? [{ el, x: p[0], y: p[1], lift: Object.values(placeAnchors).includes(anchor) ? 4 : 2 }] : [];
    });
    scene.setLabels(list);
  }, [state]);

  // 最初は全体を見せ、建物を選び直したときだけ寄る
  const firstSelect = useRef(true);
  useEffect(() => {
    if (state !== "ready") return;
    sceneRef.current?.select(placeAnchors[selected] ?? null, !firstSelect.current);
    firstSelect.current = false;
  }, [selected, state]);

  useEffect(() => {
    sceneRef.current?.setNight(night);
  }, [night, state]);

  // 番号一覧から、その建物へ寄れるようにする
  useImperativeHandle(control, () => ({
    focus(anchor) {
      const p = dataRef.current && posOf(dataRef.current, anchor);
      if (p) sceneRef.current?.focus(p[0], p[1]);
      box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    },
  }), []);

  if (state === "fallback") {
    return (
      <div className="relative border-[3px] border-ink bg-white shadow-hard">
        <div className="map-svg" dangerouslySetInnerHTML={{ __html: fallbackSvg }} />
        <MapFlags />
      </div>
    );
  }

  const flagPlaces = places.filter((p) => placeAnchors[p.key] && countOf(p.key) > 0);
  const plain = spots.filter((s) => s.anchor && !Object.values(placeAnchors).includes(s.anchor));

  return (
    <figure>
    <div
      className={`relative h-[440px] overflow-hidden border-[3px] border-ink shadow-hard transition-[background] duration-1000 md:h-[540px] ${
        night ? "bg-[linear-gradient(180deg,#0b1530_0%,#1e3a6b_70%,#3b4f86_100%)]" : "bg-[linear-gradient(180deg,#bfe3ff_0%,#e9f6ff_55%,#fff8e6_100%)]"
      }`}
    >
      <div ref={box} className="absolute inset-0" aria-label="SFC の 3D マップ。ドラッグで回し、ホイールやピンチで拡大できます" role="img" />

      {/* 建物のラベル（3D の地図が毎フレーム位置を動かす） */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`}>
        {plain.map((s) => (
          <button
            key={s.anchor}
            type="button"
            ref={(el) => {
              if (el) labelRefs.current.set(s.anchor!, el);
              else labelRefs.current.delete(s.anchor!);
            }}
            onClick={() => {
              const p = dataRef.current && posOf(dataRef.current, s.anchor!);
              if (p) sceneRef.current?.focus(p[0], p[1]);
            }}
            className="pointer-events-auto absolute left-0 top-0 flex origin-bottom items-center gap-1 rounded-full border-2 border-ink bg-white/90 py-px pl-px pr-2 text-[11px] font-black whitespace-nowrap shadow-[0_2px_0_0_#1a1a1a] will-change-transform"
            style={{ visibility: "hidden" }}
          >
            <span className="grid size-[18px] place-items-center rounded-full bg-ink text-[10px] text-white">{s.no}</span>
            {s.short}
          </button>
        ))}
        {flagPlaces.map((p) => {
          const on = p.key === selected;
          return (
            <button
              key={p.key}
              type="button"
              ref={(el) => {
                if (el) labelRefs.current.set(placeAnchors[p.key], el);
                else labelRefs.current.delete(placeAnchors[p.key]);
              }}
              onClick={() => onSelect(p.key)}
              aria-pressed={on}
              aria-label={`${p.label}のネタを見る（${countOf(p.key)}本）`}
              className="group pointer-events-auto absolute left-0 top-0 flex origin-bottom flex-col items-start will-change-transform"
              style={{ visibility: "hidden" }}
            >
              <span
                className={`map3d-flag flex items-center gap-1 border-2 border-ink px-2 py-0.5 text-[13px] font-black whitespace-nowrap text-white shadow-[3px_3px_0_0_#1a1a1a] transition-colors ${
                  on ? "bg-ink" : "bg-red group-hover:bg-flame"
                }`}
              >
                {p.label.split("（")[0]}
                <span className={on ? "text-yellow" : ""}>★{countOf(p.key)}</span>
              </span>
              <span className="ml-1 h-5 w-[3px] bg-ink" />
            </button>
          );
        })}
      </div>

      {state === "loading" && (
        <div className="absolute inset-0 grid place-items-center">
          <p className="flex items-center gap-2 border-2 border-ink bg-white px-4 py-2 text-sm font-black shadow-hard-sm">
            <span className="size-4 animate-spin rounded-full border-[3px] border-ink border-t-yellow" />
            航空写真と 3D モデルを読み込み中…
          </p>
        </div>
      )}

      <div className="absolute right-2 top-2 flex gap-2">
        <button
          type="button"
          onClick={() => setNight((v) => !v)}
          aria-pressed={night}
          className="press min-h-11 border-2 border-ink bg-white px-3 text-[13px] font-black shadow-[0_3px_0_0_#1a1a1a]"
        >
          {night ? "☀ 夕方にする" : "☾ 夜にする"}
        </button>
        <button
          type="button"
          onClick={() => sceneRef.current?.reset()}
          className="press min-h-11 border-2 border-ink bg-yellow px-3 text-[13px] font-black shadow-[0_3px_0_0_#1a1a1a]"
        >
          全体を見る
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-2 left-2 hidden border-2 border-ink bg-white/90 px-2 py-0.5 text-[11px] font-bold">
        ドラッグで回す・ホイールで拡大
      </p>
      <style>{`
        @keyframes map3d-wave { 0%,100% { transform: skewY(0deg); } 50% { transform: skewY(-3deg); } }
        .map3d-flag { transform-origin: 0 100%; animation: map3d-wave 1.6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .map3d-flag { animation: none; } }
      `}</style>
    </div>
    <figcaption className="mt-1.5 text-[10px] font-bold leading-snug text-muted">
      建物・地形：国土交通省 PLATEAU（藤沢市 2025年度）を加工して作成。航空写真：国土地理院。道・池・緑地・建物名：© OpenStreetMap contributors
    </figcaption>
    </figure>
  );
}

// OSM の名前から地図上の位置を出す。「β」はベータヴィレッジの建物の真ん中
function posOf(data: CampusData, anchor: string): [number, number] | undefined {
  if (anchor === "β") {
    const pts = Object.entries(data.labels).filter(([k]) => k.startsWith("β")).map(([, p]) => p);
    return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  }
  return data.labels[anchor];
}
