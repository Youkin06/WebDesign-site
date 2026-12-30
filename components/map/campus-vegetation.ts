import { Tree } from "@dgreenheck/ez-tree";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { addFogUniforms, withFog } from "@/components/map/campus-fx";

// public/models/sfc-trees.json の形（tools/plateau/build-vegetation.py が作る）
// [x（東, m）, y（北, m）, 樹冠の半径（m）, 種類（0=広葉樹、1=針葉樹）, 写真の色]
export type TreeRow = [number, number, number, number, string];

type Env = {
  scene: THREE.Scene;
  heightAt: (x: number, y: number) => number;
  time: { value: number };
  small: boolean;
};

// トゥーン調のスタイルで使う木の見た目
export type ToonTreeLook = {
  ramp: THREE.Texture;
  outline: string | null;
  width: number;
  trunk: string;
  leaf: (hsl: { h: number; s: number; l: number }, conifer: boolean, rnd: number) => [number, number, number];
  keep?: number; // 残す木の割合（0〜1、省くと全部）
  size?: number; // 木の大きさの倍率（省くと 1）
};

// ---- 木 ----
// 近くは枝と葉まで作り込んだ木、少し遠くは枝を減らした木、遠くは形だけの軽い木にする
export function createTrees(rows: TreeRow[], env: Env) {
  const { scene, heightAt, time, small } = env;
  const near = small ? 55 : 110;
  const mid = small ? 160 : 320;

  const kinds = [
    { presets: ["Oak Medium", "Ash Medium"], conifer: false },
    { presets: ["Pine Medium"], conifer: true },
  ];
  type Variant = {
    rows: TreeRow[];
    detail: THREE.InstancedMesh[];
    simple: THREE.InstancedMesh[];
    proxy: THREE.InstancedMesh;
    mDetail: Float32Array;
    mProxy: Float32Array;
    mTrunk: Float32Array;
    colors: Float32Array;
    conifer: boolean;
  };
  const variants: Variant[] = [];
  const disposables: { dispose: () => void }[] = [];

  const leafMat = (map: THREE.Texture | null, alphaTest: number) => {
    const mat = new THREE.MeshStandardMaterial({ map, alphaTest, side: THREE.DoubleSide, roughness: 0.7, metalness: 0 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      addFogUniforms(s);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <begin_vertex>", SWAY);
      // 葉の画像は明るさだけ使い、色は航空写真から取った色（instanceColor）にする
      s.fragmentShader = s.fragmentShader.replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
          vec4 leafTex = texture2D(map, vMapUv);
          diffuseColor.rgb *= vec3(dot(leafTex.rgb, vec3(0.3, 0.59, 0.11))) * 2.6;
          diffuseColor.a *= leafTex.a;
        #endif`,
      );
    };
    disposables.push(mat);
    return mat;
  };

  const buildTree = (preset: string, seed: number, levels: number) => {
    const t = new Tree();
    t.loadPreset(preset);
    t.options.seed = seed;
    t.options.branch.levels = Math.min(t.options.branch.levels, levels);
    if (levels < 3) {
      t.options.leaves.count = Math.round(t.options.leaves.count * 1.3);
      t.options.leaves.size *= 1.6;
    }
    t.generate();
    return t;
  };

  kinds.forEach((kind, ki) => {
    kind.presets.forEach((preset, pi) => {
      const mine = rows.filter((r, i) => r[3] === (kind.conifer ? 1 : 0) && i % kind.presets.length === pi);
      if (!mine.length) return;
      const hi = buildTree(preset, 2000 + ki * 10 + pi, 3);
      const lo = buildTree(preset, 2000 + ki * 10 + pi, 2);
      const box = new THREE.Box3().setFromObject(hi);
      const crownR = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
      const treeH = box.max.y - box.min.y;

      const bark = hi.branchesMesh.material as THREE.MeshPhongMaterial & { roughnessMap?: THREE.Texture | null };
      const leaf = hi.leavesMesh.material as THREE.MeshPhongMaterial;
      const barkMat = new THREE.MeshStandardMaterial({ map: bark.map, normalMap: bark.normalMap, roughnessMap: bark.roughnessMap, color: bark.color, roughness: 1 });
      barkMat.onBeforeCompile = (s) => {
        s.uniforms.uTime = time;
      addFogUniforms(s);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", SWAY);
      };
      disposables.push(barkMat);
      const leaves = leafMat(leaf.map, leaf.alphaTest || 0.5);
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaf.map, alphaTest: leaves.alphaTest });
      disposables.push(depth);

      const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, isLeaf: boolean) => {
        const im = new THREE.InstancedMesh(geo, mat, mine.length);
        im.count = 0;
        im.castShadow = true;
        im.receiveShadow = true;
        im.frustumCulled = false;
        if (isLeaf) {
          im.customDepthMaterial = depth;
          im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 3), 3);
        }
        scene.add(im);
        return im;
      };
      const detail = [inst(hi.branchesMesh.geometry, barkMat, false), inst(hi.leavesMesh.geometry, leaves, true)];
      const simple = [inst(lo.branchesMesh.geometry, barkMat, false), inst(lo.leavesMesh.geometry, leaves, true)];

      // 遠くの木：こぶのある球（広葉樹）か円すい（針葉樹）
      const proxyGeo = kind.conifer ? new THREE.ConeGeometry(1, 1, 9, 3) : lumpySphere();
      if (kind.conifer) proxyGeo.translate(0, 0.5, 0);
      const proxyMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
      proxyMat.onBeforeCompile = (s) => {
        addFogUniforms(s);
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vLeafPos;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLeafPos = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;");
        // 葉の粒のような明暗を付ける
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", `#include <common>\nvarying vec3 vLeafPos;\n${NOISE}`)
          .replace("#include <color_fragment>", "#include <color_fragment>\nfloat lf = vnoise(vLeafPos * 1.3) * 0.5 + vnoise(vLeafPos * 3.7) * 0.3 + vnoise(vLeafPos * 9.0) * 0.2;\ndiffuseColor.rgb *= 0.35 + lf * lf * 1.3;");
      };
      disposables.push(proxyGeo, proxyMat);
      const proxy = new THREE.InstancedMesh(proxyGeo, proxyMat, mine.length);
      proxy.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 3), 3);
      proxy.count = 0;
      proxy.castShadow = proxy.receiveShadow = true;
      proxy.frustumCulled = false;
      scene.add(proxy);

      // 1 本ずつの行列と色を先に作っておく
      const mDetail = new Float32Array(mine.length * 16);
      const mProxy = new Float32Array(mine.length * 16);
      const mTrunk = new Float32Array(mine.length * 16);
      const colors = new Float32Array(mine.length * 3);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const up = new THREE.Vector3(0, 1, 0);
      const c = new THREE.Color();
      mine.forEach(([x, y, r, , hex], i) => {
        const g = heightAt(x, y) - 0.3;
        const k = r / crownR;
        const rot = hash(x * 3.1 + y * 7.7) * Math.PI * 2;
        q.setFromAxisAngle(up, rot);
        m.compose(new THREE.Vector3(x, g, -y), q, new THREE.Vector3(k, k * (0.9 + hash(x + y) * 0.25), k));
        m.toArray(mDetail, i * 16);
        const h = treeH * k;
        if (kind.conifer) m.compose(new THREE.Vector3(x, g + h * 0.18, -y), q, new THREE.Vector3(r * 0.85, h * 0.82, r * 0.85));
        else m.compose(new THREE.Vector3(x, g + h * 0.62, -y), q, new THREE.Vector3(r, h * 0.36, r));
        m.toArray(mProxy, i * 16);
        // トゥーンの木の幹：根元から葉の中まで
        m.compose(new THREE.Vector3(x, g, -y), q, new THREE.Vector3(r * 0.12, h * (kind.conifer ? 0.3 : 0.55), r * 0.12));
        m.toArray(mTrunk, i * 16);
        // 写真の色は影や地面が混ざって暗いので、明るさを上げて少し鮮やかにする
        c.set(hex);
        const hsl = { h: 0, s: 0, l: 0 };
        c.getHSL(hsl);
        // 針葉樹は写真だと青黒く写るので、深い緑に寄せる
        if (kind.conifer) c.setHSL(0.28 + (hsl.h - 0.28) * 0.2, 0.32, Math.min(0.3, hsl.l * 1.3 + 0.05));
        else c.setHSL(hsl.h > 0.6 ? 0.12 : hsl.h, Math.min(0.75, hsl.s * 1.05 + 0.04), Math.min(0.55, hsl.l * 1.45 + 0.05));
        c.toArray(colors, i * 3);
      });
      variants.push({ rows: mine, detail, simple, proxy, mDetail, mProxy, mTrunk, colors, conifer: kind.conifer });
      for (const t of [hi, lo]) t.remove(...t.children);
    });
  });

  // ---- トゥーン調の木：もこもこの球（針葉樹は2段の円すい）と幹。輪郭は裏返した少し大きい形で描く ----
  type ToonSet = { canopy: THREE.InstancedMesh; outline: THREE.InstancedMesh; trunk: THREE.InstancedMesh; v: Variant };
  let toon: { sets: ToonSet[]; canopyMat: THREE.MeshToonMaterial; trunkMat: THREE.MeshToonMaterial; lineMat: THREE.MeshBasicMaterial; width: { value: number } } | null = null;
  let toonOn = false;
  const buildToon = (ramp: THREE.Texture) => {
    const width = { value: 0.06 };
    const canopyMat = withFog(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp }));
    const trunkMat = withFog(new THREE.MeshToonMaterial({ color: 0x9b6f4e, gradientMap: ramp }));
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
    lineMat.onBeforeCompile = (s) => {
      addFogUniforms(s);
      s.uniforms.uW = width;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += normal * uW;");
    };
    const blob = toonBlob(small ? 1 : 2);
    const cone = toonCone();
    const trunkGeo = new THREE.CylinderGeometry(0.55, 0.8, 1, 6, 1, true);
    trunkGeo.translate(0, 0.5, 0);
    disposables.push(canopyMat, trunkMat, lineMat, blob, cone, trunkGeo);
    const sets = variants.map((v) => {
      const geo = v.conifer ? cone : blob;
      const n = v.rows.length;
      const canopy = new THREE.InstancedMesh(geo, canopyMat, n);
      (canopy.instanceMatrix.array as Float32Array).set(v.mProxy);
      canopy.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      const outline = new THREE.InstancedMesh(geo, lineMat, n);
      outline.instanceMatrix = canopy.instanceMatrix;
      const trunk = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
      (trunk.instanceMatrix.array as Float32Array).set(v.mTrunk);
      canopy.castShadow = canopy.receiveShadow = trunk.castShadow = trunk.receiveShadow = true;
      for (const im of [canopy, outline, trunk]) {
        im.frustumCulled = false;
        im.visible = false;
        im.instanceMatrix.needsUpdate = true;
        scene.add(im);
      }
      return { canopy, outline, trunk, v };
    });
    toon = { sets, canopyMat, trunkMat, lineMat, width };
    return toon;
  };
  const setLook = (look: ToonTreeLook | null) => {
    toonOn = !!look;
    for (const v of variants) for (const im of [...v.detail, ...v.simple, v.proxy]) im.visible = !look;
    if (!look) {
      toon?.sets.forEach((t) => [t.canopy, t.outline, t.trunk].forEach((im) => (im.visible = false)));
      last.set(Infinity, 0, 0);
      return;
    }
    const t = toon ?? buildToon(look.ramp);
    t.canopyMat.gradientMap = t.trunkMat.gradientMap = look.ramp;
    t.trunkMat.color.set(look.trunk);
    t.lineMat.color.set(look.outline ?? "#000");
    t.width.value = look.width;
    const c = new THREE.Color();
    const hsl = { h: 0, s: 0, l: 0 };
    const keep = look.keep ?? 1;
    const size = look.size ?? 1;
    for (const s of t.sets) {
      const arr = s.canopy.instanceColor!.array as Float32Array;
      // 木の数と大きさ：毎回もとの行列から作り直すので、スタイルを戻すと元どおりになる
      const cm = s.canopy.instanceMatrix.array as Float32Array;
      const tm = s.trunk.instanceMatrix.array as Float32Array;
      cm.set(s.v.mProxy);
      tm.set(s.v.mTrunk);
      if (keep < 1 || size !== 1) {
        s.v.rows.forEach(([x, y], i) => {
          const k = hash(x * 5.1 + y * 0.7) < keep ? size : 0;
          for (const m of [cm, tm]) for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m[i * 16 + j] *= k;
        });
      }
      s.canopy.instanceMatrix.needsUpdate = s.trunk.instanceMatrix.needsUpdate = true;
      s.v.rows.forEach(([x, y], i) => {
        c.fromArray(s.v.colors, i * 3).getHSL(hsl);
        c.setHSL(...look.leaf(hsl, s.v.conifer, hash(x * 1.7 + y * 3.3)));
        c.toArray(arr, i * 3);
      });
      s.canopy.instanceColor!.needsUpdate = true;
      s.canopy.visible = s.trunk.visible = true;
      s.outline.visible = !!look.outline;
    }
  };

  const last = new THREE.Vector3(Infinity, 0, 0);
  const update = (cam: THREE.Vector3, force = false) => {
    if (toonOn) return false;
    // 木の作り分けを変えたら true を返す（影を描き直すため）。少し動いたくらいでは変えない
    if (!force && cam.distanceToSquared(last) < 100) return false;
    last.copy(cam);
    for (const v of variants) {
      let a = 0;
      let b = 0;
      let p = 0;
      const [dB, dL] = v.detail;
      const [sB, sL] = v.simple;
      v.rows.forEach(([x, y], i) => {
        const dx = x - cam.x;
        const dz = -y - cam.z;
        const d = Math.sqrt(dx * dx + dz * dz + cam.y * cam.y * 0.25);
        if (d < near) {
          copyMatrix(v.mDetail, i, dB, a);
          copyMatrix(v.mDetail, i, dL, a);
          copyColor(v.colors, i, dL, a);
          a++;
        } else if (d < mid) {
          copyMatrix(v.mDetail, i, sB, b);
          copyMatrix(v.mDetail, i, sL, b);
          copyColor(v.colors, i, sL, b);
          b++;
        } else {
          copyMatrix(v.mProxy, i, v.proxy, p);
          copyColor(v.colors, i, v.proxy, p);
          p++;
        }
      });
      for (const [im, count] of [
        [dB, a],
        [dL, a],
        [sB, b],
        [sL, b],
        [v.proxy, p],
      ] as const) {
        im.count = count;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }
    return true;
  };

  return {
    update,
    setLook,
    dispose() {
      disposables.forEach((d) => d.dispose());
      toon?.sets.forEach((t) => [t.canopy, t.outline, t.trunk].forEach((im) => im.dispose()));
    },
  };
}

