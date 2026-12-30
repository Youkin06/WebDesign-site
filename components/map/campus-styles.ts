import * as THREE from "three";
import type { CampusData } from "@/components/map/campus-scene";
import { addFogUniforms, withFog } from "@/components/map/campus-fx";

import { styleHasNight, type MapStyle } from "@/components/map/map-style";

export { styleHasNight };
export type { MapStyle };

type Pair<T> = [T, T]; // [昼, 夜]

// 地面に塗る色（土地の使われ方ごと）
export type LandPalette = {
  base: string;
  campus: string;
  field: string;
  pitch: string;
  pitchLine: string;
  wood: string;
  parking: string;
  road: string;
  roadEdge: string;
  // 道のふちの太さ（m）
  roadEdgeW: number;
  roadLine: string;
  path: string;
  pathEdge: string;
  water: string;
  // 芝生・林などのふちの線
  areaEdge: string;
  areaEdgeW: number;
};

export type ToonLook = {
  // トゥーンの陰影の段（光の当たり方 -1〜1 を左から右へ並べたもの）
  ramp: number[];
  smooth: boolean;
  land: LandPalette;
  paper: number; // 地面に重ねる紙・筆のムラ
  outside: string;
  wall: string;
  roofs: [string, string, string, string];
  win: string;
  winK: number;
  winLit: string;
  gear: string;
  pickGlow: string;
  pickBoost: number;
  water: string;
  waterLine: string;
  edge: { color: string; width: number } | null;
  tree: {
    outline: string | null;
    width: number;
    trunk: string;
    // 木の色：写真から取った色（HSL）を、そのスタイルの色に寄せる
    leaf: (hsl: { h: number; s: number; l: number }, conifer: boolean, rnd: number) => [number, number, number];
    keep?: number;
    size?: number;
  };
  cars: boolean;
  lamps: boolean;
  sky: 1 | 2 | 3;
  skyTop: Pair<string>;
  skyHor: Pair<string>;
  cloud: Pair<string>;
  cloudShade: Pair<string>;
  skyLine: string;
  sunDisc: string;
  grade: 1 | 2 | 3;
  bloom: Pair<number>;
  sunDay: THREE.Vector3;
  sunNight: THREE.Vector3;
  sun: Pair<string>;
  sunI: Pair<number>;
  hemiSky: Pair<string>;
  hemiGround: Pair<string>;
  hemiI: Pair<number>;
  fog: Pair<string>;
  fogDensity: number;
  // SFC の外を隠す霧の輪に、白い雲のムラを付ける割合（昼だけ）
  mistCloud?: number;
  lampLevel: Pair<number>;
};

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();

