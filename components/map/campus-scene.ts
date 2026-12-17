import { Tree } from "@dgreenheck/ez-tree";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { Water } from "three/examples/jsm/objects/Water.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// public/models/sfc-campus.json の形（tools/plateau/build-sfc-model.py が作る）
// 座標は地図の中心からのメートル。x が東、y が北。three.js では x が東、z が南、y が上
export type CampusData = {
  half: number;
  buildings: { base: number; h: number; rings: number[][]; osm?: string[] }[];
  roads: number[][];
  areas: Record<"campus" | "water" | "wood" | "field" | "pitch" | "parking", number[][]>;
  paths: { w: number; pts: number[] }[];
  labels: Record<string, [number, number]>;
  terrain: { size: number; step: number; min: number; data: number[] };
};

export type SceneLabel = { el: HTMLElement; x: number; y: number; lift?: number };

type Options = {
  data: CampusData;
  // 押せる建物（ネタのある建物）。OSM の名前で指定する
  pickable: string[];
  onPick: (osmName: string) => void;
  reducedMotion: boolean;
};

const WIDE = 1800; // 周りの航空写真（sfc-ground-wide.jpg）の範囲。中心から東西南北に何 m か
// 太陽は南南東、高さ 38 度（航空写真の影の向きに合わせる）
const SUN_DAY = new THREE.Vector3(0.27, 0.616, 0.74).normalize();
const SUN_NIGHT = new THREE.Vector3(0.27, -0.08, 0.96).normalize();

