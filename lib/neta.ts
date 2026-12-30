import data from "@/content/neta.json";

export type Block =
  | { type: "p" | "h2" | "h3" | "big" | "quote" | "formula" | "label"; text: string }
  | { type: "value"; label: string; value: string }
  | { type: "points" | "rating"; rows: { label: string; value: string }[] }
  | { type: "hashtags"; tags: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "photo"; src: string; caption: string; w: number; h: number }
  | { type: "gear"; items: GearItem[] }
  | { type: "hr" };

// 機材カード。price は実際の販売価格で、メーカーの定価（listPrice）がオープン価格のときに添える
export type GearItem = {
  src: string;
  w: number;
  h: number;
  name: string;
  kind: string;
  text: string;
  listPrice: string;
  price?: string;
  shop?: string;
  credit: string;
  dark?: boolean; // 背景が黒い写真
  zoom?: number; // 写真の余白が広いとき、大きさをそろえるための倍率
};

export type Neta = {
  slug: string;
  no: number;
  title: string;
  category: CategoryKey;
  tags: { label: string; color: string }[];
  author: string;
  quote: string;
  lead: string;
  value: string;
  place: string;
  body: Block[];
};

export const categories = {
  make: { label: "ものづくり・機材", short: "ものづくり", color: "#f2994a", illust: "3dprinter" },
  sport: { label: "運動", short: "運動", color: "#27ae60", illust: "gym" },
  learn: { label: "学び・資料", short: "学び・資料", color: "#2f80ed", illust: "books" },
  relax: { label: "くつろぎ・生活", short: "くつろぎ", color: "#e86a5c", illust: "tau" },
  money: { label: "お金・制度", short: "お金・制度", color: "#c99a00", illust: "medical" },
  soft: { label: "ソフトウェア", short: "ソフトウェア", color: "#8e5bd9", illust: "m365" },
  full: { label: "学費100%回収シリーズ", short: "100%回収", color: "#e2365b", illust: "vending" },
} as const;

export type CategoryKey = keyof typeof categories;

export const allNeta = data as Neta[];

// サムネは使う大きさで3種類：大（記事の一番上）、中（カード・カルーセル）、小（背景のモザイク・小さい一覧）
export const thumb = (slug: string) => `/images/thumbs/${slug}.jpg`;
export const thumbMd = (slug: string) => `/images/thumbs-md/${slug}.webp`;
export const thumbSm = (slug: string) => `/images/thumbs-sm/${slug}.webp`;
export const netaHref = (slug: string) => `/neta/${slug}/`;
export const noLabel = (no: number) => `#${String(no).padStart(2, "0")}`;

export function getNeta(slug: string) {
  return allNeta.find((n) => n.slug === slug);
}

export function nextNeta(n: Neta) {
  return allNeta[(allNeta.indexOf(n) + 1) % allNeta.length];
}

export function bySlugs(slugs: string[]) {
  return slugs.map((s) => getNeta(s)).filter((n): n is Neta => Boolean(n));
}

// 学費（慶應義塾 2026年度 大学学部学費）
export const TUITION = 1581250;
export const PER_DAY = TUITION / 365;

// Figma に載っている並び
export const popularSlugs = ["m365", "meal", "tau", "gym", "studio", "tea"];
export const hallOfFameSlugs = ["professor", "talk", "gutenberg", "water", "stairs", "rain"];
export const newSlugs = ["tau", "shower", "vending", "tea", "3dprinter", "m365", "meal", "medical", "gym", "books", "studio", "writing", "canva", "embroidery", "gemini"];