export const LOOKS: Record<Exclude<MapStyle, "real">, ToonLook> = {
  // 絵本のような手描きイラスト：やわらかい色、3段の陰影、こげ茶の輪郭線、紙のムラ
  illust: {
    ramp: [0, 0.18, 0.62, 0.86, 1, 1],
    smooth: false,
    land: {
      base: "#a6d277",
      campus: "#bddc86",
      field: "#97cb69",
      pitch: "#7fc05e",
      pitchLine: "#f4f8e8",
      wood: "#7fb45a",
      parking: "#e6d7b4",
      road: "#efe2c4",
      roadEdge: "#a8916b",
      roadEdgeW: 0.9,
      roadLine: "#fffaf0",
      path: "#f3e9cf",
      pathEdge: "#c7b38c",
      water: "#86c9dc",
      areaEdge: "#7a9a55",
      areaEdgeW: 0.7,
    },
    paper: 1,
    outside: "#d2e6b6",
    wall: "#fbf3e2",
    roofs: ["#ec8a66", "#f2bf4f", "#86bde0", "#e9a0a8"],
    win: "#7aa4c4",
    winK: 0.75,
    winLit: "#ffd98a",
    gear: "#e8dcc6",
    pickGlow: "#ffe36b",
    pickBoost: 2.6,
    water: "#7fc4da",
    waterLine: "#e6f7ff",
    edge: { color: "#4a3a30", width: 1.6 },
    tree: {
      outline: "#4a3a30",
      width: 0.06,
      trunk: "#9b6f4e",
      leaf: (c, conifer, r) =>
        conifer ? [0.36 + r * 0.04, 0.34, 0.33 + r * 0.06] : [0.2 + (c.h - 0.2) * 0.3 + r * 0.08, 0.48 + r * 0.1, 0.44 + r * 0.12],
    },
    cars: true,
    lamps: true,
    sky: 1,
    // 昼は低い角度から水色の空にする。夜は紺の空（紙の色に負けないよう濃いめ）
    skyTop: ["#5fb4e8", "#101c48"],
    skyHor: ["#dff0fa", "#2e3b7c"],
    cloud: ["#fffdf6", "#3e4a84"],
    cloudShade: ["#d6e2f2", "#2a3466"],
    skyLine: "#4a3a30",
    sunDisc: "#ffe9a8",
    grade: 1,
    bloom: [0.12, 0.5],
    sunDay: v3(-0.62, 0.62, 0.48),
    sunNight: v3(0.35, 0.55, -0.6),
    sun: ["#fff1d6", "#8ea6ff"],
    sunI: [1.9, 0.5],
    hemiSky: ["#d9e4ff", "#3a4896"],
    hemiGround: ["#e8d6b0", "#1a1a30"],
    hemiI: [1.75, 0.8],
    // 霧は薄く、SFC の外を隠す霧の輪は水色にして、四隅が青空と雲のように見えるようにする
    fog: ["#b4daf1", "#1c2756"],
    fogDensity: 0.00008,
    mistCloud: 0.9,
    lampLevel: [0.15, 0.8],
  },
  // サイトの世界観に合わせたポップ：太い黒フチ、赤・黄・ティール、2段のくっきりした陰影、網点
  pop: {
    ramp: [0, 0, 0, 0, 0.82, 0.82, 1, 1],
    smooth: false,
    land: {
      base: "#7fd05e",
      campus: "#8fda66",
      field: "#6cc653",
      pitch: "#18a38c",
      pitchLine: "#ffffff",
      wood: "#4fb24a",
      parking: "#fff1b8",
      road: "#3b3b40",
      roadEdge: "#1a1a1a",
      roadEdgeW: 1.4,
      roadLine: "#ffd52e",
      path: "#fff7d6",
      pathEdge: "#1a1a1a",
      water: "#18a38c",
      areaEdge: "#1a1a1a",
      areaEdgeW: 1.1,
    },
    paper: 0,
    outside: "#7fd05e",
    wall: "#ffffff",
    roofs: ["#d8261c", "#ffd52e", "#d8261c", "#18a38c"],
    win: "#1a1a1a",
    winK: 0.9,
    winLit: "#ffd52e",
    gear: "#f4f4f4",
    pickGlow: "#ffd52e",
    pickBoost: 3.2,
    water: "#18a38c",
    waterLine: "#ffffff",
    edge: { color: "#1a1a1a", width: 2.6 },
    tree: {
      outline: "#1a1a1a",
      width: 0.09,
      trunk: "#7a4a2a",
      leaf: (_c, conifer, r) => {
        if (conifer) return [0.42, 0.62, 0.3];
        // ところどころ黄色い木を混ぜる
        if (r > 0.93) return [0.13, 0.95, 0.56];
        return [0.27 + r * 0.06, 0.66, 0.42 + r * 0.06];
      },
    },
    cars: true,
    lamps: true,
    sky: 2,
    skyTop: ["#2e9be0", "#101a44"],
    skyHor: ["#8fd0f5", "#2b3f86"],
    cloud: ["#ffffff", "#3c4f96"],
    cloudShade: ["#d9eefc", "#2c3a76"],
    skyLine: "#1a1a1a",
    sunDisc: "#ffd52e",
    grade: 2,
    bloom: [0, 0.55],
    sunDay: v3(-0.55, 0.68, 0.48),
    sunNight: v3(0.35, 0.55, -0.6),
    sun: ["#ffffff", "#a8b8ff"],
    sunI: [2.3, 0.6],
    hemiSky: ["#c4ceff", "#3b4486"],
    hemiGround: ["#ffe9b0", "#23203a"],
    hemiI: [1.5, 0.85],
    // 奥まで色を飛ばさないよう、霧は薄く、空と同じ青に寄せる
    fog: ["#6dbcec", "#1d275a"],
    fogDensity: 0.00006,
    lampLevel: [0.1, 0.8],
  },
  // 白い模型のようなシンプル：白〜淡いグレー、なめらかな陰影、細いグレーの線
  simple: {
    ramp: Array.from({ length: 16 }, (_, i) => Math.max(0, (i / 15) * 2 - 1) ** 0.8),
    smooth: true,
    land: {
      // 地面を一段暗い灰色にして、白い道を浮かび上がらせる
      base: "#d9dde2",
      campus: "#dfe3e7",
      field: "#d7dcd8",
      pitch: "#d2d8d4",
      pitchLine: "#f4f6f8",
      wood: "#d6dbd7",
      parking: "#e4e7ea",
      road: "#ffffff",
      roadEdge: "#8a939d",
      roadEdgeW: 1.0,
      roadLine: "#e3e6ea",
      path: "#fbfbfc",
      pathEdge: "#cfd4da",
      water: "#cddbe5",
      areaEdge: "#cfd5d0",
      areaEdgeW: 0.4,
    },
    paper: 0,
    outside: "#e2e5e8",
    wall: "#fbfbfb",
    roofs: ["#f3f4f5", "#f3f4f5", "#eef0f2", "#f6f6f6"],
    win: "#c9d1d9",
    winK: 0.35,
    winLit: "#ffffff",
    gear: "#e6e8eb",
    pickGlow: "#ffc93a",
    pickBoost: 2.4,
    water: "#c3d5e2",
    waterLine: "#e9f1f7",
    edge: { color: "#7b8591", width: 1.2 },
    tree: {
      outline: null,
      width: 0,
      trunk: "#c9ced3",
      // 木は地面とほぼ同じ明るさで、小さく・まばらにして、背景に引かせる
      // 光が強く当たるぶん、色は地面より暗めにしておくと、描いたときに地面と同じくらいになる
      leaf: (_c, conifer, r) => [0.36, 0.05, (conifer ? 0.68 : 0.71) + r * 0.03],
      keep: 0.22,
      size: 0.6,
    },
    cars: false,
    lamps: false,
    sky: 3,
    skyTop: ["#fdfdfe", "#fdfdfe"],
    skyHor: ["#e7eaee", "#e7eaee"],
    cloud: ["#ffffff", "#ffffff"],
    cloudShade: ["#ffffff", "#ffffff"],
    skyLine: "#8c96a1",
    sunDisc: "#ffffff",
    grade: 3,
    bloom: [0, 0],
    sunDay: v3(-0.5, 0.75, 0.42),
    sunNight: v3(-0.5, 0.75, 0.42),
    sun: ["#ffffff", "#ffffff"],
    sunI: [1.55, 1.55],
    hemiSky: ["#ffffff", "#ffffff"],
    hemiGround: ["#c9ced6", "#c9ced6"],
    hemiI: [2.1, 2.1],
    fog: ["#eceff2", "#eceff2"],
    fogDensity: 0.0002,
    lampLevel: [0, 0],
  },
};

