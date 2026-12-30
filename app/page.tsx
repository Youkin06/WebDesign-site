import Image from "next/image";
import Link from "next/link";
import { LikeCount } from "@/components/like";
import { MapPreview } from "@/components/map/map-preview";
import { NetaCard } from "@/components/neta-card";
import { Reveal } from "@/components/reveal";
import { SectionTitle } from "@/components/section-title";
import { Hero } from "@/components/top/hero";
import { Popular } from "@/components/top/popular";
import { StatsBand } from "@/components/top/stats-band";
import "@/components/top/top.css";
import { allNeta, bySlugs, getNeta, hallOfFameSlugs, netaHref, newSlugs, popularSlugs, thumbMd } from "@/lib/neta";

export default function Home() {
  const feat = getNeta("tau")!;
  const news = bySlugs(newSlugs.filter((s) => s !== feat.slug));

  return (
    <>
      <p className="sr-only">本サイトは講義課題として制作したものです。</p>
      <Hero />
      <StatsBand />
      <Popular popular={bySlugs(popularSlugs)} hall={bySlugs(hallOfFameSlugs)} />


      {/* ガチャ帯。回る集中線と、ふわふわ浮かぶカプセル・コインで「回したくなる」帯にする */}
      <section className="gacha-band relative overflow-hidden border-b-4 border-ink px-4 py-8 md:py-10">
        <div aria-hidden className="gacha-rays" />
        <div aria-hidden className="gacha-dots" />
        <span aria-hidden className="gacha-float gacha-cap left-[6%] top-[14%] [--c:#e0301e]" />
        <span aria-hidden className="gacha-float gacha-cap right-[8%] top-[10%] [--c:#18a38c] [animation-delay:-1.2s]" />
        <span aria-hidden className="gacha-float gacha-coin right-[22%] bottom-[12%] [animation-delay:-2.1s]">¥</span>
        <span aria-hidden className="gacha-float gacha-coin left-[18%] bottom-[10%] hidden md:grid [animation-delay:-0.6s]">¥</span>
        <span aria-hidden className="gacha-float gacha-cap left-[38%] bottom-[6%] hidden md:block [--c:#9b6bf2] [animation-delay:-2.8s]" />
        <div className="relative mx-auto flex max-w-[1120px] flex-col items-center gap-4 text-center md:flex-row md:gap-10 md:text-left">
          {/* ガチャの機械のイラスト（Codex CLI で作成） */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/gacha-icon.webp" alt="" width={472} height={480} className="gacha-wobble h-[150px] w-auto drop-shadow-[4px_5px_0_#1a1a1a] md:h-[210px]" />
          <div className="flex-1">
            <SectionTitle className="md:text-[44px]">学費回収ガチャ</SectionTitle>
            <p className="mt-2 text-sm font-black md:text-base">どれを読むか迷ったら、回して決めよう。</p>
            <p className="mt-1 text-sm font-black md:text-base">
              1回<span className="mx-1 text-2xl text-red md:text-3xl">0円</span>（学費で払い済み）
            </p>
          </div>
          <Link href="/gacha/" className="gacha-cta press group relative inline-flex h-[68px] items-center gap-3 border-[3px] border-ink bg-red px-9 font-dela text-2xl text-white shadow-[0_7px_0_#1a1a1a] md:h-[84px] md:px-12 md:text-[32px]">
            <span aria-hidden className="gacha-cta-shine" />
            <span className="relative">ガチャを回す</span>
            <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" className="relative transition-transform group-hover:rotate-180">
              <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="absolute -top-4 -right-4 rotate-12 rounded-full border-[3px] border-ink bg-yellow px-2.5 py-0.5 font-sans text-sm font-black text-ink md:-top-5 md:-right-5 md:text-base">無料!</span>
          </Link>
        </div>
      </section>

      <div aria-hidden className="h-3.5 bg-[length:16px_14px] bg-[linear-gradient(135deg,#1a1a1a_25%,transparent_25%),linear-gradient(225deg,#1a1a1a_25%,transparent_25%)] bg-paper" />

      {/* 新着ネタ */}
      <section className="pattern-bg px-4 pt-8 pb-12 md:pt-11">
        <div className="mx-auto max-w-[1120px]">
          <SectionTitle className="text-center">新着ネタ</SectionTitle>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-9 md:gap-y-10">
            <Reveal className="col-span-2 md:row-span-2">
              <Link href={netaHref(feat.slug)} className="group block">
                <div className="overflow-hidden bg-white">
                  <Image src={thumbMd(feat.slug)} alt={feat.title} width={760} height={428} priority={false} className="aspect-[542/305] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="bg-red px-4 py-1.5 text-xl font-black text-white">今日のネタ</span>
                </div>
                <p className="mt-2.5 font-rock text-2xl leading-[1.35] group-hover:text-red md:text-[34px]">{feat.title}</p>
                <p className="mt-2.5 text-[15px] font-bold text-muted">{feat.title.replace("めっちゃ", "とにかく")}。</p>
                <div className="mt-2.5 flex justify-end">
                  <LikeCount slug={feat.slug} />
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
              {/* 3D のキャンパスマップで SFC の周りを一周した映像（つなぎ目なくループする） */}
              <MapPreview />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 実習の表示。読み上げ用は冒頭にもある */}
      <p className="border-t-4 border-ink bg-ink py-3 text-center text-xs font-bold text-footer-text">本サイトは講義課題として制作したものです。</p>
    </>
  );
}
