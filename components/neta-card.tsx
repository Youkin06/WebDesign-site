import Image from "next/image";
import Link from "next/link";
import { LikeCount } from "@/components/like";
import { categories, netaHref, noLabel, thumbMd, type Neta } from "@/lib/neta";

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
          src={thumbMd(neta.slug)}
          alt={neta.title}
          width={760}
          height={428}
          className="aspect-[760/428] w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <span className="px-2 py-px text-[10px] font-black text-white md:px-2.5 md:py-[3px] md:text-xs" style={{ background: cat.color }}>
          {cat.short}
        </span>
        <span className="flex items-center gap-2">
          <span className="text-[11px] font-black text-subtle md:text-[13px]">{noLabel(neta.no)}</span>
          <LikeCount slug={neta.slug} />
        </span>
      </div>
      <p
        className={`mt-1.5 font-black leading-normal group-hover:text-red ${lg ? "font-rock text-[34px] leading-[1.35] font-normal" : "text-[13px] md:text-base"}`}
      >
        {neta.title}
      </p>
    </Link>
  );
}
