import Image from "next/image";
import Link from "next/link";
import { CoinRim } from "@/components/top/coin-rim";
import { HeroMosaic } from "@/components/top/hero-mosaic";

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
            <CoinRim className="hero-ring absolute inset-x-0 top-[3%] mx-auto w-[80%] md:top-[4%] md:w-[72%]" />
            {/* 「学費／回収」のロゴ（Codex CLI で作った画像）。後ろのリングは回り続ける。キランと光るのは赤い字とコインだけ（黒いフチまで光らせると字が明るくなって黒く戻って見えるため） */}
            <div className="hero-logo absolute inset-x-0 top-[12.5%] mx-auto w-[60%] md:top-[9.5%] md:w-[61%]">
              <div className="hero-logo-float relative">
                <Image src="/images/logo-kv.webp" alt="学費回収" width={892} height={900} priority className="block h-auto w-full" />
                <span aria-hidden className="hero-logo-shine" />
              </div>
            </div>
            {/* ネタの数は変わるので出さない。緑のボタンから記事一覧へ */}
            <div className="hero-pop absolute inset-x-0 bottom-[12%] flex justify-center md:bottom-[11%]" style={{ animationDelay: "0.6s" }}>
              <Link
                href="/neta/"
                className="hero-cta press inline-flex min-h-11 items-center rounded-xl bg-teal px-9 py-1 font-dela text-[28px] text-white shadow-[0_5px_0_#0c5f52] hover:bg-[#139180] md:px-[68px] md:py-1.5 md:text-[48px]"
              >
                ネタを見る
              </Link>
            </div>
          </div>
          {/* 昔の一万円札「風」のイラスト（Codex CLI で作成。本物と紛らわしくならないよう、模様・肖像は本物に似せず「見本」入り） */}
          <div aria-hidden className="pointer-events-none absolute top-[90%] left-1/2 w-[200px] -translate-x-1/2 md:top-[89%] md:w-[290px]">
            <Image src="/images/bill.webp" alt="" width={600} height={304} className="hero-bill block h-auto w-full" />
          </div>
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-yellow" />
    </section>
  );
}