// ---- 草 ----
// 芝生の場所（sfc-grass.png）に、1 本ずつの草を何十万本も立てる。風で揺れ、遠くでは消える
export function createGrass(mask: HTMLImageElement, photo: (x: number, y: number) => [number, number, number], half: number, env: Env) {
  const { scene, heightAt, time, small } = env;
  const M = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = M;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(mask, 0, 0, M, M);
  const px = ctx.getImageData(0, 0, M, M).data;
  const cell = (half * 2) / M;
  const perM2 = small ? 2 : 6;

  const pos: number[] = [];
  const par: number[] = [];
  const col: number[] = [];
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let j = 0; j < M; j++) {
    for (let i = 0; i < M; i++) {
      const v = px[(j * M + i) * 4] / 255;
      if (v < 0.2) continue;
      const count = Math.round(v * perM2 * cell * cell * (0.7 + rnd() * 0.6));
      for (let k = 0; k < count; k++) {
        const x = (i + rnd()) * cell - half;
        const y = half - (j + rnd()) * cell;
        pos.push(x, heightAt(x, y) - 0.05, -y);
        par.push(0.16 + rnd() * 0.24, 0.07 + rnd() * 0.05, rnd() * Math.PI * 2, rnd());
        // 写真の色（暗いところは影なので、少し明るくそろえる）
        const [r, g, b] = photo(x, y);
        const l = 0.3 * r + 0.59 * g + 0.11 * b;
        const k = Math.max(1, 0.12 / Math.max(l, 0.01));
        col.push(r * k, g * k, b * k);
      }
    }
  }

  // 草 1 本：根元が太く先が細い 4 段の帯
  const blade = new THREE.BufferGeometry();
  const bp: number[] = [];
  const steps = 4;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const w = 0.5 * Math.pow(1 - t, 0.7);
    if (s < steps) bp.push(-w, t, 0, w, t, 0);
    else bp.push(0, 1, 0);
  }
  const idx: number[] = [];
  for (let s = 0; s < steps - 1; s++) {
    const a = s * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  idx.push((steps - 1) * 2, (steps - 1) * 2 + 1, steps * 2);
  blade.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
  blade.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(bp.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  blade.setIndex(idx);

  const geo = new THREE.InstancedBufferGeometry();
  geo.index = blade.index;
  geo.setAttribute("position", blade.attributes.position);
  geo.setAttribute("normal", blade.attributes.normal);
  geo.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("aPar", new THREE.InstancedBufferAttribute(new Float32Array(par), 4));
  geo.setAttribute("aCol", new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
  geo.instanceCount = pos.length / 3;

  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
      addFogUniforms(s);
    s.uniforms.uFade = { value: new THREE.Vector2(small ? 40 : 70, small ? 90 : 170) };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        uniform vec2 uFade;
        attribute vec3 aPos;
        attribute vec4 aPar;
        attribute vec3 aCol;
        varying vec3 vGrass;
        mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        "vec3 objectNormal = normalize(mix(rotY(aPar.z) * vec3(0.0, 0.0, 1.0), vec3(0.0, 1.0, 0.0), 0.88));",
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 p = vec3(position.x * aPar.y, position.y * aPar.x, 0.0);
        float gust = sin(uTime * 1.3 + aPos.x * 0.08 + aPos.z * 0.05) * 0.5 + 0.5;
        float sway = (gust * 0.55 + sin(uTime * 3.1 + aPar.w * 6.28) * 0.12 + 0.15) * aPar.x;
        p.z += sway * position.y * position.y;
        p.y -= sway * 0.3 * position.y * position.y;
        float d = distance(cameraPosition, aPos);
        float fade = 1.0 - smoothstep(uFade.x, uFade.y, d);
        vec3 transformed = aPos + rotY(aPar.z) * p * fade;
        vGrass = aCol * mix(0.7, 1.3, position.y) * (0.85 + aPar.w * 0.3);`,
      )
      // aPos は world の位置なので、modelMatrix（単位行列）をそのまま使う
      .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGrass;")
      // 両面表示だと裏側の向きが下向きに反転して暗くなるので、表裏とも同じ向きにする
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vGrass * 1.5;");
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return {
    count: geo.instanceCount,
    setVisible(on: boolean) {
      mesh.visible = on;
    },
    dispose() {
      geo.dispose();
      blade.dispose();
      mat.dispose();
    },
  };
}

// 枝と葉を、木の高さに応じて風で揺らす（instanceMatrix の位置で揺れ方をずらす）
const SWAY = `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
#else
  vec3 ip = vec3(0.0);
#endif
float sh = max(position.y, 0.0) * 0.012;
float sw = sin(uTime * 1.1 + ip.x * 0.05 + ip.z * 0.07) + 0.4 * sin(uTime * 2.3 + ip.x * 0.11);
transformed.x += sw * sh * sh * 2.0;
transformed.z += cos(uTime * 0.9 + ip.z * 0.06) * sh * sh * 1.4;`;

const NOISE = `float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

function lumpySphere() {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.12 * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 - v.y * 2.1) + 0.06 * Math.sin(v.x * 11 + v.z * 9);
    v.multiplyScalar(k);
    if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.4;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// トゥーンの木の葉：少しでこぼこした、なめらかな球（下は平ら）
function toonBlob(detail: number) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute("uv").deleteAttribute("normal"));
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.1 * Math.sin(v.x * 4.1 + v.y * 2.3) * Math.cos(v.z * 3.7 - v.y * 1.9);
    v.multiplyScalar(k);
    if (v.y < -0.45) v.y = -0.45 + (v.y + 0.45) * 0.3;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// トゥーンの針葉樹：2段に重ねた円すい（高さ 0〜1）
function toonCone() {
  const a = new THREE.ConeGeometry(1, 0.62, 8, 1);
  a.translate(0, 0.31, 0);
  const b = new THREE.ConeGeometry(0.72, 0.6, 8, 1);
  b.translate(0, 0.7, 0);
  const g = mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]);
  a.dispose();
  b.dispose();
  return g;
}

function copyMatrix(src: Float32Array, i: number, im: THREE.InstancedMesh, j: number) {
  (im.instanceMatrix.array as Float32Array).set(src.subarray(i * 16, i * 16 + 16), j * 16);
}

function copyColor(src: Float32Array, i: number, im: THREE.InstancedMesh, j: number) {
  if (im.instanceColor) (im.instanceColor.array as Float32Array).set(src.subarray(i * 3, i * 3 + 3), j * 3);
}

function hash(n: number) {
  const s = Math.sin(n) * 43758.5453;
  return s - Math.floor(s);
}
