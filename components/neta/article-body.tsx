import Image from "next/image";
import type { Block } from "@/lib/neta";

// Figma の記事本文ブロックをそのまま並べる
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-3 text-base leading-[1.75] font-medium">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return (
              <p key={i} className="wrap-anywhere whitespace-pre-line">
                {b.text}
              </p>
            );
          case "h2":
            return (
              <h2 key={i} className="mt-4 flex items-center gap-2.5 font-rock text-2xl">
                <span className="h-[34px] w-1.5 shrink-0 bg-red" />
                {b.text}
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="mt-3 font-rock text-xl">
                {b.text}
              </h3>
            );
          case "big":
            return (
              <p key={i} className="font-dela text-[30px] leading-tight text-red md:text-[38px]">
                {b.text}
              </p>
            );
          case "quote":
            return (
              <p key={i} className="mt-2 font-yusei text-xl md:text-2xl">
                {b.text}
              </p>
            );
          case "formula":
            return (
              <p key={i} className="text-center text-base font-black whitespace-pre-line md:text-lg">
                {b.text}
              </p>
            );
          case "label":
            return (
              <span key={i} className="mt-2 self-start bg-red px-3 py-0.5 text-[13px] font-black text-white">
                {b.text}
              </span>
            );
          case "value":
            return (
              <div key={i} className="my-2 text-center text-red">
                <p className="text-base font-black md:text-lg">{b.label}</p>
                <p className="text-[36px] leading-tight font-black md:text-[48px]">{b.value}</p>
              </div>
            );
          case "rating": {
            // 「初心者」「中級者」の星は出さない。年間バリューと回収率だけを、大きく中央に
            const rows = b.rows.filter((r) => !/^(初心者|中級者)/.test(r.label));
            if (!rows.length) return null;
            return (
              <dl key={i} className="my-2 flex flex-wrap justify-center gap-x-10 gap-y-3 text-center">
                {rows.map((r) => (
                  <div key={r.label}>
                    <dt className="text-sm font-bold md:text-base">{r.label}</dt>
                    <dd className="text-[26px] leading-tight font-black md:text-[32px]">{r.value}</dd>
                  </div>
                ))}
              </dl>
            );
          }
          case "points":
            return (
              <dl key={i} className="grid grid-cols-[130px_1fr] gap-x-2 gap-y-1.5 border-[3px] border-ink bg-note px-4 py-3.5 shadow-hard-sm">
                {b.rows.map((r) => (
                  <div key={r.label} className="contents">
                    <dt className="text-[12.5px] font-bold text-muted">{r.label}</dt>
                    <dd className="text-[15px] font-black">{r.value}</dd>
                  </div>
                ))}
              </dl>
            );
          case "hashtags":
            return (
              <div key={i} className="flex flex-wrap gap-2">
                {b.tags.map((t) => (
                  <span key={t} className="rounded-full border-[1.5px] border-[#2f80ed] bg-white px-2.5 py-0.5 text-[12.5px] font-black text-[#2f80ed]">
                    #{t}
                  </span>
                ))}
              </div>
            );
          case "table":
            return (
              <div key={i} className="overflow-x-auto">
                <table className="w-full border-collapse text-[13.5px] font-bold">
                  <thead>
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} className="border border-ink bg-ink px-2 py-1.5 text-left font-black whitespace-nowrap text-white">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className={j % 2 ? "bg-stripe" : "bg-white"}>
                        {r.map((c, k) => (
                          <td key={k} className="border border-ink px-2 py-1.5">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "photo":
            return (
              <figure key={i} className="border-[3px] border-ink bg-white shadow-hard-sm">
                <Image src={b.src} alt={b.caption || "記事の写真"} width={b.w} height={b.h} className="w-full" />
                {b.caption && <figcaption className="border-t border-ink px-2.5 py-1.5 text-[12.5px] font-bold text-muted">{b.caption}</figcaption>}
              </figure>
            );
          case "gear":
            return (
              <ul key={i} className="grid gap-4 md:grid-cols-2">
                {b.items.map((g) => (
                  <li key={g.name} className="flex border-[3px] border-ink bg-white shadow-hard-sm md:flex-col">
                    <div className={`relative w-[40%] shrink-0 overflow-hidden md:aspect-[8/5] md:w-full ${g.dark ? "bg-[#0a0a0a]" : ""}`}>
                      <Image src={g.src} alt={g.name} width={g.w} height={g.h} className="absolute inset-0 h-full w-full object-contain" style={{ scale: g.zoom }} />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1 border-l border-ink px-3 py-2.5 md:border-t md:border-l-0">
                      {/* 狭い画面では「・」のところで改行する */}
                      <p className="text-[12px] font-bold text-muted">
                        {g.kind.split(/(?<=・)/).map((part) => (
                          <span key={part} className="inline-block">
                            {part}
                          </span>
                        ))}
                      </p>
                      <p className="text-[16px] leading-snug font-black">{g.name}</p>
                      <p className="text-[13px] leading-[1.65]">{g.text}</p>
                      <dl className="mt-auto grid grid-cols-[auto_1fr] gap-x-2 border-t border-line pt-1.5 text-[13px] leading-snug">
                        <dt className="font-bold text-muted">定価</dt>
                        <dd className="font-black">{g.listPrice}</dd>
                        {g.price && (
                          <>
                            <dt className="font-bold text-muted">販売価格</dt>
                            <dd className="font-black">
                              {g.price}
                              <span className="block text-[11.5px] font-bold text-muted">{g.shop}</span>
                            </dd>
                          </>
                        )}
                      </dl>
                      <p className="text-[11px] font-bold text-muted">写真：{g.credit}</p>
                    </div>
                  </li>
                ))}
              </ul>
            );
          case "hr":
            return <hr key={i} className="my-2 h-[3px] border-0 bg-line" />;
        }
      })}
    </div>
  );
}