// ---- トゥーンの陰影の段 ----
export function makeRamp(levels: number[], smooth: boolean) {
  const data = new Uint8Array(levels.length * 4);
  levels.forEach((l, i) => data.set([l * 255, l * 255, l * 255, 255], i * 4));
  const t = new THREE.DataTexture(data, levels.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// ---- 地面の絵（土地の使われ方ごとに塗り分けた地図） ----
export function paintLand(cv: HTMLCanvasElement, data: CampusData, p: LandPalette) {
  const size = cv.width;
  const half = data.half;
  const g = cv.getContext("2d")!;
  const k = size / (half * 2);
  const X = (x: number) => (x + half) * k;
  const Y = (y: number) => (half - y) * k;
  const trace = (pts: number[], close: boolean) => {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      if (i) g.lineTo(X(pts[i]), Y(pts[i + 1]));
      else g.moveTo(X(pts[i]), Y(pts[i + 1]));
    }
    if (close) g.closePath();
  };
  g.globalCompositeOperation = "source-over";
  g.setLineDash([]);
  g.lineJoin = g.lineCap = "round";
  g.fillStyle = p.base;
  g.fillRect(0, 0, size, size);
  const area = (list: number[][], fill: string, edge = true) => {
    for (const a of list) {
      trace(a, true);
      g.fillStyle = fill;
      g.fill();
      if (edge && p.areaEdgeW > 0) {
        g.strokeStyle = p.areaEdge;
        g.lineWidth = p.areaEdgeW * k;
        g.stroke();
      }
    }
  };
  area(data.areas.campus, p.campus, false);
  area(data.areas.field, p.field);
  area(data.areas.wood, p.wood);
  area(data.areas.pitch, p.pitch);
  // 運動場の白線（ふちの少し内側）
  g.strokeStyle = p.pitchLine;
  g.lineWidth = 0.5 * k;
  for (const a of data.areas.pitch) {
    const [cx, cy] = [avg(a, 0), avg(a, 1)];
    g.beginPath();
    for (let i = 0; i < a.length; i += 2) {
      const x = cx + (a[i] - cx) * 0.9;
      const y = cy + (a[i + 1] - cy) * 0.9;
      if (i) g.lineTo(X(x), Y(y));
      else g.moveTo(X(x), Y(y));
    }
    g.closePath();
    g.stroke();
  }
  area(data.areas.parking, p.parking);
  area(data.areas.water, p.water);
  // 歩道：ふちを描いてから中を塗る
  const walks = data.paths.filter((q) => q.w < 4);
  const roads = data.paths.filter((q) => q.w >= 4);
  for (const [list, color, extra] of [
    [walks, p.pathEdge, 0.7],
    [walks, p.path, 0],
  ] as const) {
    g.strokeStyle = color;
    for (const q of list) {
      trace(q.pts, false);
      g.lineWidth = (2.4 + extra) * k;
      g.stroke();
    }
  }
  // 車道：ふち → 中 → 中央の破線
  g.fillStyle = p.roadEdge;
  g.strokeStyle = p.roadEdge;
  g.lineWidth = p.roadEdgeW * 2 * k;
  for (const r of data.roads) {
    trace(r, true);
    g.fill();
    g.stroke();
  }
  for (const q of roads) {
    trace(q.pts, false);
    g.lineWidth = (q.w + 0.5 + p.roadEdgeW * 2) * k;
    g.stroke();
  }
  g.fillStyle = p.road;
  g.strokeStyle = p.road;
  for (const r of data.roads) {
    trace(r, true);
    g.fill();
  }
  for (const q of roads) {
    trace(q.pts, false);
    g.lineWidth = (q.w + 0.5) * k;
    g.stroke();
  }
  g.strokeStyle = p.roadLine;
  g.lineCap = "butt";
  g.setLineDash([3 * k, 4 * k]);
  for (const q of roads) {
    if (q.w < 5) continue;
    trace(q.pts, false);
    g.lineWidth = Math.max(1, 0.35 * k);
    g.stroke();
  }
  g.setLineDash([]);
}

function avg(p: number[], o: number) {
  let s = 0;
  for (let i = o; i < p.length; i += 2) s += p[i];
  return s / (p.length / 2);
}

// ---- 材質 ----
const NOISE = `
float sh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sn2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sh2(i), sh2(i + vec2(1, 0)), f.x), mix(sh2(i + vec2(0, 1)), sh2(i + vec2(1, 1)), f.x), f.y);
}`;

export type ToonUniforms = ReturnType<typeof createToonUniforms>;
export function createToonUniforms() {
  return {
    uWallC: { value: new THREE.Color() },
    uRoof0: { value: new THREE.Color() },
    uRoof1: { value: new THREE.Color() },
    uRoof2: { value: new THREE.Color() },
    uRoof3: { value: new THREE.Color() },
    uWinC: { value: new THREE.Color() },
    uWinK: { value: 0 },
    uWinLit: { value: new THREE.Color() },
    uPaper: { value: 0 },
    uWaterLine: { value: new THREE.Color() },
    uToonNight: { value: 0 },
    uToonTime: { value: 0 },
  };
}

export function applyLookUniforms(u: ToonUniforms, L: ToonLook) {
  u.uWallC.value.set(L.wall);
  L.roofs.forEach((c, i) => (u[`uRoof${i}` as "uRoof0"].value as THREE.Color).set(c));
  u.uWinC.value.set(L.win);
  u.uWinK.value = L.winK;
  u.uWinLit.value.set(L.winLit);
  u.uPaper.value = L.paper;
  u.uWaterLine.value.set(L.waterLine);
}

// 建物：壁は窓の並ぶ明るい色、屋根は建物ごとに色を変える（aTone で4色から選ぶ）
export function toonBuildingMaterial(u: ToonUniforms, ramp: THREE.Texture) {
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    addFogUniforms(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aTone;\nvarying float vTone;\nvarying vec3 vTPos;\nvarying vec3 vTNormal;")
      .replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nvTone = aTone;\nvTPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTNormal = normalize(mat3(modelMatrix) * objectNormal);",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vTone; varying vec3 vTPos; varying vec3 vTNormal;
        uniform vec3 uWallC; uniform vec3 uRoof0; uniform vec3 uRoof1; uniform vec3 uRoof2; uniform vec3 uRoof3;
        uniform vec3 uWinC; uniform float uWinK; uniform vec3 uWinLit; uniform float uToonNight;
        float tWin = 0.0; float tLit = 0.0;
        ${NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        if (abs(vTNormal.y) < 0.5) {
          vec2 tt = normalize(vec2(-vTNormal.z, vTNormal.x));
          float along = dot(vTPos.xz, tt);
          float fy = mod(vTPos.y + 0.4, 3.8);
          float fx = mod(along, 3.2);
          float lvl = floor((vTPos.y + 0.4) / 3.8);
          // 窓：角を少し丸めた横長の四角
          float aa = fwidth(fy) + fwidth(fx);
          float band = smoothstep(1.2 - aa, 1.2 + aa, fy) * (1.0 - smoothstep(2.9 - aa, 2.9 + aa, fy));
          float col = smoothstep(0.5 - aa, 0.5 + aa, fx) * (1.0 - smoothstep(2.7 - aa, 2.7 + aa, fx));
          // 1階より下と、屋上のすぐ下には窓を付けない
          tWin = band * col * step(0.5, lvl + 0.5) * uWinK;
          tLit = step(0.62, sh2(vec2(floor(along / 3.2), lvl) + floor(vTPos.xz * 0.01)));
          diffuseColor.rgb = mix(uWallC, uWinC, tWin);
        } else {
          float k = floor(vTone * 4.0);
          vec3 roof = k < 0.5 ? uRoof0 : k < 1.5 ? uRoof1 : k < 2.5 ? uRoof2 : uRoof3;
          diffuseColor.rgb = roof;
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += tWin * tLit * uToonNight * uWinLit * 1.4;",
      );
  };
  return mat;
}

// 地面：塗り分けた地図。イラストのときは紙と筆のムラを重ねる
export function toonGroundMaterial(u: ToonUniforms, map: THREE.Texture, ramp: THREE.Texture) {
  const mat = new THREE.MeshToonMaterial({ map, gradientMap: ramp });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    addFogUniforms(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTPos;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvTPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vTPos;\nuniform float uPaper;\n${NOISE}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        if (uPaper > 0.0) {
          vec2 q = vTPos.xz;
          float brush = sn2(q * vec2(0.08, 0.5)) * 0.5 + sn2(q * 0.35) * 0.3 + sn2(q * 1.7) * 0.2;
          diffuseColor.rgb *= 1.0 + (brush - 0.5) * 0.16 * uPaper;
        }`,
      );
  };
  return mat;
}

// 水面：平らな色に、ゆっくり動く白い波の線
export function toonWaterMaterial(u: ToonUniforms, color: THREE.Color, ramp: THREE.Texture) {
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: ramp });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    addFogUniforms(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTPos;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvTPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vTPos;\nuniform vec3 uWaterLine;\nuniform float uToonTime;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 q = vTPos.xz;
        float t = uToonTime;
        float w = sin(q.x * 0.35 + sn2(q * 0.06 + t * 0.05) * 6.0 + t * 0.6);
        float m = sn2(q * vec2(0.12, 0.3) + vec2(t * 0.03, 0.0));
        float line = smoothstep(0.93, 0.98, w) * smoothstep(0.55, 0.75, m);
        diffuseColor.rgb = mix(diffuseColor.rgb, uWaterLine, line * 0.75);`,
      );
  };
  return mat;
}

export const toonPlain = (color: THREE.ColorRepresentation, ramp: THREE.Texture, extra: THREE.MeshToonMaterialParameters = {}) =>
  withFog(new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra }));

