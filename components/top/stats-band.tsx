import Link from "next/link";
import { MeltMeter } from "@/components/top/melt-meter";
import { allNeta } from "@/lib/neta";

const stats = [
  { label: "SFCの学費", value: "年158万円", bg: "bg-cream", text: "text-ink" },
  { label: "1日あたり", value: "約4,300円", bg: "bg-yellow", text: "text-[#e2365b]" },
  { label: "取り返すネタ", value: `${allNeta.length}本`, bg: "bg-cream", text: "text-ink" },
];

export function StatsBand() {
  return (
    <section className="bg-charcoal px-4 py-6 md:py-[22px]">
      <div className="mx-auto flex max-w-[1126px] flex-col items-center gap-4 md:flex-row md:gap-5">
        <div className="grid w-full grid-cols-3 gap-2 md:flex md:w-auto md:gap-[11px]">
          {stats.map((s, i) => (
            <div
              key={s.label}
              style={{ animationDelay: `${0.8 + i * 0.12}s` }}
              className={`animate-pop-in border-[2.7px] border-[#11161a] px-2.5 py-1.5 shadow-[4px_4px_0_#000] md:px-3.5 md:py-[7px] ${s.bg}`}
            >
              <p className="text-[10px] font-black md:text-[10.7px]">{s.label}</p>
              <p className={`font-dela text-base leading-snug whitespace-nowrap md:text-[25px] ${s.text}`}>{s.value}</p>
            </div>
          ))}
        </div>
        <MeltMeter />
        <Link
          href="/map/"
          className="press flex h-[54px] w-full items-center justify-center border-[2.7px] border-[#11161a] bg-cream font-rock text-[17px] shadow-[4px_4px_0_#000] md:h-[50px] md:w-[180px]"
        >
          マップで探す
        </Link>
      </div>
      <p className="sr-only">出典：慶應義塾 2026年度 大学学部学費（在学生の年間学費 1,581,250円）</p>
    </section>
  );
}
