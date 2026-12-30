import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { CampusMap } from "@/components/map/campus-map";
import { PageTitle } from "@/components/page-title";

export const metadata: Metadata = { title: "キャンパスマップ" };

export default function MapPage() {
  const svg = readFileSync(join(process.cwd(), "public/images/campus-map.svg"), "utf8");
  return (
    <>
      <PageTitle
        title="キャンパスマップ"
        lead="地図の旗を押すと、その場所で学費を取り返せるネタが出てきます。"
      />
      <CampusMap svg={svg} />
    </>
  );
}
