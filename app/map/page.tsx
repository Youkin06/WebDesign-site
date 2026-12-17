import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { DotGothic16 } from "next/font/google";
import { CampusMap } from "@/components/map/campus-map";
import { PageTitle } from "@/components/page-title";
import { SearchBar } from "@/components/search-bar";

// 番号一覧はドット文字（Figma どおり）
const dotGothic = DotGothic16({ weight: "400", subsets: ["latin"], display: "swap", preload: false });

export const metadata: Metadata = { title: "キャンパスマップ" };

export default function MapPage() {
  const svg = readFileSync(join(process.cwd(), "public/images/campus-map.svg"), "utf8");
  return (
    <>
      <SearchBar />
      <PageTitle
        title="キャンパスマップ"
        lead="地図の建物を押すと、その場所で学費を取り返せるネタが出てきます。赤い旗の★の数はネタの本数です。番号は下の一覧と対応しています。"
      />
      <CampusMap svg={svg} dotFont={dotGothic.className} />
    </>
  );
}