// ---- 空（イラスト：やわらかい雲と太陽、ポップ：放射線と黒フチの雲、シンプル：淡いグラデーション） ----
export function createToonSky() {
  const c = () => ({ value: new THREE.Color() });
  return new THREE.ShaderMaterial({
    uniforms: {
      uStyle: { value: 1 },
      uNight: { value: 0 },
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uTop: c(),
      uHor: c(),
      uCloud: c(),
      uShade: c(),
      uLine: c(),
      uDisc: c(),
      uFog: c(),
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `uniform float uStyle; uniform float uNight; uniform float uTime; uniform vec3 uSun;
      uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uCloud; uniform vec3 uShade; uniform vec3 uLine; uniform vec3 uDisc; uniform vec3 uFog;
      varying vec3 vDir;
      ${NOISE}
      float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * sn2(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        float t = clamp(h, 0.0, 1.0);
        // イラストは低い角度から青くして、最初のカメラからも青空が見えるようにする
        vec3 col = mix(uHor, uTop, smoothstep(0.0, uStyle < 1.5 ? 0.28 : 0.55, t));
        float sd = dot(d, uSun);
        if (uStyle < 2.5 && h > 0.0) {
          vec2 uv = d.xz / (h + 0.12) * 0.75 + vec2(uTime * 0.004, uTime * 0.0015);
          if (uStyle < 1.5) {
            // イラスト：太陽（夜は月）のやわらかい円と光の輪
            float disc = smoothstep(0.9985, 0.9992, sd);
            col = mix(col, mix(col, uDisc, 0.35), smoothstep(0.96, 1.0, sd) * (1.0 - uNight));
            col = mix(col, uDisc, disc);
            // 筆で横に塗ったようなムラ
            col *= 1.0 + (sn2(vec2(d.x * 3.0 + d.z * 2.0, h * 40.0)) - 0.5) * 0.06;
            // もこもこの雲：形はノイズ、影は下側を少し暗い色で塗る
            float n = fbm(uv * 1.2);
            float edgeN = sn2(uv * 14.0) * 0.04;
            float aa = fwidth(n) * 1.5;
            float cov = smoothstep(0.56 - aa, 0.56 + aa, n + edgeN) * smoothstep(0.02, 0.12, h);
            float shade = 1.0 - smoothstep(0.6 - aa, 0.62 + aa, fbm(uv * 1.2 + vec2(0.0, 0.08)) + edgeN);
            vec3 cc = mix(uCloud, uShade, shade * 0.9);
            float rim = smoothstep(0.56 - aa * 2.0, 0.56, n + edgeN) - smoothstep(0.56, 0.56 + aa * 2.0, n + edgeN);
            col = mix(col, cc, cov);
            col = mix(col, uLine, rim * 0.35 * smoothstep(0.02, 0.12, h));
          } else {
            // ポップ：太陽から伸びる放射線、黒フチの平らな雲
            vec3 sp = normalize(uSun);
            vec3 ax = normalize(cross(sp, vec3(0.0, 1.0, 0.0)));
            vec3 ay = cross(ax, sp);
            vec3 rel = d - sp * sd;
            float ang = atan(dot(rel, ay), dot(rel, ax));
            float ray = step(0.5, fract(ang / 6.2832 * 18.0 + uTime * 0.01));
            float near = smoothstep(0.1, 0.95, sd) * (1.0 - uNight);
            col = mix(col, col * 1.12 + 0.03, ray * near * 0.5);
            float disc = step(0.9975, sd);
            float ring = step(0.9962, sd) - disc;
            col = mix(col, uDisc, disc * (1.0 - uNight));
            col = mix(col, uLine, ring * (1.0 - uNight));
            float n = fbm(uv * 1.0);
            float aa = fwidth(n);
            float hz = smoothstep(0.02, 0.1, h);
            float cov = smoothstep(0.6 - aa, 0.6 + aa, n) * hz;
            float line = (smoothstep(0.575 - aa, 0.575 + aa, n) - cov) * hz;
            float shade = smoothstep(0.6, 0.62, fbm(uv * 1.0 + vec2(0.0, 0.06)));
            col = mix(col, mix(uShade, uCloud, shade), cov);
            col = mix(col, uLine, clamp(line, 0.0, 1.0));
          }
          // 星（夜だけ）
          vec2 st = floor(d.xz / (h + 0.35) * 260.0);
          float star = step(0.9965, sh2(st)) * (0.6 + 0.4 * sin(uTime * 2.0 + sh2(st + 1.0) * 30.0));
          col += vec3(1.0, 0.95, 0.7) * star * uNight * smoothstep(0.1, 0.4, h);
          // 月
          vec3 moon = normalize(vec3(-uSun.x, max(0.45, uSun.y), -uSun.z));
          float md = dot(d, moon);
          col = mix(col, vec3(1.0, 0.95, 0.75), smoothstep(0.9988, 0.9993, md) * uNight);
          col += vec3(0.25, 0.25, 0.3) * smoothstep(0.985, 1.0, md) * uNight * 0.5;
        }
        // 地平線のあたりは、地面を隠している霧と同じ色にしてつなげる
        col = mix(col, uFog, 1.0 - smoothstep(-0.02, 0.12, h));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function applySkyLook(sky: THREE.ShaderMaterial, L: ToonLook, nv: number) {
  const u = sky.uniforms;
  u.uStyle.value = L.sky;
  const mix = (k: "uTop" | "uHor" | "uCloud" | "uShade", p: Pair<string>) => {
    (u[k].value as THREE.Color).set(p[0]).lerp(tmp.set(p[1]), nv);
  };
  mix("uTop", L.skyTop);
  mix("uHor", L.skyHor);
  mix("uCloud", L.cloud);
  mix("uShade", L.cloudShade);
  (u.uLine.value as THREE.Color).set(L.skyLine);
  (u.uDisc.value as THREE.Color).set(L.sunDisc);
  u.uNight.value = nv;
}
const tmp = new THREE.Color();

// ---- 画面の仕上げ（イラスト：紙の質感、ポップ：影の網点と鮮やかさ、シンプル：わずかな周辺の暗さ） ----
export function toonGradeShader() {
  return {
    uniforms: { tDiffuse: { value: null }, uStyle: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uDot: { value: 6 }, uNight: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uStyle; uniform vec2 uRes; uniform float uDot; uniform float uNight; varying vec2 vUv;
      ${NOISE}
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        vec2 px = vUv * uRes;
        vec2 q = vUv - 0.5;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (uStyle < 1.5) {
          // 画用紙の目と、水彩のにじみのようなムラ
          float paper = sn2(px * 0.5) * 0.45 + sn2(px * 1.3) * 0.35 + sn2(px * 3.1) * 0.2;
          float blot = sn2(px * 0.012) * 0.6 + sn2(px * 0.03) * 0.4;
          // ムラは 1.0 を中心にして、平均で暗くしない。夜はムラを弱めて、紺の空と窓の明かりを残す
          float pk = 1.0 - uNight * 0.7;
          c *= 1.0 + (paper - 0.5) * 0.07 * pk;
          c = mix(c, c * vec3(1.015, 1.0, 0.985), (0.5 + (blot - 0.5) * 0.6) * pk);
          c = mix(vec3(l), c, mix(1.08, 1.15, uNight));
          c *= 1.0 - dot(q, q) * mix(0.18, 0.3, uNight);
        } else if (uStyle < 2.5) {
          // 鮮やかに。暗いところに網点を打つ（漫画の印刷のように）
          c = mix(vec3(l), c, 1.18);
          vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * px / uDot;
          float r = length(fract(g) - 0.5);
          // 夜は全体が暗いので、網点は控えめにする
          float dotR = clamp((0.5 - l - uNight * 0.25) * 1.1, 0.0, 0.48);
          float aa = 1.2 / uDot;
          float m = (1.0 - smoothstep(dotR - aa, dotR + aa, r)) * step(0.02, dotR);
          c = mix(c, c * 0.62, m);
        } else {
          c = mix(c, c * c * (3.0 - 2.0 * c), 0.15);
          c *= 1.0 - dot(q, q) * 0.18;
        }
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
  };
}
