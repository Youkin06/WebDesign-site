import { readFileSync } from "node:fs";
import { join } from "node:path";

// Figma から書き出したガチャマシンの SVG を、動かせる部品に分ける（ビルドのときに1回だけ）
// - ガラスの中のカプセル（3本の path で1個）を .gm-ball で包み、.gm-balls にまとめる
// - つまみ（中心 170,284 の丸と棒と点）を .gm-knob にまとめて、いちばん上に重ねる
export function machineSvg() {
  const lines = readFileSync(join(process.cwd(), "public/images/gacha-machine.svg"), "utf8").trim().split("\n");
  const open = lines[0].replace("<svg ", '<svg class="gm-svg" aria-hidden="true" ');
  const body = lines.slice(1, -1);
  const dome = body.findIndex((l) => l.startsWith('<path d="M58 118'));
  const highlight = body.findIndex((l) => l.includes('stroke="white"') && l.includes('opacity="0.9"'));
  const isKnob = (l: string) => /^<path d="M(170 314|176 260|170 291)/.test(l);

  const balls = body.slice(dome + 1, highlight);
  const ballGroups: string[] = [];
  for (let i = 0; i < balls.length; i += 3) {
    ballGroups.push(`<g class="gm-ball" style="--i:${i / 3}">${balls.slice(i, i + 3).join("")}</g>`);
  }
  const rest = body.slice(highlight).filter((l) => !isKnob(l));
  const knob = body.filter(isKnob);

  return [
    open,
    ...body.slice(0, dome + 1),
    `<g class="gm-balls">${ballGroups.join("")}</g>`,
    ...rest,
    `<g class="gm-knob">${knob.join("")}</g>`,
    "</svg>",
  ].join("\n");
}