export async function createCampusScene(container: HTMLElement, opts: Options) {
  const { data, reducedMotion } = opts;
  const small = container.clientWidth < 640;
  const T = data.terrain;
  const half = data.half;

  // ---- 素材を読む ----
  const texLoader = new THREE.TextureLoader();
  const [aerial, wide, concrete, waterNormals, hdr] = await Promise.all([
    texLoader.loadAsync("/models/sfc-ground.jpg"),
    texLoader.loadAsync("/models/sfc-ground-wide.jpg"),
    texLoader.loadAsync("/models/concrete.jpg"),
    texLoader.loadAsync("/models/water-normals.jpg"),
    new HDRLoader().loadAsync("/models/sky.hdr"),
  ]);
  for (const t of [aerial, wide, concrete]) t.colorSpace = THREE.SRGBColorSpace;
  concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping;
  waterNormals.wrapS = waterNormals.wrapT = THREE.RepeatWrapping;

  // ---- 地形の高さ ----
  const heightAt = (x: number, y: number) => {
    const n = T.size;
    const fx = Math.min(n - 1.001, Math.max(0, (x + half) / T.step));
    const fy = Math.min(n - 1.001, Math.max(0, (y + half) / T.step));
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = fx - i;
    const v = fy - j;
    const at = (a: number, b: number) => T.data[b * n + a] / 10;
    return at(i, j) * (1 - u) * (1 - v) + at(i + 1, j) * u * (1 - v) + at(i, j + 1) * (1 - u) * v + at(i + 1, j + 1) * u * v;
  };

  // ---- renderer ----
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 2 : 1.75));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.style.display = "block";
  container.appendChild(renderer.domElement);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  for (const t of [aerial, wide, concrete]) t.anisotropy = maxAniso;

  const scene = new THREE.Scene();
  // 映り込みと環境光は実写の空（HDRI）から取る
  const pmrem = new THREE.PMREMGenerator(renderer);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const env = pmrem.fromEquirectangular(hdr).texture;
  hdr.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.6;
  const fog = new THREE.Fog(0xc6d3df, 900, 2100);
  scene.fog = fog;

  // 空（大気の散乱で色が決まる空）
  const sky = new Sky();
  sky.scale.setScalar(20000);
  const su = sky.material.uniforms;
  su.turbidity.value = 4;
  su.rayleigh.value = 1.4;
  su.mieCoefficient.value = 0.004;
  su.mieDirectionalG.value = 0.82;
  scene.add(sky);

  const camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 3, 30000);
  const home = { pos: new THREE.Vector3(250, 400, 460), target: new THREE.Vector3(-50, 20, 30) };
  camera.position.copy(home.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 45;
  controls.maxDistance = 1300;
  controls.maxPolarAngle = 1.3;
  controls.minPolarAngle = 0.1;
  controls.screenSpacePanning = false;
  controls.target.copy(home.target);
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.3;

  // ---- 光 ----
  const hemi = new THREE.HemisphereLight(0xdfeaff, 0x4d5a3a, 0.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -half - 30;
  sc.right = sc.top = half + 30;
  sc.near = 100;
  sc.far = 2500;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.5;
  sun.shadow.radius = 2.5;
  scene.add(sun);
  scene.add(sun.target);
  const sunDir = SUN_DAY.clone();
  const placeSun = () => {
    sun.position.copy(sunDir).multiplyScalar(1200);
    su.sunPosition.value.copy(sunDir);
  };
  placeSun();

  // ---- 地形（航空写真を貼る） ----
  const n = T.size;
  const terrainGeo = new THREE.PlaneGeometry(half * 2, half * 2, n - 1, n - 1);
  terrainGeo.rotateX(-Math.PI / 2);
  const tp = terrainGeo.attributes.position;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      tp.setY(row * n + col, T.data[(n - 1 - row) * n + col] / 10);
    }
  }
  terrainGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ map: aerial, roughness: 0.93, metalness: 0 });
  const terrain = new THREE.Mesh(terrainGeo, groundMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 周り（3.6km 四方）の平らな地面と、地形の縁からそこへ下りる斜面
  let edgeMin = Infinity;
  for (let k = 0; k < n; k++) {
    edgeMin = Math.min(edgeMin, T.data[k] / 10, T.data[(n - 1) * n + k] / 10, T.data[k * n] / 10, T.data[k * n + n - 1] / 10);
  }
  const outerY = edgeMin - 1.5;
  const wideMat = new THREE.MeshStandardMaterial({ map: wide, roughness: 0.95 });
  const outerGeo = new THREE.PlaneGeometry(WIDE * 2, WIDE * 2, 1, 1);
  outerGeo.rotateX(-Math.PI / 2);
  const outer = new THREE.Mesh(outerGeo, wideMat);
  outer.position.y = outerY;
  outer.receiveShadow = true;
  scene.add(outer);
  const apron = buildApron(half, n, heightAt, outerY, 45);
  const apronMesh = new THREE.Mesh(apron, wideMat);
  apronMesh.receiveShadow = true;
  scene.add(apronMesh);

  // ---- 池（映り込みとさざ波のある水面） ----
  const waters: Water[] = [];
  data.areas.water.forEach((p) => {
    const shape = new THREE.Shape();
    for (let i = 0; i < p.length; i += 2) {
      if (i) shape.lineTo(p[i], p[i + 1]);
      else shape.moveTo(p[i], p[i + 1]);
    }
    // 水面の高さ：池の中の地形の高さ（測量では水面）の中央値より少し上
    const inner: number[] = [];
    for (let x = -half; x <= half; x += T.step) {
      for (let y = -half; y <= half; y += T.step) if (pointIn(x, y, p)) inner.push(heightAt(x, y));
    }
    inner.sort((a, b) => a - b);
    const level = inner.length ? inner[Math.floor(inner.length * 0.7)] : heightAt(p[0], p[1]);
    const water = new Water(new THREE.ShapeGeometry(shape), {
      textureWidth: small ? 512 : 1024,
      textureHeight: small ? 512 : 1024,
      waterNormals,
      sunDirection: sunDir,
      sunColor: 0xfff1dc,
      waterColor: 0x1d3b33,
      distortionScale: 2.2,
      fog: true,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.y = level + 0.35;
    water.material.uniforms.size.value = 6;
    scene.add(water);
    waters.push(water);
  });

  // ---- 建物 ----
  // 壁：コンクリートの質感と、空を映すガラス窓。屋根：航空写真をそのまま上から貼る
  const night = { value: 0 };
  const shared = {
    uNight: night,
    uWall: { value: concrete },
    uAerial: { value: aerial },
    uHalf: { value: half },
  };
  const makeBuildingMaterial = (color: number) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNormal;")
        .replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNormal = normalize(mat3(modelMatrix) * objectNormal);",
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vWPos;
          varying vec3 vWNormal;
          uniform float uNight;
          uniform float uHalf;
          uniform sampler2D uWall;
          uniform sampler2D uAerial;
          float winMask = 0.0;
          float winLit = 0.0;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          if (abs(vWNormal.y) < 0.5) {
            vec2 t = normalize(vec2(-vWNormal.z, vWNormal.x));
            float along = dot(vWPos.xz, t);
            // コンクリートの模様だけを使い、色は SFC の明るい灰色にする
            float wall = dot(texture2D(uWall, vec2(along, vWPos.y) / 7.0).rgb, vec3(0.3, 0.59, 0.11));
            diffuseColor.rgb *= 0.55 + wall * 0.9;
            float fy = mod(vWPos.y + 0.4, 3.8);
            float fx = mod(along, 3.2);
            float lvl = floor((vWPos.y + 0.4) / 3.8);
            float band = smoothstep(1.0, 1.08, fy) * (1.0 - smoothstep(3.1, 3.18, fy));
            float col = smoothstep(0.28, 0.34, fx) * (1.0 - smoothstep(2.9, 2.96, fx));
            winMask = band * col;
            float cell = hash(vec2(floor(along / 3.2), lvl) + floor(vWPos.xz * 0.01));
            winLit = step(0.62, cell);
            // ガラスの奥の暗さ。少しだけ部屋ごとに色を変える
            vec3 glass = mix(vec3(0.1, 0.13, 0.15), vec3(0.16, 0.19, 0.2), cell);
            diffuseColor.rgb = mix(diffuseColor.rgb, glass, winMask);
            // 各階のスラブの影
            diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.18, fy)) * (1.0 - winMask);
          } else {
            vec2 auv = vec2((vWPos.x + uHalf) / (2.0 * uHalf), (uHalf - vWPos.z) / (2.0 * uHalf));
            diffuseColor.rgb = texture2D(uAerial, auv).rgb * 1.05;
          }`,
        )
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.04, winMask);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.7, winMask);")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += winMask * winLit * uNight * vec3(1.0, 0.72, 0.42) * 1.6;",
        );
    };
    return mat;
  };

  const campusMat = makeBuildingMaterial(0xe9e8e4);
  const outsideMat = makeBuildingMaterial(0xe2ddd4);
  const inCampus = (x: number, y: number) => data.areas.campus.some((p) => pointIn(x, y, p));
  const outsideGeos: THREE.BufferGeometry[] = [];
  const buildingMeshes: THREE.Mesh[] = [];
  const pickMeshes = new Map<string, THREE.Mesh>();
  const grow: { obj: THREE.Object3D; delay: number }[] = [];

  for (const b of data.buildings) {
    const shape = new THREE.Shape();
    const ring = b.rings[0];
    for (let i = 0; i < ring.length; i += 2) {
      if (i) shape.lineTo(ring[i], ring[i + 1]);
      else shape.moveTo(ring[i], ring[i + 1]);
    }
    for (const hole of b.rings.slice(1)) {
      const path = new THREE.Path();
      for (let i = 0; i < hole.length; i += 2) {
        if (i) path.lineTo(hole[i], hole[i + 1]);
        else path.moveTo(hole[i], hole[i + 1]);
      }
      shape.holes.push(path);
    }
    const sink = 2.5;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: b.h + sink, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const [cx, cy] = centroid(ring);
    const base = b.base - T.min - sink;
    if (!inCampus(cx, cy) && !b.osm) {
      geo.translate(0, base, 0);
      outsideGeos.push(geo);
      continue;
    }
    geo.translate(-cx, 0, cy);
    const picked = b.osm?.find((nm) => opts.pickable.includes(nm));
    const mat = picked ? makeBuildingMaterial(0xe9e8e4) : campusMat;
    if (picked) {
      mat.emissive.setHex(0xffb300);
      mat.emissiveIntensity = 0;
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, base, -cy);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { names: b.osm ?? [], top: b.base - T.min + b.h, picked };
    scene.add(mesh);
    buildingMeshes.push(mesh);
    if (picked) pickMeshes.set(picked, mesh);
    grow.push({ obj: mesh, delay: Math.hypot(cx + 40, cy + 40) * 3 });
  }
  if (outsideGeos.length) {
    const merged = mergeGeometries(outsideGeos);
    const town = new THREE.Mesh(merged, outsideMat);
    town.castShadow = town.receiveShadow = true;
    scene.add(town);
    grow.push({ obj: town, delay: 900 });
    outsideGeos.forEach((x) => x.dispose());
  }

  // ---- 木（ez-tree で作った木を、たくさん並べる） ----
  const C = 400;
  const cls = document.createElement("canvas");
  cls.width = cls.height = C;
  const c = cls.getContext("2d", { willReadFrequently: true })!;
  const toC = (x: number, y: number) => [((x + half) / (half * 2)) * C, ((half - y) / (half * 2)) * C];
  const polyC = (pts: number[]) => {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const [X, Y] = toC(pts[i], pts[i + 1]);
      if (i) c.lineTo(X, Y);
      else c.moveTo(X, Y);
    }
    c.closePath();
  };
  const fillAll = (list: number[][], color: string) => {
    c.fillStyle = color;
    list.forEach((p) => {
      polyC(p);
      c.fill();
    });
  };
  c.fillStyle = "#000";
  c.fillRect(0, 0, C, C);
  fillAll(data.areas.field, "#ff0000");
  fillAll(data.areas.campus, "#0000ff");
  fillAll(data.areas.wood, "#00ff00");
  c.lineCap = "round";
  c.strokeStyle = "#ff0000";
  for (const p of data.paths) {
    c.beginPath();
    for (let i = 0; i < p.pts.length; i += 2) {
      const [X, Y] = toC(p.pts[i], p.pts[i + 1]);
      if (i) c.lineTo(X, Y);
      else c.moveTo(X, Y);
    }
    c.lineWidth = ((p.w + 4) * C) / (half * 2);
    c.stroke();
  }
  fillAll(data.roads, "#ff0000");
  fillAll(data.areas.parking, "#ff0000");
  fillAll(data.areas.pitch, "#ff0000");
  fillAll(data.areas.water, "#ff0000");
  c.lineWidth = 4;
  data.buildings.forEach((b) => {
    polyC(b.rings[0]);
    c.fill();
    c.stroke();
  });
  const pix = c.getImageData(0, 0, C, C).data;
  // 航空写真の色（木の葉の色を、その場所の写真の色に寄せる）
  const A = 512;
  const ac = document.createElement("canvas");
  ac.width = ac.height = A;
  const actx = ac.getContext("2d", { willReadFrequently: true })!;
  actx.drawImage(aerial.image as CanvasImageSource, 0, 0, A, A);
  const apix = actx.getImageData(0, 0, A, A).data;
  const photoAt = (x: number, y: number) => {
    const i = Math.min(A - 1, Math.max(0, Math.floor(((x + half) / (half * 2)) * A)));
    const j = Math.min(A - 1, Math.max(0, Math.floor(((half - y) / (half * 2)) * A)));
    const k = (j * A + i) * 4;
    return [apix[k] / 255, apix[k + 1] / 255, apix[k + 2] / 255];
  };
  const classAt = (x: number, y: number) => {
    const [X, Y] = toC(x, y);
    const k = (Math.floor(Y) * C + Math.floor(X)) * 4;
    if (pix[k] > 128) return "blocked";
    if (pix[k + 1] > 128) return "wood";
    if (pix[k + 2] > 128) return "campus";
    return "grass";
  };
  // 写真で緑か茶色の、木らしい場所か（明るい芝生・舗装・屋根をよける）
  const leafy = (x: number, y: number) => {
    const [r, g, b] = photoAt(x, y);
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    return lum < 0.42 && b < g * 0.95;
  };

  const variants = [
    { preset: "Oak Medium", height: 13, share: 0.35 },
    { preset: "Ash Medium", height: 12, share: 0.3 },
    { preset: "Aspen Medium", height: 14, share: 0.15 },
    { preset: "Pine Medium", height: 15, share: 0.2 },
  ];
  const rand = mulberry32(7);
  const maxTrees = small ? 380 : 1100;
  const spots: { x: number; y: number }[] = [];
  for (let k = 0; k < 160000 && spots.length < maxTrees; k++) {
    const x = (rand() * 2 - 1) * (half - 8);
    const y = (rand() * 2 - 1) * (half - 8);
    const kind = classAt(x, y);
    if (kind === "blocked" || !leafy(x, y)) continue;
    const p = kind === "wood" ? 0.5 : kind === "campus" ? 0.35 : 0.12;
    // 中心に近いほど多く（遠くは写真の木で足りる）
    if (rand() < p * (1.2 - Math.hypot(x + 40, y + 40) / (half * 1.6))) spots.push({ x, y });
  }

  const treeMeshes: THREE.InstancedMesh[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const tint = new THREE.Color();
  let cursor = 0;
  variants.forEach((vt, vi) => {
    const count = vi === variants.length - 1 ? spots.length - cursor : Math.round(spots.length * vt.share);
    const mine = spots.slice(cursor, cursor + count);
    cursor += count;
    if (!mine.length) return;
    const tree = new Tree();
    tree.loadPreset(vt.preset);
    tree.options.seed = 1000 + vi * 77;
    // 遠くから見る木なので、枝と葉の数を減らして軽くする
    tree.options.branch.levels = Math.min(tree.options.branch.levels, 2);
    tree.options.leaves.count = Math.round(tree.options.leaves.count * 1.4);
    tree.options.leaves.size *= 1.8;
    tree.generate();
    tree.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(tree);
    const k = vt.height / (box.max.y - box.min.y);
    // ez-tree は MeshPhongMaterial に roughnessMap も付けている
    const bark = tree.branchesMesh.material as THREE.MeshPhongMaterial & { roughnessMap?: THREE.Texture | null };
    const leaf = tree.leavesMesh.material as THREE.MeshPhongMaterial;
    const barkMat = new THREE.MeshStandardMaterial({ map: bark.map, normalMap: bark.normalMap, roughnessMap: bark.roughnessMap, color: bark.color, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({
      map: leaf.map,
      alphaTest: leaf.alphaTest || 0.5,
      side: THREE.DoubleSide,
      roughness: 0.75,
      metalness: 0,
    });
    const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaf.map, alphaTest: leafMat.alphaTest });
    const parts: [THREE.BufferGeometry, THREE.Material, boolean][] = [
      [tree.branchesMesh.geometry, barkMat, false],
      [tree.leavesMesh.geometry, leafMat, true],
    ];
    for (const [geo, mat, isLeaf] of parts) {
      const im = new THREE.InstancedMesh(geo, mat, mine.length);
      mine.forEach((s, i) => {
        const r = mulberry32(i * 31 + vi)();
        const sc = k * (0.75 + r * 0.5);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r * Math.PI * 2);
        m.compose(new THREE.Vector3(s.x, heightAt(s.x, s.y) - 0.3, -s.y), q, new THREE.Vector3(sc, sc, sc));
        im.setMatrixAt(i, m);
        if (isLeaf) {
          const [pr, pg, pb] = photoAt(s.x, s.y);
          // 写真の色をそのまま掛けると暗いので、明るさを上げてから葉の色に混ぜる
          tint.setRGB(pr, pg, pb, THREE.SRGBColorSpace).multiplyScalar(2.1);
          tint.lerp(new THREE.Color(0.75, 0.85, 0.6), 0.3);
          im.setColorAt(i, tint);
        }
      });
      im.castShadow = true;
      im.receiveShadow = true;
      if (isLeaf) im.customDepthMaterial = leafDepth;
      im.computeBoundingSphere();
      scene.add(im);
      treeMeshes.push(im);
    }
  });

  // ---- 選んだ建物の足元の光る輪 ----
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffd52e,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  const beacon = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 96), beaconMat);
  beacon.rotation.x = -Math.PI / 2;
  beacon.visible = false;
  scene.add(beacon);

  // ---- 後処理 ----
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  let gtao: GTAOPass | null = null;
  if (!small) {
    gtao = new GTAOPass(scene, camera, size.x, size.y);
    gtao.updateGtaoMaterial({ radius: 5, distanceExponent: 1.4, thickness: 3, scale: 1, samples: 16 });
    gtao.blendIntensity = 0.9;
    composer.addPass(gtao);
  }
  // 水面や窓のきらめきだけが少しにじむように
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.18, 0.4, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- 動き ----
  let selected: THREE.Mesh | null = null;
  let hovered: THREE.Mesh | null = null;
  let labels: SceneLabel[] = [];
  let fly: { from: THREE.Vector3; to: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t: number; dur: number } | null = null;
  let nightTarget = 0;
  const start = performance.now();
  const clock = new THREE.Clock();

  const intro = !reducedMotion;
  if (intro) {
    camera.position.set(520, 820, 1050);
    flyTo(home.pos, home.target, 2600);
    grow.forEach((x) => x.obj.scale.set(1, 0.001, 1));
  }

  function flyTo(pos: THREE.Vector3, target: THREE.Vector3, dur = 1300) {
    if (reducedMotion) {
      camera.position.copy(pos);
      controls.target.copy(target);
      return;
    }
    fly = { from: camera.position.clone(), to: pos.clone(), fromT: controls.target.clone(), toT: target.clone(), t: 0, dur };
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickAt = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(buildingMeshes, false)[0];
    return hit ? (hit.object as THREE.Mesh) : null;
  };
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY };
    stopAuto();
  };
  const onUp = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    const hit = pickAt(e);
    if (hit?.userData.picked) opts.onPick(hit.userData.picked);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const hit = pickAt(e);
    hovered = hit?.userData.picked ? hit : null;
    renderer.domElement.style.cursor = hovered ? "pointer" : "grab";
  };
  const stopAuto = () => {
    controls.autoRotate = false;
    fly = null;
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);
  renderer.domElement.addEventListener("pointermove", onMove);
  renderer.domElement.addEventListener("wheel", stopAuto, { passive: true });

  const v = new THREE.Vector3();
  const box = new THREE.Box3();
  const fogDay = new THREE.Color(0xc6d3df);
  const fogNight = new THREE.Color(0x0b1220);
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const now = performance.now() - start;

    if (fly) {
      fly.t = Math.min(1, fly.t + (dt * 1000) / fly.dur);
      const k = easeInOut(fly.t);
      camera.position.lerpVectors(fly.from, fly.to, k);
      controls.target.lerpVectors(fly.fromT, fly.toT, k);
      if (fly.t >= 1) fly = null;
    }
    // 見る場所が地図の外に出ないようにする
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -half + 40, half - 40);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -half + 40, half - 40);
    controls.update();
    // カメラが地面にもぐらないようにする
    const ground = heightAt(camera.position.x, -camera.position.z) + 8;
    if (camera.position.y < ground) camera.position.y = ground;

    if (intro) {
      for (const gr of grow) {
        const t = THREE.MathUtils.clamp((now - 300 - gr.delay) / 700, 0, 1);
        gr.obj.scale.y = Math.max(0.001, easeOutBack(t));
      }
    }

    // 昼と夜
    night.value += (nightTarget - night.value) * Math.min(1, dt * 2.5);
    const nv = night.value;
    sunDir.lerpVectors(SUN_DAY, SUN_NIGHT, nv).normalize();
    placeSun();
    sun.intensity = THREE.MathUtils.lerp(2.3, 0.25, nv);
    sun.color.setRGB(...lerp3([1, 0.95, 0.87], [0.55, 0.65, 1], nv));
    hemi.intensity = THREE.MathUtils.lerp(0.25, 0.08, nv);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.6, 0.04, nv);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.9, 1.1, nv);
    fog.color.lerpColors(fogDay, fogNight, nv);
    bloom.strength = THREE.MathUtils.lerp(0.18, 0.8, nv);
    for (const w of waters) {
      const u = w.material.uniforms;
      u.time.value = now / 1600;
      u.sunDirection.value.copy(sunDir);
      u.sunColor.value.setRGB(...lerp3([1, 0.95, 0.87], [0.25, 0.3, 0.45], nv));
    }

    // 押せる建物：選んだもの・指したものをほんのり光らせる
    for (const [, mesh] of pickMeshes) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const on = mesh === selected;
      const goal = on ? 0.22 + Math.sin(now / 280) * 0.1 : mesh === hovered ? 0.18 : 0;
      mat.emissiveIntensity += (goal - mat.emissiveIntensity) * Math.min(1, dt * 8);
    }
    if (selected) {
      box.setFromObject(selected);
      const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * 0.62 + 6;
      const s = r * (1 + 0.05 * Math.sin(now / 300));
      beacon.scale.set(s, s, s);
      beacon.rotation.z = now / 2000;
      beaconMat.opacity = 0.6 + 0.3 * Math.sin(now / 300);
    }

    // ラベルを建物の上に置く
    const w = container.clientWidth;
    const h = container.clientHeight;
    const d = camera.position.distanceTo(controls.target);
    const scl = THREE.MathUtils.clamp(560 / d, 0.7, 1.15);
    for (const l of labels) {
      v.set(l.x, topAt(l.x, l.y) + (l.lift ?? 6), -l.y).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      l.el.style.visibility = vis ? "visible" : "hidden";
      if (vis) {
        l.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%) scale(${scl})`;
        l.el.style.zIndex = String(Math.round((1 - v.z) * 100000));
      }
    }

    composer.render(dt);
  };

  const topAt = (x: number, y: number) => {
    let top = heightAt(x, y);
    for (const b of buildingMeshes) {
      if (b.userData.top > top && b.userData.names.length && pointInMesh(b, x, y)) top = b.userData.top;
    }
    return top;
  };
  const pointInMesh = (b: THREE.Mesh, x: number, y: number) => {
    if (!b.geometry.boundingBox) b.geometry.computeBoundingBox();
    const bb = b.geometry.boundingBox!;
    const lx = x - b.position.x;
    const lz = -y - b.position.z;
    return lx >= bb.min.x && lx <= bb.max.x && lz >= bb.min.z && lz <= bb.max.z;
  };

  // 画面に見えているときだけ描く
  let raf = 0;
  let running = false;
  const loop = () => {
    frame();
    raf = requestAnimationFrame(loop);
  };
  const play = () => {
    if (running) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(loop);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? play() : pause()));
  io.observe(container);
  const onVis = () => (document.hidden ? pause() : play());
  document.addEventListener("visibilitychange", onVis);

  const ro = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    renderer.getDrawingBufferSize(size);
    gtao?.setSize(size.x, size.y);
  });
  ro.observe(container);

  const focusPoint = (x: number, y: number, dist = 220) => {
    const target = new THREE.Vector3(x, topAt(x, y) * 0.6, -y);
    const dir = camera.position.clone().sub(controls.target).setY(0).normalize();
    if (!dir.lengthSq()) dir.set(0.5, 0, 1).normalize();
    const pos = target.clone().addScaledVector(dir, dist * 0.78).setY(target.y + dist * 0.62);
    flyTo(pos, target);
  };

  return {
    setLabels(next: SceneLabel[]) {
      labels = next;
    },
    select(osmName: string | null, focus = true) {
      selected = osmName ? (pickMeshes.get(osmName) ?? null) : null;
      beacon.visible = !!selected;
      if (selected) {
        const p = selected.position;
        beacon.position.set(p.x, heightAt(p.x, -p.z) + 0.6, p.z);
        if (focus) {
          stopAuto();
          focusPoint(p.x, -p.z);
        }
      }
    },
    focus(x: number, y: number) {
      stopAuto();
      focusPoint(x, y, 190);
    },
    setNight(on: boolean) {
      nightTarget = on ? 1 : 0;
    },
    reset() {
      stopAuto();
      flyTo(home.pos, home.target);
    },
    dispose() {
      pause();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      controls.dispose();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        mats.forEach((mt) => mt.dispose());
      });
      for (const t of [aerial, wide, concrete, waterNormals, env]) t.dispose();
      pmrem.dispose();
      composer.dispose();
      rt.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export type CampusScene = Awaited<ReturnType<typeof createCampusScene>>;

