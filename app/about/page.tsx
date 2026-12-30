import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { SearchBar } from "@/components/search-bar";

export const metadata: Metadata = { title: "このサイトについて" };

// 公開リポジトリなので、メンバーの本名は載せない（役割名で書く）
const team = [
  ["プロジェクトマネージャー", "PM"],
  ["デザイン責任者", "デザイナー"],
  ["プログラミング責任者", "ようへい"],
  ["プランナー責任者", "プランナー"],
  ["デザイン", "デザイナー 2名"],
  ["プランナー、エディタ", "プランナー"],
  ["オールラウンド", "スギハラ"],
];

export default function AboutPage() {
  return (
    <>
      <SearchBar />
      <PageTitle title="このサイトについて" />
      <div className="mx-auto flex max-w-[792px] flex-col gap-3 px-4 pb-16 leading-[1.85]">
        <h2 className="font-rock text-2xl">非公式のサイトです</h2>
        <p>
          このサイトは、慶應義塾大学SFCの授業「Webデザインとマネジメント」の実習として、A班が制作した非公式のサイトです。大学公式の情報ではありません。制度や設備の内容は変わることがあるので、使う前に必ず大学の公式ページを確認してください。
        </p>
        <h2 className="mt-2 font-rock text-2xl">なぜ作ったか</h2>
        <p>学費は在学生で年間1,581,250円、1日あたりにすると約4,300円。その学費を「元を取る」目線で、大学の制度や設備を見直して、笑いながら読んでもらうために作りました。</p>
        <h2 className="mt-2 font-rock text-2xl">数字と出典</h2>
        <p>載せる数字には出典と確認日を付けます。AIは文章の下書きに使っていますが、数字は人が公式ページで確認します。</p>
        <p className="text-xs font-bold text-subtle">学費の出典：慶應義塾 2026年度 大学学部学費。</p>
        <p className="text-xs font-bold text-subtle">
          キャンパスマップの出典：建物・地形は国土交通省 PLATEAU（藤沢市 2025年度）を加工して作成。航空写真：国土地理院。道・池・緑地・建物名：© OpenStreetMap contributors
        </p>
        <h2 className="mt-2 font-rock text-2xl">制作チーム</h2>
        <dl className="grid grid-cols-[180px_1fr] gap-y-1 border-[3px] border-ink bg-white px-6 py-5 text-sm md:grid-cols-[218px_1fr]">
          {team.map(([role, who]) => (
            <div key={role} className="contents">
              <dt className="font-bold tracking-wider text-muted">{role}</dt>
              <dd className="font-black">{who}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
