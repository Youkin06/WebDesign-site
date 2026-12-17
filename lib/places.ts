import { allNeta } from "@/lib/neta";

export type Place = {
  key: string;
  label: string;
  // 地図の番号の丸の左上（地図 SVG の座標。Figma の「キャンパスマップ」部品から）
  spot?: { x: number; y: number };
};

export const places: Place[] = [
  { key: "tau", label: "τ タウ館", spot: { x: 763.8, y: 245.5 } },
  { key: "gamma", label: "Γ ガンマ館（体育館）", spot: { x: 817.5, y: 401.5 } },
  { key: "mu", label: "Μ ミュー館（メディアセンター）", spot: { x: 499.7, y: 306 } },
  { key: "eta", label: "Η イータヴィレッジ（ソルト・ハウス）", spot: { x: 761.2, y: 461 } },
  { key: "lambda", label: "Λ ラムダ館", spot: { x: 655.6, y: 317 } },
  { key: "health", label: "保健管理センター" },
  { key: "studio", label: "工房・スタジオ" },
  { key: "campus", label: "キャンパス各所" },
  { key: "anywhere", label: "どこでも（オンライン・申請）" },
];

export const countOf = (key: string) => allNeta.filter((n) => n.place === key).length;