// ---- 小さな道具 ----

// 地形の縁から、外側の平らな地面へ下りる斜面。UV は周りの航空写真の位置に合わせる
function buildApron(half: number, n: number, heightAt: (x: number, y: number) => number, outerY: number, width: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const push = (x: number, y: number, h: number) => {
    pos.push(x, h, -y);
    uv.push((x + WIDE) / (WIDE * 2), (y + WIDE) / (WIDE * 2));
  };
  const tri = (a: number[], b: number[], c: number[]) => [a, b, c].forEach(([x, y, h]) => push(x, y, h));
  // 4 辺（反時計回り）と、外向きの向き
  const sides: [number, number, number, number, number, number][] = [
    [-half, -half, half, -half, 0, -1],
    [half, -half, half, half, 1, 0],
    [half, half, -half, half, 0, 1],
    [-half, half, -half, -half, -1, 0],
  ];
  sides.forEach(([ax, ay, bx, by, nx, ny], si) => {
    for (let k = 0; k < n - 1; k++) {
      const x1 = ax + ((bx - ax) * k) / (n - 1);
      const y1 = ay + ((by - ay) * k) / (n - 1);
      const x2 = ax + ((bx - ax) * (k + 1)) / (n - 1);
      const y2 = ay + ((by - ay) * (k + 1)) / (n - 1);
      const p1 = [x1, y1, heightAt(x1, y1)];
      const p2 = [x2, y2, heightAt(x2, y2)];
      const o1 = [x1 + nx * width, y1 + ny * width, outerY];
      const o2 = [x2 + nx * width, y2 + ny * width, outerY];
      tri(p1, o1, p2);
      tri(p2, o1, o2);
    }
    // 角のすき間をふさぐ
    const [, , , , mx, my] = sides[(si + 1) % 4];
    const corner = [bx, by, heightAt(bx, by)];
    tri(corner, [bx + nx * width, by + ny * width, outerY], [bx + (nx + mx) * width, by + (ny + my) * width, outerY]);
    tri(corner, [bx + (nx + mx) * width, by + (ny + my) * width, outerY], [bx + mx * width, by + my * width, outerY]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function pointIn(x: number, y: number, p: number[]) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [p[i], p[i + 1], p[j], p[j + 1]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function centroid(p: number[]): [number, number] {
  let x = 0;
  let y = 0;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i];
    y += p[i + 1];
  }
  return [x / (p.length / 2), y / (p.length / 2)];
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => {
  const c1 = 1.5;
  return t <= 0 ? 0 : 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const lerp3 = (a: number[], b: number[], t: number) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as [number, number, number];
