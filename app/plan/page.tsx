import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { Reveal } from "@/components/reveal";
import { SearchBar } from "@/components/search-bar";
import { netaHref } from "@/lib/neta";

export const metadata: Metadata = { title: "回収プラン" };

// Figma「回収プラン」のとおり
const plan = [
  { time: "8:30", slug: "gym", title: "ジムのマシンで元を取るには", text: "朝イチでジム。人が少なくてマシン使い放題。" },
  { time: "9:15", slug: "shower", title: "キャンパスのシャワーは", text: "温水シャワーでさっぱりしてから1限へ。" },
  { time: "10:50", slug: "tea", title: "ソルトなら", text: "マイボトルにお茶をくんで、飲み物代はゼロ。" },
  { time: "12:10", slug: "vending", title: "キャンパスにある自販機は", text: "どうしても冷たいのが欲しければ、定価より安い自販機で。" },
  { time: "13:00", slug: "books", title: "本の無料配布", text: "空きコマはメディセンへ。無料配布の本をチェック。" },
  { time: "14:45", slug: "writing", title: "博士課程の学生が", text: "レポートが詰まったら、博士課程の先輩に相談。" },
  { time: "16:30", slug: "tau", title: "タウ館の2階は", text: "授業終わりはタウ館2階でひと休み。" },
  { time: "19:00", slug: "meal", title: "食の支援", text: "家に帰ったら、無料のミールキットで晩ごはん。" },
];

export default function PlanPage() {
  return (
    <>
      <SearchBar />
      <PageTitle title="回収プラン" lead="ネタを組み合わせて、1日でどこまで回収できるかやってみた。金額は公式の情報を確認しだい追加予定。" />
      <div className="mx-auto max-w-[1152px] px-4 pb-16">
        <section className="border-[3px] border-ink bg-white px-5 py-8 shadow-hard md:px-10">
          <h2 className="font-rock text-2xl text-red md:text-[26px]">プラン1：1日4,300円を取り返す日</h2>
          <p className="mt-1 text-sm font-black text-muted">授業がある普通の1日を、全力で回収に使うとこうなる。</p>
          <ol className="mt-3">
            {plan.map((p, i) => (
              <Reveal as="li" key={p.time} delay={i * 70} className="flex gap-6 border-t-2 border-dotted border-line py-4 md:gap-12">
                <span className="w-12 shrink-0 font-black text-red">{p.time}</span>
                <span>
                  <Link href={netaHref(p.slug)} className="font-black underline decoration-2 underline-offset-4 hover:text-red">
                    {p.title}
                  </Link>
                  <span className="mt-1 block text-sm">{p.text}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
