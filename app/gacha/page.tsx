import type { Metadata } from "next";
import { Gacha } from "@/components/gacha/gacha";
import { machineSvg } from "@/components/gacha/machine-svg";
import { PageTitle } from "@/components/page-title";
import { SearchBar } from "@/components/search-bar";

export const metadata: Metadata = { title: "学費回収ガチャ" };

export default function GachaPage() {
  return (
    <>
      <SearchBar />
      <PageTitle title="学費回収ガチャ" lead="どのネタで元を取るか、運にまかせよう。3つ出たら、それが今日の回収ミッション。" />
      <Gacha machine={machineSvg()} />
    </>
  );
}
