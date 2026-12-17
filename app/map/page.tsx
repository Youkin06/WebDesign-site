import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { CampusMap } from "@/components/map/campus-map";
import { PageTitle } from "@/components/page-title";
import { SearchBar } from "@/components/search-bar";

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
      <CampusMap svg={svg} />
    </>
  );
}
