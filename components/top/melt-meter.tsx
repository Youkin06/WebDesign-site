"use client";

import { useEffect, useState } from "react";
import { PER_DAY } from "@/lib/neta";

function now() {
  const d = new Date();
  const sec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
  return { d, ratio: sec / 86400 };
}

const pad = (n: number) => String(n).padStart(2, "0");

// 0:00 から今この瞬間までに「溶けた」学費。1日分が24時間かけて少しずつ溶ける
export function MeltMeter() {
  const [t, setT] = useState<ReturnType<typeof now> | null>(null);

  useEffect(() => {
    const id = setInterval(() => setT(now()), 50);
    return () => clearInterval(id);
  }, []);

  const yen = t ? PER_DAY * t.ratio : 0;
  const clock = t ? `${pad(t.d.getHours())}:${pad(t.d.getMinutes())}:${pad(t.d.getSeconds())}` : "--:--:--";

  return (
    <div className="flex w-full flex-col items-center gap-1 border-[3px] border-cream bg-meter px-4 pt-2 pb-2.5 md:w-[400px]">
      <div className="flex items-center gap-2">
        <span className="text-[12.5px] font-black text-white">今日すでに溶けた学費</span>
        <span className="bg-red px-2 py-px font-dela text-[11.5px] text-white tabular-nums">{clock}</span>
      </div>
      <p className="font-dela text-[40px] leading-tight text-yellow tabular-nums md:text-[46px]">
        ¥{yen.toLocaleString("ja-JP", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
      <div className="h-2 w-full border-2 border-white bg-white/20">
        <div className="h-full bg-yellow" style={{ width: `${(t?.ratio ?? 0) * 100}%` }} />
      </div>
      <p className="text-center text-[10px] font-bold text-[#d7e0f0]">
        0:00から今この瞬間までの分。1日{Math.round(PER_DAY).toLocaleString()}円が、24時間かけて少しずつ溶けていきます。
      </p>
    </div>
  );
}
