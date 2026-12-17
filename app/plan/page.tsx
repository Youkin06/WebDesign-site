import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { Reveal } from "@/components/reveal";
import { SearchBar } from "@/components/search-bar";
import { netaHref } from "@/lib/neta";

export const metadata: Metadata = { title: "回収プラン" };

type Step = { time: string; slug: string; title: string; text: string };
type Plan = { title: string; lead: string; color: string; steps: Step[] };

// Figma「PC_回収プラン」のとおり
const plans: Plan[] = [
  {
    title: "プラン1：1日4,300円を取り返す日",
    lead: "授業がある普通の1日を、全力で回収に使うとこうなる。",
    color: "#d8261c",
    steps: [
      { time: "8:30", slug: "gym", title: "ジムのマシンで元を取るには", text: "朝イチでジム。人が少なくてマシン使い放題。" },
      { time: "9:15", slug: "shower", title: "キャンパスのシャワーは", text: "温水シャワーでさっぱりしてから1限へ。" },
      { time: "10:50", slug: "tea", title: "ソルトなら", text: "マイボトルにお茶をくんで、飲み物代はゼロ。" },
      { time: "12:10", slug: "vending", title: "キャンパスにある自販機は", text: "どうしても冷たいのが欲しければ、定価より安い自販機で。" },
      { time: "13:00", slug: "books", title: "本の無料配布", text: "空きコマはメディセンへ。無料配布の本をチェック。" },
      { time: "14:45", slug: "writing", title: "博士課程の学生が", text: "レポートが詰まったら、博士課程の先輩に相談。" },
      { time: "16:30", slug: "tau", title: "タウ館の2階は", text: "授業終わりはタウ館2階でひと休み。" },
      { time: "19:00", slug: "meal", title: "食の支援", text: "家に帰ったら、無料のミールキットで晩ごはん。" },
    ],
  },
  {
    title: "プラン2：4年間ほったらかし回収",
    lead: "一度設定すれば、毎日なにもしなくても回収が進む系。",
    color: "#8e5bd9",
    steps: [
      { time: "入学時", slug: "m365", title: "Microsoft 365が無料", text: "これだけで4万円ぶん。" },
      { time: "入学時", slug: "canva", title: "Canvaの有料プランが無料で使える", text: "スライドもポスターも有料素材で。" },
      { time: "入学時", slug: "gemini", title: "GeminiのPlusプランが無料で使える", text: "月額のAIサービスがタダ。" },
      { time: "入学時", slug: "notion", title: "Notionの学生プランが使える", text: "ノートも議事録もここに。" },
      { time: "けがの時", slug: "medical", title: "医療費給付", text: "病院のあとに申請を忘れずに。" },
    ],
  },
];

export default function PlanPage() {
  return (
    <>
      <SearchBar />
      <PageTitle title="回収プラン" lead="ネタを組み合わせて、1日でどこまで回収できるかやってみた。金額は公式の情報を確認しだい追加予定。" />
      <div className="mx-auto flex max-w-[1152px] flex-col gap-[26px] px-4 pt-2.5">
        {plans.map((plan) => (
          <Reveal key={plan.title}>
            <section className="border-[3px] border-ink bg-white px-5 py-8 shadow-hard md:px-10">
              <h2 className="font-rock text-2xl md:text-[26px]" style={{ color: plan.color }}>
                {plan.title}
              </h2>
              <p className="mt-1 text-sm font-black text-muted">{plan.lead}</p>
              <ol className="mt-1.5">
                {plan.steps.map((s, i) => (
                  <Reveal as="li" key={s.slug} delay={i * 70} className="flex gap-3 border-t-2 border-dotted border-line py-3.5">
                    <span className="w-16 shrink-0 text-[15px] font-black text-red">{s.time}</span>
                    <span>
                      <Link href={netaHref(s.slug)} className="font-black underline decoration-2 underline-offset-4 hover:text-red">
                        {s.title}
                      </Link>
                      <span className="mt-0.5 block text-sm text-muted">{s.text}</span>
                    </span>
                  </Reveal>
                ))}
              </ol>
            </section>
          </Reveal>
        ))}
      </div>
      <div className="flex justify-center pt-6 pb-16">
        <Link href="/neta/" className="press flex h-[52px] items-center border-[3px] border-ink bg-yellow px-8 text-base font-black shadow-drop">
          ネタ一覧へ
        </Link>
      </div>
    </>
  );
}
