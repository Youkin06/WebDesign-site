import { allNeta, thumbSm } from "@/lib/neta";

const ROWS = 7;
const PER_ROW = 9;

// KV の背景。サムネを斜めの列に並べ、列ごとに左右交互に流す
export function HeroMosaic() {
  const slugs = allNeta.map((n) => n.slug);
  const rows = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: PER_ROW }, (_, i) => slugs[(r * 5 + i * 4) % slugs.length]),
  );

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 flex w-[2600px] -translate-x-1/2 -translate-y-1/2 -rotate-[14deg] flex-col gap-3 md:w-[3600px] md:gap-5">
        {rows.map((row, r) => (
          <div key={r} className="flex overflow-visible">
            <div
              className={`mosaic-track flex shrink-0 gap-3 pr-3 md:gap-5 md:pr-5 ${r % 2 ? "mosaic-right" : "mosaic-left"}`}
              style={{ animationDuration: `${70 + (r % 3) * 15}s` }}
            >
              {[...row, ...row].map((slug, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={thumbSm(slug)}
                  alt=""
                  loading={r < 5 ? "eager" : "lazy"}
                  decoding="async"
                  className="h-[100px] w-[178px] shrink-0 rounded-[4px] object-cover md:h-[172px] md:w-[306px]"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
