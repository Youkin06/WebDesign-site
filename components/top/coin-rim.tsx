const C = 200;
const TICKS = 132;
const BEADS = 60;

const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)].map((v) => Math.round(v * 100) / 100);
};

// KV のロゴの後ろで回る、硬貨のフチ。ギザギザと刻印だけが回り、金の光沢は止まったまま
export function CoinRim({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 400" className={className}>
      <defs>
        <linearGradient id="rim-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset="0.35" stopColor="#f5c542" />
          <stop offset="0.65" stopColor="#d99a1e" />
          <stop offset="1" stopColor="#a86a0c" />
        </linearGradient>
        <linearGradient id="rim-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.25" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.78" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.86" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.92" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="rim-face" cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#fffdf2" />
          <stop offset="1" stopColor="#fbefc8" />
        </radialGradient>
        <path id="rim-text" d={`M ${C - 160} ${C} a 160 160 0 1 1 320 0 a 160 160 0 1 1 -320 0`} />
        <mask id="rim-band">
          <circle cx={C} cy={C} r={196} fill="#fff" />
          <circle cx={C} cy={C} r={136} fill="#000" />
        </mask>
      </defs>

      {/* 地の金と、内側の面 */}
      <circle cx={C} cy={C} r={196} fill="url(#rim-gold)" stroke="#1a1a1a" strokeWidth={4} />
      <circle cx={C} cy={C} r={136} fill="url(#rim-face)" stroke="#8a5a0a" strokeWidth={3} />

      {/* 回る部分：ギザギザ・刻印・つぶ */}
      <g className="coin-rim-spin">
        {Array.from({ length: TICKS }, (_, i) => {
          const d = (360 / TICKS) * i;
          const [x1, y1] = polar(181, d);
          const [x2, y2] = polar(194, d);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8a5a0a" strokeWidth={2.4} strokeLinecap="round" />;
        })}
        <circle cx={C} cy={C} r={178} fill="none" stroke="#8a5a0a" strokeWidth={2} />
        <circle cx={C} cy={C} r={143} fill="none" stroke="#8a5a0a" strokeWidth={2} />
        <text fontFamily="var(--font-inter), sans-serif" fontWeight={700} fontSize={17} letterSpacing={3.2} fill="#7a4d06">
          <textPath href="#rim-text">★ SFC GAKUHI KAISHU ★ 1,581,250 YEN ★ SFC GAKUHI KAISHU ★ 4,332 YEN / DAY</textPath>
        </text>
        {Array.from({ length: BEADS }, (_, i) => {
          const [x, y] = polar(139.5, (360 / BEADS) * i);
          return <circle key={i} cx={x} cy={y} r={1.6} fill="#b07a16" />;
        })}
      </g>

      {/* 止まったままの光沢 */}
      <circle cx={C} cy={C} r={196} fill="url(#rim-shine)" mask="url(#rim-band)" />
    </svg>
  );
}
