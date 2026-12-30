"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { MapFlags } from "@/components/map/map-flags";
import type { CampusData, CampusScene } from "@/components/map/campus-scene";
import { DEFAULT_MAP_STYLE, MAP_STYLES, readMapStyle, saveMapStyle, styleBackground, styleHasNight, type MapStyle } from "@/components/map/map-style";
import { countOf, places } from "@/lib/places";

// 3D の地図で、ネタのある建物（place の key）と OSM の建物名の対応
export const placeAnchors: Record<string, string> = {
  tau: "τ館",
  gamma: "Γ館",
  mu: "Μ館",
  lambda: "λ館",
};

export type MapControl = { focus: (anchor: string) => void };

type Props = {
  selected: string;
  onSelect: (key: string) => void;
  fallbackSvg: string;
  control?: Ref<MapControl>;
};

export function Campus3D({ selected, onSelect, fallbackSvg, control }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CampusScene | null>(null);
  const labelRefs = useRef(new Map<string, HTMLElement>());
  const dataRef = useRef<CampusData | null>(null);
  const onSelectRef = useRef(onSelect);
  const [state, setState] = useState<"loading" | "ready" | "fallback">("loading");
  const [night, setNight] = useState(false);
  const [style, setStyle] = useState<MapStyle>(DEFAULT_MAP_STYLE);
  const styleRef = useRef<MapStyle>(DEFAULT_MAP_STYLE);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 3D の地図を作る
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let disposed = false;
    // 前に選んだ見た目を、地図を作る前に読んでおく
    const saved = readMapStyle();
    styleRef.current = saved;
    setStyle(saved);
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
          style: styleRef.current,
        });
        if (disposed) {
          scene.dispose();
          return;
        }
        sceneRef.current = scene;
        // トップのループ動画を撮るときだけ（?capture を付けて開く）、撮影用の操作を出す
        if (new URLSearchParams(location.search).has("capture")) Object.assign(window, { campusCapture: scene });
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
      return p ? [{ el, x: p[0], y: p[1], lift: 4 }] : [];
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

  // 見た目の切り替え（WebGL は作り直さず、材質・光・空を差し替える）
  useEffect(() => {
    styleRef.current = style;
    sceneRef.current?.setStyle(style);
  }, [style, state]);
  // スマホの「見た目」メニュー。外を押すか Esc で閉じる
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);
  const chooseStyle = (s: MapStyle) => {
    setStyle(s);
    saveMapStyle(s);
    setMenuOpen(false);
  };
  const nightOn = night && styleHasNight(style);
  const styleIndex = MAP_STYLES.findIndex((s) => s.key === style);
  const styleLabel = MAP_STYLES[styleIndex]?.label ?? "";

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

  return (
    <figure>
    <div
      className="relative isolate h-[440px] overflow-hidden border-[3px] border-ink shadow-hard md:h-[540px]"
      style={{ background: styleBackground(style, nightOn) }}
    >
      <div ref={box} className="absolute inset-0" aria-label="SFC の 3D マップ。ドラッグで回し、ホイールやピンチで拡大できます" role="img" />

      {/* ネタのある建物の旗（3D の地図が毎フレーム位置を動かす） */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`}>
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
                <span className={on ? "text-yellow" : ""}>★</span>
                {p.label.split("（")[0]}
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

      {/* 上の操作。スマホでは見た目を「見た目：〇〇 ▾」のメニューにまとめ、1 段に収めて地図をふさがない */}
      <div className="pointer-events-none absolute inset-x-2 top-2 z-[1000] flex items-start justify-between gap-1.5 sm:justify-end sm:gap-2">
        <div ref={menuRef} className="pointer-events-auto relative sm:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-controls="map-style-menu"
            className="press min-h-11 border-2 border-ink bg-white px-2 text-[13px] font-black whitespace-nowrap shadow-[0_3px_0_0_#1a1a1a]"
          >
            見た目：{styleLabel} <span aria-hidden="true">{menuOpen ? "▴" : "▾"}</span>
          </button>
          {menuOpen && (
            <div
              id="map-style-menu"
              role="group"
              aria-label="地図の見た目を選ぶ"
              className="absolute left-0 top-full mt-1.5 flex w-36 flex-col border-2 border-ink bg-white shadow-[0_3px_0_0_#1a1a1a]"
            >
              {MAP_STYLES.map((s) => {
                const on = s.key === style;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => chooseStyle(s.key)}
                    aria-pressed={on}
                    className={`flex min-h-11 items-center gap-1.5 border-b-2 border-ink px-2.5 text-left text-[13px] font-black last:border-b-0 ${on ? "bg-ink text-white" : "bg-white"}`}
                  >
                    <span aria-hidden="true" className={`w-3 ${on ? "text-yellow" : ""}`}>{on ? "●" : ""}</span>
                    {s.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div role="group" aria-label="地図の見た目" className="pointer-events-auto hidden gap-1 sm:flex">
          {MAP_STYLES.map((s) => {
            const on = s.key === style;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => chooseStyle(s.key)}
                aria-pressed={on}
                className={`press min-h-11 border-2 border-ink px-2.5 text-[13px] font-black shadow-[0_3px_0_0_#1a1a1a] ${on ? "bg-ink text-white" : "bg-white"}`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        <div className="pointer-events-auto flex gap-1.5 sm:gap-2">
          {styleHasNight(style) && (
            <button
              type="button"
              onClick={() => setNight((v) => !v)}
              aria-pressed={night}
              className="press min-h-11 border-2 border-ink bg-white px-2 text-[13px] font-black whitespace-nowrap shadow-[0_3px_0_0_#1a1a1a] sm:px-3"
            >
              {night ? (style === "real" ? "☀ 夕方にする" : "☀ 昼にする") : "☾ 夜にする"}
            </button>
          )}
          <button
            type="button"
            onClick={() => sceneRef.current?.reset()}
            className="press min-h-11 border-2 border-ink bg-yellow px-2 text-[13px] font-black whitespace-nowrap shadow-[0_3px_0_0_#1a1a1a] sm:px-3"
          >
            全体を見る
          </button>
        </div>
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
