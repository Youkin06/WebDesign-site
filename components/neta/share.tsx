"use client";

import { useState } from "react";
import { LikeButton } from "@/components/like";

type Props = {
  slug: string;
  title: string;
};

// いいね・Xでシェア・LINEで送る・リンクをコピー
export function ShareButtons({ slug, title }: Props) {
  const [copied, setCopied] = useState(false);
  const url = () => window.location.href;
  const text = `${title}｜SFC学費回収`;
  const btn = "press inline-flex min-h-[46px] items-center border-[3px] border-ink bg-white px-4 text-sm font-black";

  return (
    <div className="flex flex-wrap gap-2.5">
      <LikeButton slug={slug} />
      <button type="button" className={btn} onClick={() => window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url())}`, "_blank", "noopener")}>
        Xでシェア
      </button>
      <button type="button" className={btn} onClick={() => window.open(`https://line.me/R/share?text=${encodeURIComponent(`${text} ${url()}`)}`, "_blank", "noopener")}>
        LINEで送る
      </button>
      <button
        type="button"
        className={btn}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url());
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          } catch {}
        }}
      >
        {copied ? "コピーしました！" : "リンクをコピー"}
      </button>
    </div>
  );
}
