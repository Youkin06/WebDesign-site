import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CampusData } from "@/components/map/campus-scene";

// 夕暮れ〜夜の演出：空と雲、霞、濡れた道、街灯、走る車

export const MAX_LIGHTS = 96;

// ---- 霞（高さで濃さが変わる霧。太陽の方向は夕日の色に光る） ----
// three.js の霧の処理を差し替える。uniform を渡していない材質では、ふつうの霧と同じになる
export const fogUniforms = {
  fogSunDir: { value: new THREE.Vector3(0, 1, 0) },
  fogSunColor: { value: new THREE.Color() },
  fogHeight: { value: 0.004 },
};

export function installFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = "#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vFogWorld;\n#endif";
  C.fog_vertex = "#ifdef USE_FOG\n vFogDepth = - mvPosition.z;\n vFogWorld = (inverse(viewMatrix) * mvPosition).xyz;\n#endif";
  C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogWorld;
  uniform vec3 fogSunDir;
  uniform vec3 fogSunColor;
  uniform float fogHeight;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
  C.fog_fragment = `#ifdef USE_FOG
  vec3 fd = vFogWorld - cameraPosition;
  float fdist = length(fd);
  vec3 frd = fd / max(fdist, 1e-3);
  #ifdef FOG_EXP2
    float fbase = fogDensity * exp(-fogHeight * cameraPosition.y);
    float fy = frd.y * fdist * fogHeight;
    float finteg = abs(fy) > 1e-3 ? (1.0 - exp(-fy)) / fy : 1.0;
    float fogFactor = 1.0 - exp(-fbase * fdist * finteg);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  float fsun = pow(max(dot(frd, fogSunDir), 0.0), 5.0);
  vec3 fcol = mix(fogColor, fogSunColor, fsun);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fcol, clamp(fogFactor, 0.0, 1.0));
#endif`;
}

// 材質に霞の uniform を足す（onBeforeCompile の中で呼ぶ）
export function addFogUniforms(s: { uniforms: Record<string, THREE.IUniform> }) {
  Object.assign(s.uniforms, fogUniforms);
}

export function withFog<M extends THREE.Material>(mat: M) {
  const prev = mat.onBeforeCompile.bind(mat);
  mat.onBeforeCompile = (s, r) => {
    addFogUniforms(s);
    prev(s, r);
  };
  return mat;
}

// ---- 空（夕焼けのグラデーション、夕日に照らされた雲、夜は星） ----
const NOISE2 = `
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * n2(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}`;

