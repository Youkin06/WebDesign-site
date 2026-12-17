import Image from "next/image";
import Link from "next/link";
import { LikeCount } from "@/components/like";
import { NetaCard } from "@/components/neta-card";
import { Reveal } from "@/components/reveal";
import { SearchBar } from "@/components/search-bar";
import { SectionTitle } from "@/components/section-title";
import { CategoryBand } from "@/components/top/category-band";
import { Hero } from "@/components/top/hero";
import { Popular } from "@/components/top/popular";
import { StatsBand } from "@/components/top/stats-band";
import "@/components/top/top.css";
import { allNeta, bySlugs, categories, getNeta, hallOfFameSlugs, netaHref, newSlugs, popularSlugs, thumb, type CategoryKey } from "@/lib/neta";

export default function Home() {
  const feat = getNeta("tau")!;
  const news = bySlugs(newSlugs.filter((s) => s !== feat.slug));
  const counts = Object.keys(categories).map((key) => ({
    key: key as CategoryKey,
    count: allNeta.filter((n) => n.category === key).length,
  }));

  return (
    <>
      <p className="sr-only">本サイトは講義課題として制作したものです。</p>
      <Hero />
      <StatsBand />
      <p className="bg-ink py-1.5 text-center text-xs font-bold text-footer-text">本サイトは講義課題として制作したものです。</p>
      <SearchBar />
      <Popular popular={bySlugs(popularSlugs)} hall={bySlugs(hallOfFameSlugs)} />


      {/* ガチャ帯 */}
      <section className="border-b-4 border-ink bg-yellow px-4 py-6">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-3 text-center md:flex-row md:gap-8 md:text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/gacha-icon.svg" alt="" className="gacha-wobble h-[98px] md:h-[140px]" />
          <div className="flex-1">
            <SectionTitle className="md:text-[44px]">学費回収ガチャ</SectionTitle>
            <p className="mt-1 text-sm font-black md:text-[15px]">どれを読むか迷ったら、回して決めよう。1回0円（学費で払い済み）。</p>
          </div>
          <Link href="/gacha/" className="press flex h-[52px] items-center border-[3px] border-ink bg-white px-8 text-[15px] font-black shadow-drop">
            ガチャを回す
          </Link>
        </div>
      </section>

      {/* カテゴリ帯 */}
      <CategoryBand counts={counts} />
      <div aria-hidden className="h-3.5 bg-[length:16px_14px] bg-[linear-gradient(135deg,#1a1a1a_25%,transparent_25%),linear-gradient(225deg,#1a1a1a_25%,transparent_25%)] bg-paper" />

      {/* 新着ネタ */}
      <section className="pattern-bg px-4 pt-8 pb-12 md:pt-11">
        <div className="mx-auto max-w-[1120px]">
          <SectionTitle className="text-center">新着ネタ</SectionTitle>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-9 md:gap-y-10">
            <Reveal className="col-span-2 md:row-span-2">
              <Link href={netaHref(feat.slug)} className="group block">
                <div className="overflow-hidden bg-white">
                  <Image src={thumb(feat.slug)} alt={feat.title} width={760} height={428} priority={false} className="aspect-[542/305] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="bg-red px-4 py-1.5 text-xl font-black text-white">今日のネタ</span>
                  <span className="text-[13px] font-black text-subtle">
                    {categories[feat.category].label} #{feat.no}
                  </span>
                </div>
                <p className="mt-2.5 font-rock text-2xl leading-[1.35] group-hover:text-red md:text-[34px]">{feat.title}</p>
                <p className="mt-2.5 text-[15px] font-bold text-muted">{feat.title.replace("めっちゃ", "とにかく")}。</p>
                <div className="mt-2.5 flex items-center gap-[7px]">
                  <span className="grid size-6 place-items-center rounded-full bg-navy font-rock text-[11px] text-white">A</span>
                  <span className="text-[13px] font-bold text-muted">{feat.author}</span>
                  <span className="ml-auto">
                    <LikeCount slug={feat.slug} />
                  </span>
                </div>
              </Link>
            </Reveal>
            {news.map((n, i) => (
              <Reveal key={n.slug} delay={(i % 4) * 80}>
                <NetaCard neta={n} />
              </Reveal>
            ))}
          </div>
          <div className="mt-12 flex justify-center">
            <Link href="/neta/" className="press flex h-[52px] items-center border-[3px] border-ink bg-yellow px-8 text-base font-black shadow-drop">
              ネタをぜんぶ見る（{allNeta.length}本）
            </Link>
          </div>
        </div>
      </section>

      {/* マップ導線 */}
      <section className="border-t-4 border-ink bg-mint px-4 py-8 md:py-[34px]">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-6 md:flex-row md:items-center md:gap-10">
          <Reveal className="md:w-[460px]">
            <SectionTitle className="md:text-4xl">キャンパスマップで探す</SectionTitle>
            <p className="mt-2.5 text-sm font-black md:text-[15px]">地図の建物を押すと、その場所で学費を取り返せるネタが出てきます。</p>
            <Link href="/map/" className="press mt-2.5 inline-flex h-[52px] items-center border-[3px] border-ink bg-yellow px-8 text-base font-black shadow-drop">
              マップを開く
            </Link>
          </Reveal>
          <Reveal delay={150} className="flex-1">
            <Link href="/map/" className="block border-[3px] border-ink bg-white shadow-hard transition-transform hover:-translate-y-1 hover:rotate-[0.5deg]">
              {/* 3D のキャンパスマップを、夕方の全体が見える向きで撮ったもの */}
              <Image
                src="/images/campus-map-3d.webp"
                alt="SFCキャンパスの3Dマップ。夕暮れのキャンパスに、ネタのある建物の赤い旗が立っている"
                width={1344}
                height={1077}
                sizes="(min-width: 768px) 620px, 100vw"
                className="h-auto w-full"
              />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
