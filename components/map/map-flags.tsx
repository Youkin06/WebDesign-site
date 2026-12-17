import { countOf, places } from "@/lib/places";

// 地図の上に重ねる赤い旗。★の数は、その建物のネタの本数から出す
export function MapFlags() {
  return (
    <svg aria-hidden viewBox="0 0 1028 661" className="pointer-events-none absolute inset-0 h-full w-full">
      <style>{`
        @keyframes flag-wave { 0%,100% { transform: skewY(0deg); } 50% { transform: skewY(-4deg); } }
        .map-flag { transform-box: fill-box; transform-origin: 0 50%; animation: flag-wave 1.6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .map-flag { animation: none; } }
      `}</style>
      {places
        .filter((p) => p.spot && countOf(p.key) > 0)
        .map((p, i) => {
          const { x, y } = p.spot!;
          return (
            <g key={p.key}>
              <rect x={x - 14} y={y - 30.5} width={3} height={30} fill="#1a1a1a" />
              <g className="map-flag" style={{ animationDelay: `${i * 0.2}s` }}>
                <rect x={x - 10} y={y - 29.5} width={30} height={17} fill="#d8261c" stroke="#1a1a1a" strokeWidth={2} />
                <text x={x + 5} y={y - 17} textAnchor="middle" fontSize={11} fontWeight={900} fill="#fff" fontFamily="var(--font-zen-kaku)">
                  ★{countOf(p.key)}
                </text>
              </g>
            </g>
          );
        })}
    </svg>
  );
}
