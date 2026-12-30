// 3D マップの見た目（スタイル）の名前と、覚えておく場所。three.js を読み込まないよう、ここには文字だけを置く
export type MapStyle = "illust" | "pop" | "simple" | "real";

export const MAP_STYLES: { key: MapStyle; label: string }[] = [
  { key: "illust", label: "イラスト" },
  { key: "pop", label: "ポップ" },
  { key: "simple", label: "シンプル" },
  { key: "real", label: "リアル" },
];

export const MAP_STYLE_KEY = "sfc-map-style";
export const DEFAULT_MAP_STYLE: MapStyle = "illust";

export const isMapStyle = (v: unknown): v is MapStyle => MAP_STYLES.some((s) => s.key === v);

// 夜の切り替えがあるスタイル（シンプルは模型のような昼の見た目だけ）
export const styleHasNight = (s: MapStyle) => s !== "simple";

// 読み込み中に見える、地図の枠の背景
const BG: Record<MapStyle, [string, string]> = {
  illust: ["linear-gradient(180deg,#7fc2e6 0%,#fff1d2 100%)", "linear-gradient(180deg,#1c2a57 0%,#4c4f86 100%)"],
  pop: ["linear-gradient(180deg,#2e9be0 0%,#bfe8ff 100%)", "linear-gradient(180deg,#101a44 0%,#2b3f86 100%)"],
  simple: ["linear-gradient(180deg,#fdfdfe 0%,#e7eaee 100%)", "linear-gradient(180deg,#fdfdfe 0%,#e7eaee 100%)"],
  real: ["linear-gradient(180deg,#bfe3ff 0%,#e9f6ff 55%,#fff8e6 100%)", "linear-gradient(180deg,#0b1530 0%,#1e3a6b 70%,#3b4f86 100%)"],
};
export const styleBackground = (s: MapStyle, night: boolean) => BG[s][night && styleHasNight(s) ? 1 : 0];

export function readMapStyle(): MapStyle {
  try {
    const v = localStorage.getItem(MAP_STYLE_KEY);
    if (isMapStyle(v)) return v;
  } catch {
    // 保存できない環境では、いつもの見た目にする
  }
  return DEFAULT_MAP_STYLE;
}

export function saveMapStyle(s: MapStyle) {
  try {
    localStorage.setItem(MAP_STYLE_KEY, s);
  } catch {
    // 保存できなくても、切り替えはそのまま使える
  }
}
