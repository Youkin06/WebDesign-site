import Image from "next/image";
import Link from "next/link";
import { CoinRim } from "@/components/top/coin-rim";
import { HeroMosaic } from "@/components/top/hero-mosaic";
import { allNeta } from "@/lib/neta";

// トップの KV。サムネのモザイクがゆっくり流れ、中央のカードが弾んで出てくる
export function Hero() {
  return (
    <section className="relative h-[600px] overflow-hidden bg-ink md:h-[840px]">
      <HeroMosaic />
      <div aria-hidden className="absolute inset-0 bg-[#12466e]/60" />
      <div aria-hidden className="absolute inset-0 bg-[#78dce6]/14" />

      <div className="absolute inset-0 flex items-center justify-center pt-12 md:pt-10">
        <div className="hero-card relative w-[342px] md:w-[615px]">
          <div className="relative aspect-[342/356] rounded-[36px] border-[3px] border-ink bg-cream shadow-[10px_12px_0_#1a1a1a,10px_12px_0_6px_#ffd52e] md:aspect-square md:rounded-[56px] md:shadow-[16px_18px_0_#1a1a1a,16px_18px_0_8px_#ffd52e]">
            <CoinRim className="hero-ring absolute inset-x-0 top-[12%] mx-auto w-[73%] md:top-[15%] md:w-[65%]" />
            <p className="hero-pop absolute top-[6%] left-1/2 w-max -translate-x-1/2 font-dela text-lg text-flame [-webkit-text-stroke:4px_#fff] [paint-order:stroke_fill] md:top-[11%] md:text-4xl">
              SFC生のための学費回収メディア
            </p>
            {/* 「学費／回収」のロゴ（Codex CLI で作った画像）。後ろのリングは回り続ける */}
            <div className="hero-logo absolute inset-x-0 top-[21%] mx-auto w-[54%] md:top-[19.5%] md:w-[56%]">
              <div className="hero-logo-float relative">
                <Image src="/images/logo-kv.webp" alt="学費回収" width={892} height={900} priority className="block h-auto w-full" />
                <span aria-hidden className="hero-logo-shine" />
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-[12%] flex justify-center md:bottom-[9%]">
              <span className="hero-pop rounded-xl bg-teal px-7 py-0.5 font-dela text-2xl text-white shadow-[0_5px_0_#0c5f52] md:px-[52px] md:text-[40px]" style={{ animationDelay: "0.6s" }}>
                全{allNeta.length}ネタ
              </span>
            </div>
          </div>
          {/* 諭吉モチーフのデフォルメキャラ（Codex CLI で作った画像。お札の肖像には似せていない） */}
          <div className="hero-yukichi pointer-events-none absolute -right-6 bottom-[8%] w-[120px] md:-right-[150px] md:bottom-[6%] md:w-[230px]">
            <Image src="/images/yukichi.webp" alt="" width={600} height={600} className="hero-yukichi-sway block h-auto w-full" />
          </div>
          {/* ¥ のコイン（Figma の「¥アイコン」） */}
          <div className="absolute top-[92%] left-1/2 -translate-x-1/2 md:top-[93%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/yen.svg" alt="" className="hero-coin size-12 md:size-[72px]" />
          </div>
          <Link
            href="/neta/"
            className="hero-cta press absolute -bottom-[58px] left-1/2 flex h-[52px] w-[263px] -translate-x-1/2 -rotate-3 items-center justify-center bg-mustard font-dela text-xl shadow-[6px_6px_0_#1a1a1a] md:-bottom-[68px] md:h-[62px] md:w-[345px] md:text-[26px]"
          >
            ネタを見る！
          </Link>
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-yellow" />
    </section>
  );
}