export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uTime: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `uniform vec3 uSun; uniform float uNight; uniform float uTime; varying vec3 vDir;
      ${NOISE2}
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        float sd = max(dot(d, uSun), 0.0);
        vec3 zen = mix(vec3(0.09, 0.13, 0.38), vec3(0.006, 0.01, 0.035), uNight);
        vec3 mid = mix(vec3(0.62, 0.34, 0.58), vec3(0.025, 0.04, 0.1), uNight);
        vec3 hor = mix(vec3(1.6, 0.72, 0.34), vec3(0.09, 0.08, 0.16), uNight);
        float t = clamp(h, 0.0, 1.0);
        // 夕日の側ほど地平線が赤く、反対側は紫に
        float side = smoothstep(-0.2, 0.9, dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSun.x, 0.0, uSun.z))));
        vec3 horC = mix(mix(vec3(0.62, 0.42, 0.7), vec3(0.08, 0.07, 0.15), uNight), hor, side);
        vec3 col = mix(horC, mid, smoothstep(0.0, 0.16, t));
        col = mix(col, zen, smoothstep(0.12, 0.62, t));
        col += vec3(1.8, 0.7, 0.28) * pow(sd, 10.0) * (1.0 - uNight) * 1.3;
        col += vec3(3.0, 1.7, 0.9) * pow(sd, 600.0) * (1.0 - uNight) * 12.0;
        if (h < 0.0) col = mix(horC * 0.75, mid * 0.25, clamp(-h * 5.0, 0.0, 1.0));
        float cov = 0.0;
        if (h > 0.0) {
          vec2 uv = d.xz / (h + 0.1) * 0.9 + vec2(uTime * 0.006, uTime * 0.002);
          float n = fbm(uv * 1.4 + fbm(uv * 0.6 + 3.0) * 1.1);
          cov = smoothstep(0.5, 0.78, n) * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.55, 0.9, h) * 0.6);
          float thick = smoothstep(0.55, 0.95, n);
          vec3 cDark = mix(vec3(0.32, 0.2, 0.36), vec3(0.025, 0.03, 0.055), uNight);
          vec3 cLit = mix(vec3(1.9, 0.85, 0.45), vec3(0.09, 0.1, 0.16), uNight);
          float lit = clamp(0.25 + pow(sd, 2.5) * 1.4 + (1.0 - thick) * 0.6 - h * 0.6, 0.0, 1.0);
          vec3 cc = mix(cDark, cLit, lit);
          // 雲のふちが夕日で光る
          cc += vec3(2.2, 1.0, 0.45) * pow(sd, 6.0) * (1.0 - thick) * (1.0 - uNight) * 1.5;
          col = mix(col, cc, cov * 0.95);
          // 星
          vec2 sp = floor(d.xz / (h + 0.35) * 520.0);
          float st = step(0.9982, h2(sp)) * (0.6 + 0.4 * sin(uTime * 2.0 + h2(sp + 1.0) * 30.0));
          col += vec3(st) * uNight * smoothstep(0.08, 0.4, h) * (1.0 - cov) * 1.6;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---- 道の絵（アスファルト・歩道・白線の場所をキャンバスに塗る） ----
// R：車道、G：歩道・広場、B：白線
export function paintRoadMask(data: CampusData, size: number) {
  const half = data.half;
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const k = size / (half * 2);
  const X = (x: number) => (x + half) * k;
  const Y = (y: number) => (half - y) * k;
  const poly = (p: number[]) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) {
      if (i) g.lineTo(X(p[i]), Y(p[i + 1]));
      else g.moveTo(X(p[i]), Y(p[i + 1]));
    }
    g.closePath();
  };
  const line = (p: number[]) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) {
      if (i) g.lineTo(X(p[i]), Y(p[i + 1]));
      else g.moveTo(X(p[i]), Y(p[i + 1]));
    }
  };
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = "lighter";
  g.lineJoin = g.lineCap = "round";
  // 歩道・広場
  g.strokeStyle = "#00ff00";
  for (const p of data.paths) {
    if (p.w >= 4) continue;
    line(p.pts);
    g.lineWidth = 2.6 * k;
    g.stroke();
  }
  g.fillStyle = "#00ff00";
  data.areas.parking.forEach((p) => {
    poly(p);
    g.fill();
  });
  // 車道
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#ff0000";
  data.roads.forEach((p) => {
    poly(p);
    g.fill();
  });
  g.strokeStyle = "#ff0000";
  for (const p of data.paths) {
    if (p.w < 4) continue;
    line(p.pts);
    g.lineWidth = (p.w + 0.5) * k;
    g.stroke();
  }
  // 白線（広い道の中央の破線）
  g.globalCompositeOperation = "lighter";
  g.strokeStyle = "#0000ff";
  g.lineCap = "butt";
  g.setLineDash([3 * k, 4.5 * k]);
  for (const p of data.paths) {
    if (p.w < 5) continue;
    line(p.pts);
    g.lineWidth = Math.max(1, 0.18 * k);
    g.stroke();
  }
  g.setLineDash([]);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  return tex;
}

// 地面の材質に、濡れた道・水たまり・街灯と車のライトの映り込みを足す
export function wetGround(s: THREE.WebGLProgramParametersWithUniforms, u: { roads: THREE.Texture; lights: THREE.Vector4[]; lightCount: { value: number }; wet: { value: number }; night: { value: number } }) {
  s.uniforms.uRoads = { value: u.roads };
  s.uniforms.uLights = { value: u.lights };
  s.uniforms.uLightCount = u.lightCount;
  s.uniforms.uWet = u.wet;
  s.uniforms.uNightG = u.night;
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      uniform sampler2D uRoads;
      uniform vec4 uLights[${MAX_LIGHTS}];
      uniform int uLightCount;
      uniform float uWet;
      uniform float uNightG;
      float wetMask = 0.0;
      float roadMask = 0.0;
      float puddle = 0.0;
      ${NOISE2}`,
    )
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      vec4 rm = texture2D(uRoads, vMapUv);
      roadMask = rm.r;
      float walk = rm.g * (1.0 - rm.r);
      vec2 wp = vGPos.xz;
      // アスファルト：細かい粒、ひび、つぎはぎ
      float grain = n2(wp * 9.0) * 0.5 + n2(wp * 23.0) * 0.5;
      float patchy = fbm(wp * 0.09);
      float crack = smoothstep(0.03, 0.0, abs(fbm(wp * 0.22) - 0.5)) * smoothstep(0.45, 0.6, fbm(wp * 0.05 + 7.0));
      vec3 asphalt = vec3(0.05, 0.052, 0.058) * (0.75 + grain * 0.5) * (0.8 + patchy * 0.5);
      asphalt *= 1.0 - crack * 0.6;
      // 歩道：タイル
      vec2 tile = fract(wp / vec2(0.6, 0.3) + vec2(floor(wp.y / 0.3) * 0.5, 0.0));
      float joint = smoothstep(0.0, 0.06, tile.x) * smoothstep(1.0, 0.94, tile.x) * smoothstep(0.0, 0.1, tile.y) * smoothstep(1.0, 0.9, tile.y);
      vec3 paving = vec3(0.27, 0.25, 0.23) * (0.85 + h2(floor(wp / vec2(0.6, 0.3))) * 0.3) * mix(0.55, 1.0, joint);
      // 白線（少しかすれる）
      float paint = rm.b * roadMask * smoothstep(0.25, 0.6, n2(wp * 3.0) + 0.3);
      vec3 ground = mix(diffuseColor.rgb, paving, walk);
      ground = mix(ground, asphalt, roadMask);
      ground = mix(ground, vec3(0.75), paint);
      // 水たまり（道と歩道の上だけ）
      float pz = fbm(wp * 0.07 + 11.0) + n2(wp * 0.6) * 0.08;
      puddle = smoothstep(0.56, 0.6, pz) * max(roadMask, walk);
      wetMask = uWet * max(roadMask, walk * 0.85);
      ground *= mix(1.0, 0.55, wetMask);
      ground = mix(ground, vec3(0.012, 0.014, 0.02), puddle * uWet);
      diffuseColor.rgb = ground;`,
    )
    .replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, mix(0.62, 0.22, uWet), max(roadMask, wetMask));
      roughnessFactor = mix(roughnessFactor, 0.02, puddle * uWet);`,
    )
    .replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      {
        // 街灯と車のライト：地面を照らす光だまりと、濡れた路面に縦に伸びる映り込み
        vec3 V = normalize(cameraPosition - vGPos);
        vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0));
        vec3 tv = normalize(vec3(V.x, 0.0, V.z) + 1e-4);
        vec3 bv = cross(vec3(0.0, 1.0, 0.0), tv);
        float camD = distance(cameraPosition, vGPos);
        vec3 acc = vec3(0.0);
        if (camD < 700.0) {
          for (int i = 0; i < ${MAX_LIGHTS}; i++) {
            if (i >= uLightCount) break;
            vec4 lt = uLights[i];
            // w：1 = 街灯、2 = 車の前、3 = 車の後ろ
            vec3 lc = lt.w < 1.5 ? vec3(1.0, 0.62, 0.3) : (lt.w < 2.5 ? vec3(1.0, 0.92, 0.8) : vec3(1.0, 0.06, 0.03));
            float lw = lt.w < 1.5 ? uNightG * 0.55 + 0.35 : 1.0;
            vec3 Ld = lt.xyz - vGPos;
            float d2 = dot(Ld, Ld);
            float rad = lt.w < 1.5 ? 45.0 : (lt.w < 2.5 ? 50.0 : 6.0);
            acc += lc * diffuseColor.rgb * (rad / (d2 + 6.0)) * lw * 2.2;
            vec3 L = Ld * inversesqrt(d2);
            vec3 D = R - L;
            float along = dot(D, tv);
            float across = dot(D, bv);
            float sharp = mix(1.0, 6.0, puddle);
            float streak = exp(-(across * across) * 1800.0 * sharp - (along * along + D.y * D.y) * 22.0 * sharp);
            acc += lc * streak * (0.5 + 0.5 * max(roadMask, wetMask)) * uWet * lw * (lt.w < 1.5 ? 3.0 : 2.4) * max(roadMask, max(wetMask, puddle));
          }
        }
        totalEmissiveRadiance += acc;
      }`,
    );
}

// ---- 街灯（広い道に沿って並べる） ----
export function placeLamps(data: CampusData, heightAt: (x: number, y: number) => number, max: number) {
  const out: THREE.Vector3[] = [];
  for (const p of data.paths) {
    if (p.w < 4) continue;
    let carry = 0;
    let side = 1;
    for (let i = 0; i + 3 < p.pts.length; i += 2) {
      const [x1, y1, x2, y2] = [p.pts[i], p.pts[i + 1], p.pts[i + 2], p.pts[i + 3]];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const nx = -(y2 - y1) / len;
      const ny = (x2 - x1) / len;
      let t = carry;
      while (t < len) {
        const x = x1 + ((x2 - x1) * t) / len + nx * (p.w / 2 + 1.2) * side;
        const y = y1 + ((y2 - y1) * t) / len + ny * (p.w / 2 + 1.2) * side;
        if (Math.abs(x) < data.half - 20 && Math.abs(y) < data.half - 20) out.push(new THREE.Vector3(x, heightAt(x, y), -y));
        side = -side;
        t += 26;
      }
      carry = t - len;
    }
  }
  // キャンパスの真ん中に近いものから使う
  out.sort((a, b) => Math.hypot(a.x + 40, a.z - 40) - Math.hypot(b.x + 40, b.z - 40));
  const kept: THREE.Vector3[] = [];
  for (const v of out) {
    if (kept.length >= max) break;
    if (kept.every((k) => k.distanceToSquared(v) > 14 * 14)) kept.push(v);
  }
  return kept;
}

export function createLampMeshes(scene: THREE.Scene, lamps: THREE.Vector3[]) {
  const pole = new THREE.CylinderGeometry(0.09, 0.14, 6.5, 8);
  pole.translate(0, 3.25, 0);
  const head = new THREE.BoxGeometry(0.9, 0.18, 0.4);
  head.translate(0.35, 6.5, 0);
  const poleMat = withFog(new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.6, roughness: 0.4 }));
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.4).multiplyScalar(6) });
  const poles = new THREE.InstancedMesh(pole, poleMat, lamps.length);
  const heads = new THREE.InstancedMesh(head, headMat, lamps.length);
  const m = new THREE.Matrix4();
  lamps.forEach((p, i) => {
    m.makeTranslation(p.x, p.y, p.z);
    poles.setMatrixAt(i, m);
    heads.setMatrixAt(i, m);
  });
  poles.castShadow = true;
  scene.add(poles, heads);
  return {
    setLevel(v: number) {
      headMat.color.setRGB(1, 0.7, 0.4).multiplyScalar(2 + v * 14);
    },
    dispose() {
      for (const x of [pole, head, poleMat, headMat]) x.dispose();
    },
  };
}

// ---- 車とバス（広い道を行き来する） ----
type Route = { pts: THREE.Vector2[]; lens: number[]; total: number; w: number };

export function createTraffic(scene: THREE.Scene, data: CampusData, heightAt: (x: number, y: number) => number, count: number) {
  const routes: Route[] = [];
  for (const p of data.paths) {
    if (p.w < 5) continue;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < p.pts.length; i += 2) pts.push(new THREE.Vector2(p.pts[i], p.pts[i + 1]));
    const lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = lens[lens.length - 1];
    if (total > 120) routes.push({ pts, lens, total, w: p.w });
  }
  routes.sort((a, b) => b.total - a.total);
  const body = new RoundedBoxGeometry(1, 1, 1, 2, 0.18);
  const bodyMat = withFog(new THREE.MeshPhysicalMaterial({ roughness: 0.25, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const glassMat = withFog(new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, roughness: 0.05, metalness: 0.9 }));
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.85).multiplyScalar(8) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.05, 0.03).multiplyScalar(6) });
  const lamp = new THREE.BoxGeometry(1, 1, 1);
  const n = routes.length ? count : 0;
  const bodies = new THREE.InstancedMesh(body, bodyMat, n);
  const cabins = new THREE.InstancedMesh(body, glassMat, n);
  const heads = new THREE.InstancedMesh(lamp, headMat, n * 2);
  const tails = new THREE.InstancedMesh(lamp, tailMat, n * 2);
  bodies.castShadow = cabins.castShadow = true;
  for (const im of [bodies, cabins, heads, tails]) {
    im.frustumCulled = false;
    scene.add(im);
  }
  const palette = ["#e8e8e8", "#1c1c1f", "#8a1a1a", "#c9c9cc", "#20314f", "#f2f2f2", "#5b6b73", "#d9a520"].map((h) => new THREE.Color(h));
  const cars = Array.from({ length: n }, (_, i) => {
    const r = routes[i % routes.length];
    const bus = i % 6 === 0;
    bodies.setColorAt(i, bus ? new THREE.Color("#f4f1ea") : palette[i % palette.length]);
    return { r, s: (((i * 0.618) % 1) * r.total), dir: i % 2 ? 1 : -1, v: bus ? 7 : 9 + (i % 5) * 1.5, bus };
  });

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const at = (r: Route, s: number) => {
    let k = 1;
    while (k < r.lens.length - 1 && r.lens[k] < s) k++;
    const a = r.pts[k - 1];
    const b = r.pts[k];
    const t = (s - r.lens[k - 1]) / Math.max(1e-3, r.lens[k] - r.lens[k - 1]);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
  };
  const place = (im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, ang: number, w: number, h: number, l: number) => {
    q.setFromAxisAngle(up, ang);
    m.compose(pos.set(x, y, z), q, sc.set(l, h, w));
    im.setMatrixAt(i, m);
  };
  return {
    // 車の位置を進め、路面に映すライトを lights に書き込む
    update(dt: number, lights: THREE.Vector4[], start: number) {
      let li = start;
      cars.forEach((c, i) => {
        c.s += c.v * dt * c.dir;
        if (c.s > c.r.total) {
          c.s = c.r.total;
          c.dir = -1;
        }
        if (c.s < 0) {
          c.s = 0;
          c.dir = 1;
        }
        const p = at(c.r, c.s);
        const len = Math.hypot(p.dx, p.dy) || 1;
        const fx = (p.dx / len) * c.dir;
        const fy = (p.dy / len) * c.dir;
        // 日本は左側通行
        const ox = -fy * (c.r.w / 4);
        const oy = fx * (c.r.w / 4);
        const x = p.x + ox;
        const y = p.y + oy;
        const g = heightAt(x, y);
        const ang = Math.atan2(fy, fx);
        const L = c.bus ? 10.5 : 4.4;
        const H = c.bus ? 2.9 : 1.25;
        const W = c.bus ? 2.5 : 1.75;
        place(bodies, i, x, g + 0.35 + H / 2, -y, ang, W, H, L);
        if (c.bus) place(cabins, i, x, g + 0.35 + H * 0.68, -y, ang, W * 1.01, H * 0.35, L * 0.96);
        else place(cabins, i, x - fx * 0.3, g + 0.35 + H + 0.32, -y + fy * 0.3, ang, W * 0.86, 0.62, L * 0.5);
        for (const sgn of [-1, 1]) {
          const sx = -fy * sgn * W * 0.36;
          const sy = fx * sgn * W * 0.36;
          const j = i * 2 + (sgn > 0 ? 1 : 0);
          place(heads, j, x + fx * L * 0.5 + sx, g + 0.35 + H * 0.35, -(y + fy * L * 0.5 + sy), ang, 0.32, 0.14, 0.06);
          place(tails, j, x - fx * L * 0.5 + sx, g + 0.35 + H * 0.4, -(y - fy * L * 0.5 + sy), ang, 0.32, 0.14, 0.06);
        }
        if (li < MAX_LIGHTS) lights[li++].set(x + fx * (L * 0.5 + 6), g + 0.8, -(y + fy * (L * 0.5 + 6)), 2);
        if (li < MAX_LIGHTS) lights[li++].set(x - fx * L * 0.5, g + 0.7, -(y - fy * L * 0.5), 3);
      });
      for (const im of [bodies, cabins, heads, tails]) im.instanceMatrix.needsUpdate = true;
      if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
      return li;
    },
    dispose() {
      for (const x of [body, bodyMat, glassMat, headMat, tailMat, lamp]) x.dispose();
    },
  };
}
