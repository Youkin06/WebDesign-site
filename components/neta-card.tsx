import Image from "next/image";
import Link from "next/link";
import { LikeCount } from "@/components/like";
import { categories, netaHref, noLabel, thumb, type Neta } from "@/lib/neta";

type Props = {
  neta: Neta;
  size?: "md" | "lg";
};

// サムネ・カテゴリ・番号・タイトル・編集部・いいね のカード
export function NetaCard({ neta, size = "md" }: Props) {
  const cat = categories[neta.category];
  const lg = size === "lg";
  return (
    <Link href={netaHref(neta.slug)} className="group block">
      <div className="overflow-hidden rounded-[4px] bg-white">
        <Image
          src={thumb(neta.slug)}
          alt={neta.title}
          width={760}
          height={428}
          className="aspect-[760/428] w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <span className="px-2.5 py-[3px] text-xs font-black text-white" style={{ background: cat.color }}>
          {cat.short}
        </span>
        <span className="text-[13px] font-black text-subtle">{noLabel(neta.no)}</span>
      </div>
      <p
        className={`mt-1.5 font-black leading-normal group-hover:text-red ${lg ? "font-rock text-[34px] leading-[1.35] font-normal" : "text-base"}`}
      >
        {neta.title}
      </p>
      <div className="mt-1.5 flex items-center gap-[7px]">
        <span className="grid size-6 place-items-center rounded-full bg-navy font-rock text-[11px] text-white">A</span>
        <span className="text-[13px] font-bold text-muted">{neta.author}</span>
        <span className="ml-auto">
          <LikeCount slug={neta.slug} />
        </span>
      </div>
    </Link>
  );
}
