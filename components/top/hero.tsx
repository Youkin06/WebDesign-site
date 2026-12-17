import Link from "next/link";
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/ring.svg" alt="" className="hero-ring absolute inset-x-0 top-[12%] mx-auto w-[73%] md:top-[15%] md:w-[65%]" />
            <p className="hero-pop absolute top-[6%] left-1/2 w-max -translate-x-1/2 font-dela text-lg text-flame [-webkit-text-stroke:4px_#fff] [paint-order:stroke_fill] md:top-[11%] md:text-4xl">
              SFC生のための学費回収メディア
            </p>
            <div className="absolute inset-x-0 top-[20%] flex flex-col items-center md:top-[23%]">
              <span className="hero-pop hero-word font-dela text-[84px] leading-none text-ink [text-shadow:0_6px_0_#1a1a1a] [-webkit-text-stroke:3px_#fff] md:text-[118px]" style={{ animationDelay: "0.25s" }}>
                学費
              </span>
              <span
                className="hero-pop hero-word mt-1 bg-gradient-to-b from-[#ffb36b] via-[#e8452c] to-[#c2291b] bg-clip-text font-dela text-[100px] leading-none text-transparent [-webkit-text-stroke:4px_#1a1a1a] [filter:drop-shadow(0_8px_0_#1a1a1a)] md:text-[142px]"
                style={{ animationDelay: "0.4s" }}
              >
                回収
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-[12%] flex justify-center md:bottom-[9%]">
              <span className="hero-pop rounded-xl bg-teal px-7 py-0.5 font-dela text-2xl text-white shadow-[0_5px_0_#0c5f52] md:px-[52px] md:text-[40px]" style={{ animationDelay: "0.6s" }}>
                全{allNeta.length}ネタ
              </span>
            </div>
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
