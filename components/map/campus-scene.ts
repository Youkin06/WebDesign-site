import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  addFogUniforms,
  createLampMeshes,
  createSkyMaterial,
  createTraffic,
  fogUniforms,
  installFog,
  withFog,
  paintRoadMask,
  placeLamps,
  roadGround,
} from "@/components/map/campus-fx";
import {
  applyLookUniforms,
  applySkyLook,
  createToonSky,
  createToonUniforms,
  LOOKS,
  makeRamp,
  paintLand,
  styleHasNight,
  toonBuildingMaterial,
  toonGradeShader,
  toonGroundMaterial,
  toonPlain,
  toonWaterMaterial,
  type MapStyle,
  type ToonLook,
} from "@/components/map/campus-styles";
import { createGrass, createTrees, type TreeRow } from "@/components/map/campus-vegetation";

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
  // 最初の見た目
  style?: MapStyle;
};

const WIDE = 1800; // 周りの航空写真（sfc-ground-wide.jpg）の範囲。中心から東西南北に何 m か
// 高低差が分かるように、高さを 1.7 倍にする（建物の高さはそのまま）
const EXAG = 1.7;
// 夕方：西南西に沈みかけた太陽（影が長く伸びる）。夜：月の光
const SUN_DAY = new THREE.Vector3(-0.84, 0.3, 0.45).normalize();
const SUN_NIGHT = new THREE.Vector3(0.35, 0.55, -0.6).normalize();

export async function createCampusScene(container: HTMLElement, opts: Options) {
  installFog();
  const { data, reducedMotion } = opts;
  const small = container.clientWidth < 640;
  const T = data.terrain;
  const half = data.half;
  // 池の中の地形を、水面（池の中の高さの中央値）より少し下まで掘る。水面の高さは pondLevel に入れておく
  const pondLevel = data.areas.water.map((p) => {
    const cells: number[] = [];
    for (let j = 0; j < T.size; j++) {
      for (let i = 0; i < T.size; i++) {
        if (pointIn(i * T.step - half, j * T.step - half, p)) cells.push(j * T.size + i);
      }
    }
    const hs = cells.map((k) => T.data[k]).sort((a, b) => a - b);
    const mid = hs.length ? hs[Math.floor(hs.length / 2)] : 0;
    for (const k of cells) T.data[k] = Math.min(T.data[k], mid - 8);
    return (mid / 10) * EXAG;
  });

  // ---- 素材を読む ----
  const texLoader = new THREE.TextureLoader();
  const [aerial, wide, concrete, waterNormals, grassTex, leafTex, grassMask, treeData] = await Promise.all([
    texLoader.loadAsync("/models/sfc-ground.jpg"),
    texLoader.loadAsync("/models/sfc-ground-wide.jpg"),
    texLoader.loadAsync("/models/concrete.jpg"),
    texLoader.loadAsync("/models/water-normals.jpg"),
    texLoader.loadAsync("/models/leafy-grass.jpg"),
    texLoader.loadAsync("/models/forest-leaves.jpg"),
    new THREE.ImageLoader().loadAsync("/models/sfc-grass.png"),
    fetch("/models/sfc-trees.json").then((r) => r.json() as Promise<{ trees: TreeRow[] }>),
  ]);
  for (const t of [aerial, wide, concrete, grassTex, leafTex]) t.colorSpace = THREE.SRGBColorSpace;
  for (const t of [concrete, grassTex, leafTex]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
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
    const at = (a: number, b: number) => (T.data[b * n + a] / 10) * EXAG;
    return at(i, j) * (1 - u) * (1 - v) + at(i + 1, j) * u * (1 - v) + at(i, j + 1) * (1 - u) * v + at(i + 1, j + 1) * u * v;
  };

  // ---- renderer ----
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.style.display = "block";
  // 最初の 1 枚を描き終えるまでは見せない（何も描いていない黒い画面が出ないように）
  renderer.domElement.style.opacity = "0";
  renderer.domElement.style.transition = "opacity 0.6s ease";
  container.appendChild(renderer.domElement);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  for (const t of [aerial, wide, concrete, grassTex, leafTex]) t.anisotropy = maxAniso;

  const scene = new THREE.Scene();
  // 空：夕焼けと雲をシェーダーで描く。映り込みと環境光も、この空から作る（夕方用と夜用）
  const skyMat = createSkyMaterial();
  const su = skyMat.uniforms;
  su.uSun.value.copy(SUN_DAY);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), skyMat));
  const env = pmrem.fromScene(envScene, 0.02, 1, 1000).texture;
  su.uNight.value = 1;
  const envNight = pmrem.fromScene(envScene, 0.02, 1, 1000).texture;
  su.uNight.value = 0;
  scene.environment = env;
  scene.environmentIntensity = 0.8;
  // 谷にたまる霞
  const fog = new THREE.FogExp2(0x8a6f8c, 0.00045);
  scene.fog = fog;
  fogUniforms.fogSunDir.value.copy(SUN_DAY);

  const camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 3, 30000);
  const home = { pos: new THREE.Vector3(430, 175, 230), target: new THREE.Vector3(-70, 25, -20) };
  camera.position.copy(home.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 14;
  controls.maxDistance = 1300;
  controls.maxPolarAngle = 1.3;
  controls.minPolarAngle = 0.1;
  controls.screenSpacePanning = false;
  controls.target.copy(home.target);
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.3;

  // ---- 光 ----
  const hemi = new THREE.HemisphereLight(0x8f86c4, 0x4a3528, 0.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xff9a55, 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1536 : 2048);
  // 影は毎フレームは描き直さず、光や木が変わったときだけ描き直す
  renderer.shadowMap.autoUpdate = false;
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
  };
  placeSun();

  // ---- 地形（航空写真を貼る） ----
  const n = T.size;
  const terrainGeo = new THREE.PlaneGeometry(half * 2, half * 2, n - 1, n - 1);
  terrainGeo.rotateX(-Math.PI / 2);
  const tp = terrainGeo.attributes.position;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      tp.setY(row * n + col, (T.data[(n - 1 - row) * n + col] / 10) * EXAG);
    }
  }
  terrainGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ map: aerial, roughness: 0.93, metalness: 0 });
  const grassMaskTex = new THREE.Texture(grassMask);
  grassMaskTex.needsUpdate = true;
  // 近くで見たときに写真がぼやけないよう、芝生と落ち葉の写真の模様を重ねる
  const roadTex = paintRoadMask(data, small ? 2048 : 4096);
  groundMat.onBeforeCompile = (s) => {
    addFogUniforms(s);
    s.uniforms.uGrass = { value: grassTex };
    s.uniforms.uLeaf = { value: leafTex };
    s.uniforms.uMask = { value: grassMaskTex };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGPos;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvGPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGPos;\nuniform sampler2D uGrass;\nuniform sampler2D uLeaf;\nuniform sampler2D uMask;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float near = 1.0 - smoothstep(40.0, 260.0, distance(cameraPosition, vGPos));
        float gm = texture2D(uMask, vMapUv).r;
        vec3 dg = texture2D(uGrass, vGPos.xz / 3.5).rgb;
        vec3 dl = texture2D(uLeaf, vGPos.xz / 4.5).rgb;
        vec3 det = mix(dl, dg, gm);
        float dlum = dot(det, vec3(0.3, 0.59, 0.11));
        // 写真の色はそのままに、模様（明暗）だけを重ねる。芝生のところは少し緑を足す
        vec3 tinted = diffuseColor.rgb * (dlum / 0.28);
        tinted = mix(tinted, tinted * det / max(dlum, 0.05) * 0.9, 0.25 * gm);
        diffuseColor.rgb = mix(diffuseColor.rgb, tinted, near * 0.7 * (1.0 - max(roadMask, rm.g)));`,
      );
    // 道は写真をやめて、アスファルト・歩道・白線を描く
    roadGround(s, roadTex);
  };
  const terrain = new THREE.Mesh(terrainGeo, groundMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 周り（3.6km 四方）の平らな地面と、地形の縁からそこへ下りる斜面
  let edgeMin = Infinity;
  for (let k = 0; k < n; k++) {
    edgeMin = Math.min(edgeMin, heightAt(-half + k * T.step, -half), heightAt(-half + k * T.step, half), heightAt(-half, -half + k * T.step), heightAt(half, -half + k * T.step));
  }
  const outerY = edgeMin - 1.5;
  // 周りの写真の外は、地平線まで同じ色の地面を続けて霞に溶かす
  const wideMat = new THREE.MeshStandardMaterial({ map: wide, roughness: 0.95 });
  wideMat.onBeforeCompile = (s) => {
    addFogUniforms(s);
    s.uniforms.uWide = { value: WIDE };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWXZ;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWXZ;\nuniform float uWide;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float edge = smoothstep(uWide * 0.8, uWide, max(abs(vWXZ.x), abs(vWXZ.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.15, 0.11), edge);`,
      );
  };
  const outerGeo = new THREE.PlaneGeometry(WIDE * 12, WIDE * 12, 1, 1);
  outerGeo.rotateX(-Math.PI / 2);
  // 真ん中の WIDE*2 四方に写真が来るように UV をそろえる
  const ouv = outerGeo.attributes.uv;
  for (let i = 0; i < ouv.count; i++) ouv.setXY(i, ouv.getX(i) * 6 - 2.5, ouv.getY(i) * 6 - 2.5);
  const outer = new THREE.Mesh(outerGeo, wideMat);
  outer.position.y = outerY;
  outer.receiveShadow = true;
  scene.add(outer);
  const apron = buildApron(half, n, heightAt, outerY, 45);
  const apronMesh = new THREE.Mesh(apron, wideMat);
  apronMesh.receiveShadow = true;
  scene.add(apronMesh);

  // ---- 池（映り込みとさざ波のある水面） ----
  // 池：シーンを描き直す鏡の映り込みはやめ、空だけを映す軽い水面にする
  // 夕日の照り返しが大きな光の玉にならないよう、つやは控えめにする
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1d4442,
    roughness: 0.42,
    metalness: 0,
    normalMap: waterNormals,
    normalScale: new THREE.Vector2(0.5, 0.5),
    envMapIntensity: 0.55,
  });
  waterNormals.repeat.set(1 / 18, 1 / 18);
  waterMat.onBeforeCompile = (s) => addFogUniforms(s);
  const waterMeshes: THREE.Mesh[] = [];
  data.areas.water.forEach((p, wi) => {
    const shape = new THREE.Shape();
    for (let i = 0; i < p.length; i += 2) {
      if (i) shape.lineTo(p[i], p[i + 1]);
      else shape.moveTo(p[i], p[i + 1]);
    }
    const water = new THREE.Mesh(new THREE.ShapeGeometry(shape), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = pondLevel[wi];
    water.receiveShadow = true;
    scene.add(water);
    waterMeshes.push(water);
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
      addFogUniforms(s);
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
          float bumpH = 0.0;
          float bumpK = 0.0;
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
            winLit = step(0.72, cell);
            // ガラスの奥の暗さ。少しだけ部屋ごとに色を変える
            vec3 glass = mix(vec3(0.05, 0.07, 0.08), vec3(0.09, 0.11, 0.12), cell);
            diffuseColor.rgb = mix(diffuseColor.rgb, glass, winMask);
            // 各階のスラブの影
            diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.18, fy)) * (1.0 - winMask);
            // 凹凸（陰影だけで付ける）：各階のひさしが張り出し、窓は奥へ引っ込み、3 窓ごとに縦の柱が出る
            float ledge = 1.0 - smoothstep(0.32, 0.5, fy);
            float fin = 1.0 - smoothstep(0.12, 0.3, abs(mod(along + 4.8, 9.6) - 4.8));
            float frame = (1.0 - winMask) * band * col;
            bumpH = ledge * 0.35 + fin * 0.28 - winMask * 0.3 + frame * 0.05;
            bumpK = 1.0;
            // 窓の上の方は、ひさしの影で少し暗い
            diffuseColor.rgb *= 1.0 - 0.35 * winMask * smoothstep(2.4, 3.1, fy);
          } else {
            vec2 auv = vec2((vWPos.x + uHalf) / (2.0 * uHalf), (uHalf - vWPos.z) / (2.0 * uHalf));
            vec3 roof = texture2D(uAerial, auv).rgb;
            diffuseColor.rgb = roof * 1.05;
            // 屋上も、写真の明暗から少し凹凸を付ける
            bumpH = dot(roof, vec3(0.3, 0.59, 0.11)) * 0.6;
            bumpK = 0.6;
          }`,
        )
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.14, winMask);")
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          if (bumpK > 0.0) {
            // bumpH を高さとみなして、面の向きを傾ける（three.js のバンプマップと同じ考え方）
            vec3 dpx = dFdx(-vViewPosition);
            vec3 dpy = dFdy(-vViewPosition);
            float dhx = dFdx(bumpH) * bumpK;
            float dhy = dFdy(bumpH) * bumpK;
            vec3 r1 = cross(dpy, normal);
            vec3 r2 = cross(normal, dpx);
            float det = dot(dpx, r1);
            vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
            normal = normalize(abs(det) * normal - grad);
          }`,
        )
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.9, winMask);")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += winMask * winLit * (0.25 + 0.45 * uNight) * vec3(1.0, 0.68, 0.38) * 0.9;",
        );
    };
    return mat;
  };

  const campusMat = makeBuildingMaterial(0xe9e8e4);
  const gearMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.75, metalness: 0.05 });
  gearMat.onBeforeCompile = (s) => addFogUniforms(s);
  const outsideMat = makeBuildingMaterial(0xe2ddd4);
  const inCampus = (x: number, y: number) => data.areas.campus.some((p) => pointIn(x, y, p));
  const outsideGeos: THREE.BufferGeometry[] = [];
  const buildingMeshes: THREE.Mesh[] = [];
  const pickMeshes = new Map<string, THREE.Mesh>();
  const grow: { obj: THREE.Object3D; delay: number }[] = [];
  // トゥーン調のスタイルで描く建物の輪郭線（world の座標で集める）
  const edgePos: number[] = [];
  const addEdges = (g: THREE.BufferGeometry, ox: number, oy: number, oz: number) => {
    const e = new THREE.EdgesGeometry(g, 28);
    const a = e.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) edgePos.push(a[i] + ox, a[i + 1] + oy, a[i + 2] + oz);
    e.dispose();
  };
  const decoMeshes: THREE.Mesh[] = [];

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
    // 坂に建つ建物は、低い側の地面から高い側の地面＋建物の高さまで伸ばす（埋もれも浮きも出ないように）
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      const g = heightAt(ring[i], ring[i + 1]);
      lo = Math.min(lo, g);
      hi = Math.max(hi, g);
    }
    const sink = 1.5;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: hi - lo + b.h + sink, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const [cx, cy] = centroid(ring);
    // トゥーン調のときの屋根の色を、建物ごとに 4 色から選ぶ
    const tone = fract(Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453);
    geo.setAttribute("aTone", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(tone), 1));
    const base = lo - sink;
    if (!inCampus(cx, cy) && !b.osm) {
      geo.translate(0, base, 0);
      outsideGeos.push(geo);
      continue;
    }
    geo.translate(-cx, 0, cy);
    const picked = b.osm?.find((nm) => opts.pickable.includes(nm));
    const mat = picked ? makeBuildingMaterial(0xe9e8e4) : campusMat;
    if (picked) {
      mat.emissive.setHex(0xffd54a);
      mat.emissiveIntensity = 0;
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, base, -cy);
    // 建物の飾り：各階のひさし、屋上のふち、屋上の設備（本物とは違うが、凹凸を出すため）
    const roofTop = hi - lo + b.h + sink;
    addEdges(geo, cx, base, -cy);
    const gear = rooftopGear(ring, cx, cy, roofTop);
    if (gear) addEdges(gear, cx, base, -cy);
    const parts = [...facadeLedges(ring, cx, cy, base, hi + 1.2, base + roofTop), gear].filter(
      (g): g is THREE.BufferGeometry => !!g,
    );
    const deco = parts.length ? mergeGeometries(parts) : null;
    parts.forEach((g) => g.dispose());
    if (deco) {
      const g = new THREE.Mesh(deco, gearMat);
      g.castShadow = g.receiveShadow = true;
      mesh.add(g);
      decoMeshes.push(g);
    }
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { names: b.osm ?? [], top: hi + b.h, picked };
    scene.add(mesh);
    buildingMeshes.push(mesh);
    if (picked) pickMeshes.set(picked, mesh);
    // 読み込んだとき、外側の建物から内側へ順に立ち上がる
    grow.push({ obj: mesh, delay: Math.max(0, 620 - Math.hypot(cx + 40, cy + 40)) * 3.2 });
  }
  let townMesh: THREE.Mesh | null = null;
  if (outsideGeos.length) {
    const merged = mergeGeometries(outsideGeos);
    addEdges(merged, 0, 0, 0);
    const town = new THREE.Mesh(merged, outsideMat);
    town.castShadow = town.receiveShadow = true;
    scene.add(town);
    grow.push({ obj: town, delay: 0 });
    outsideGeos.forEach((x) => x.dispose());
    townMesh = town;
  }

  // ---- 木と草（航空写真から読み取った場所に置く） ----
  const A = 512;
  const ac = document.createElement("canvas");
  ac.width = ac.height = A;
  const actx = ac.getContext("2d", { willReadFrequently: true })!;
  actx.drawImage(aerial.image as CanvasImageSource, 0, 0, A, A);
  const apix = actx.getImageData(0, 0, A, A).data;
  const toLinear = (v: number) => Math.pow(v / 255, 2.2);
  const photoAt = (x: number, y: number): [number, number, number] => {
    const i = Math.min(A - 1, Math.max(0, Math.floor(((x + half) / (half * 2)) * A)));
    const j = Math.min(A - 1, Math.max(0, Math.floor(((half - y) / (half * 2)) * A)));
    const k = (j * A + i) * 4;
    return [toLinear(apix[k]), toLinear(apix[k + 1]), toLinear(apix[k + 2])];
  };
  const wind = { value: 0 };
  const vegEnv = { scene, heightAt, time: wind, small };
  const trees = createTrees(treeData.trees, vegEnv);
  const grass = createGrass(grassMask, photoAt, half, vegEnv);

  // ---- 街灯と車 ----
  const lampPos = placeLamps(data, heightAt, small ? 30 : 56);
  const lamps = createLampMeshes(scene, lampPos);
  const traffic = createTraffic(scene, data, heightAt, small ? 8 : 20);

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
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: small ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // つやのある面に太陽がちょうど映ると、明るさが計算の上限を超えて NaN になり、
  // 光のにじみ（bloom）で画面全体に広がって真っ暗になる。にじみの前に取り除く
  composer.addPass(
    new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = vec3(0.0);
          gl_FragColor = vec4(clamp(c.rgb, 0.0, 32.0), 1.0);
        }`,
    }),
  );
  // 水面や窓のきらめきだけが少しにじむように
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.55, 0.5, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // 映像っぽい色にする：コントラスト、暗部は青く明部は暖かく、周辺を少し暗く、細かい粒子
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uNight: night, uGrain: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uNight; uniform float uGrain; varying vec2 vUv;
      float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        // 画面の端ほど色が少しずれる（レンズの色収差）
        vec2 ca = (vUv - 0.5) * 0.0022;
        vec3 c = vec3(texture2D(tDiffuse, vUv + ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - ca).b);
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.4);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c += mix(vec3(-0.015, 0.004, 0.03), vec3(-0.02, -0.005, 0.04), uNight) * (1.0 - l) + vec3(0.035, 0.016, -0.022) * l * (1.0 - uNight);
        c = mix(vec3(l), c, 1.22);
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * 0.6;
        c += (rnd(vUv * 1000.0 + fract(uTime)) - 0.5) * 0.022 * uGrain;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(grade);
  const toonGrade = new ShaderPass(toonGradeShader());
  composer.addPass(toonGrade);

  // ---- トゥーン調のスタイル（イラスト・ポップ・シンプル）の材質 ----
  // WebGL は作り直さず、材質・光・空・後処理だけを差し替える
  const toonU = createToonUniforms();
  const ramps = {
    illust: makeRamp(LOOKS.illust.ramp, LOOKS.illust.smooth),
    pop: makeRamp(LOOKS.pop.ramp, LOOKS.pop.smooth),
    simple: makeRamp(LOOKS.simple.ramp, LOOKS.simple.smooth),
  };
  const landCv = document.createElement("canvas");
  landCv.width = landCv.height = small ? 2048 : 4096;
  const landTex = new THREE.CanvasTexture(landCv);
  landTex.colorSpace = THREE.SRGBColorSpace;
  landTex.anisotropy = maxAniso;
  const tGround = toonGroundMaterial(toonU, landTex, ramps.illust);
  // 周りの地面と斜面は陰影を付けない（斜面の三角形が筋に見えないように）。霧の中に溶かす
  const tOuterBasic = withFog(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const tWater = toonWaterMaterial(toonU, new THREE.Color(), ramps.illust);
  const tBuilding = toonBuildingMaterial(toonU, ramps.illust);
  const tGear = toonPlain(0xffffff, ramps.illust, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const toonMats: THREE.MeshToonMaterial[] = [tGround, tWater, tBuilding, tGear];
  const pickToon: THREE.MeshToonMaterial[] = [];
  const swaps: { mesh: THREE.Mesh; real: THREE.Material; toon: THREE.Material }[] = [
    { mesh: terrain, real: groundMat, toon: tGround },
    { mesh: outer, real: wideMat, toon: tOuterBasic },
    { mesh: apronMesh, real: wideMat, toon: tOuterBasic },
    ...waterMeshes.map((w) => ({ mesh: w, real: waterMat, toon: tWater })),
    ...decoMeshes.map((g) => ({ mesh: g, real: gearMat, toon: tGear })),
  ];
  if (townMesh) swaps.push({ mesh: townMesh, real: outsideMat, toon: tBuilding });
  for (const m of buildingMeshes) {
    const real = m.material as THREE.MeshStandardMaterial;
    let toon: THREE.Material = tBuilding;
    if (m.userData.picked) {
      const pt = toonBuildingMaterial(toonU, ramps.illust);
      pt.emissiveIntensity = 0;
      toonMats.push(pt);
      pickToon.push(pt);
      toon = pt;
      m.userData.hl = [real, pt];
    }
    swaps.push({ mesh: m, real, toon });
  }
  const edgeGeo = new LineSegmentsGeometry();
  edgeGeo.setPositions(new Float32Array(edgePos));
  const edgeMat = new LineMaterial({ color: 0x000000, linewidth: 1.6, transparent: true, opacity: 1 });
  edgeMat.fog = true;
  Object.assign(edgeMat.uniforms, fogUniforms);
  edgeMat.resolution.set(container.clientWidth, container.clientHeight);
  const edges = new LineSegments2(edgeGeo, edgeMat);
  edges.frustumCulled = false;
  edges.visible = false;
  scene.add(edges);
  const toonSky = createToonSky();
  const tmpC = new THREE.Color();
  let style: MapStyle = "real";
  let look: ToonLook | null = null;
  let shadowDirty = true;
  const applyStyle = (next: MapStyle) => {
    style = next;
    look = next === "real" ? null : LOOKS[next];
    for (const w of swaps) w.mesh.material = look ? w.toon : w.real;
    grass.setVisible(!look);
    if (look && next !== "real") {
      const ramp = ramps[next];
      for (const m of toonMats) m.gradientMap = ramp;
      applyLookUniforms(toonU, look);
      paintLand(landCv, data, look.land);
      landTex.needsUpdate = true;
      tOuterBasic.color.set(look.outside);
      tWater.color.set(look.water);
      tGear.color.set(look.gear);
      for (const m of pickToon) m.emissive.set(look.pickGlow);
      trees.setLook({ ramp, ...look.tree });
      traffic.setLook({ ramp }, look.cars);
      lamps.setVisible(look.lamps);
      sky.material = toonSky;
      edges.visible = !!look.edge;
      if (look.edge) {
        edgeMat.color.set(look.edge.color);
        edgeMat.linewidth = look.edge.width;
      }
      renderer.toneMapping = THREE.NoToneMapping;
      scene.environment = null;
      grade.enabled = false;
      toonGrade.enabled = true;
      toonGrade.uniforms.uStyle.value = look.grade;
      bloom.threshold = 1.1;
      fog.density = look.fogDensity;
    } else {
      trees.setLook(null);
      traffic.setLook(null, true);
      lamps.setVisible(true);
      sky.material = skyMat;
      edges.visible = false;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      grade.enabled = true;
      toonGrade.enabled = false;
      bloom.threshold = 0.9;
      bloom.enabled = true;
      fog.density = 0.00045;
      hemi.color.setHex(0x8f86c4);
      hemi.groundColor.setHex(0x4a3528);
    }
    shadowDirty = true;
  };

  // ---- 動き ----
  let selected: THREE.Mesh | null = null;
  let hovered: THREE.Mesh | null = null;
  let labels: SceneLabel[] = [];
  let fly: { from: THREE.Vector3; to: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t: number; dur: number } | null = null;
  let nightTarget = 0;
  const start = performance.now();
  const clock = new THREE.Clock();

  const intro = !reducedMotion;
  // 建物が立ち上がり終わる時刻（輪郭線はそのあとで浮かび上がらせる）
  const introEnd = intro ? 300 + Math.max(0, ...grow.map((g) => g.delay)) + 700 : 0;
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
  const fogDay = new THREE.Color(0.34, 0.24, 0.32);
  const fogNight = new THREE.Color(0.02, 0.025, 0.05);
  const fogSunDay = new THREE.Color(1.5, 0.62, 0.28);
  const fogSunNight = new THREE.Color(0.03, 0.035, 0.06);
  let shadowNv = -1;
  // 撮影用（トップのループ動画を作るとき）：時間を止め、カメラを決めた位置に置いて描く
  let fixedNow: number | null = null;
  const frame = () => {
    const dt = fixedNow === null ? Math.min(clock.getDelta(), 0.05) : 0;
    const now = fixedNow ?? performance.now() - start;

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
    const ground = heightAt(camera.position.x, -camera.position.z) + 3;
    if (camera.position.y < ground) camera.position.y = ground;

    if (intro) {
      for (const gr of grow) {
        const t = THREE.MathUtils.clamp((now - 300 - gr.delay) / 700, 0, 1);
        gr.obj.scale.y = Math.max(0.001, easeOutBack(t));
      }
    }

    // 昼と夜
    const goalNight = styleHasNight(style) ? nightTarget : 0;
    night.value += (goalNight - night.value) * Math.min(1, dt * 2.5);
    const nv = night.value;
    const lerp = THREE.MathUtils.lerp;
    if (!look) {
      sunDir.lerpVectors(SUN_DAY, SUN_NIGHT, nv).normalize();
      placeSun();
      sun.intensity = lerp(5.2, 0.35, nv);
      sun.color.setRGB(...lerp3([1, 0.6, 0.33], [0.5, 0.6, 1], nv));
      hemi.intensity = lerp(0.35, 0.1, nv);
      scene.environment = nv > 0.5 ? envNight : env;
      scene.environmentIntensity = lerp(0.7, 0.45, nv);
      renderer.toneMappingExposure = lerp(1.0, 1.15, nv);
      fog.color.lerpColors(fogDay, fogNight, nv);
      fogUniforms.fogSunColor.value.lerpColors(fogSunDay, fogSunNight, nv);
      fogUniforms.fogCloud.value = 0;
      su.uNight.value = nv;
      su.uTime.value = now / 1000;
      su.uFog.value.copy(fog.color);
      su.uFogSun.value.copy(fogUniforms.fogSunColor.value);
      bloom.strength = lerp(0.5, 0.4, nv);
      lamps.setLevel(0.3 + 0.4 * nv);
    } else {
      // トゥーン調：そのスタイルの昼と夜の色の間を動かす
      sunDir.lerpVectors(look.sunDay, look.sunNight, nv).normalize();
      placeSun();
      sun.intensity = lerp(look.sunI[0], look.sunI[1], nv);
      sun.color.set(look.sun[0]).lerp(tmpC.set(look.sun[1]), nv);
      hemi.intensity = lerp(look.hemiI[0], look.hemiI[1], nv);
      hemi.color.set(look.hemiSky[0]).lerp(tmpC.set(look.hemiSky[1]), nv);
      hemi.groundColor.set(look.hemiGround[0]).lerp(tmpC.set(look.hemiGround[1]), nv);
      renderer.toneMappingExposure = 1;
      fog.color.set(look.fog[0]).lerp(tmpC.set(look.fog[1]), nv);
      fogUniforms.fogSunColor.value.copy(fog.color);
      fogUniforms.fogCloud.value = (look.mistCloud ?? 0) * (1 - nv);
      // 周りの地面は陰影がないので、夜は色そのものを暗くし、夜の霧の紺に寄せる（明るい地面が残って浮かないように）
      tOuterBasic.color.set(look.outside).multiplyScalar(lerp(1, 0.25, nv)).lerp(tmpC.set(look.fog[1]), nv * 0.7);
      applySkyLook(toonSky, look, nv);
      toonSky.uniforms.uSun.value.copy(sunDir);
      toonSky.uniforms.uTime.value = now / 1000;
      toonSky.uniforms.uFog.value.copy(fog.color);
      bloom.strength = lerp(look.bloom[0], look.bloom[1], nv);
      bloom.enabled = bloom.strength > 0.01;
      lamps.setLevel(lerp(look.lampLevel[0], look.lampLevel[1], nv));
      toonU.uToonNight.value = nv;
      toonU.uToonTime.value = now / 1000;
      toonGrade.uniforms.uNight.value = nv;
      edgeMat.opacity = THREE.MathUtils.clamp((now - introEnd) / 700, 0, 1);
    }
    fogUniforms.fogTime.value = now / 1000;
    sky.position.copy(camera.position);
    traffic.update(dt);
    waterNormals.offset.set((now / 90000) % 1, (now / 140000) % 1);

    // 押せる建物：選んだもの・指したものをほんのり光らせる
    for (const [, mesh] of pickMeshes) {
      const on = mesh === selected;
      const goal = (on ? 0.1 + Math.sin(now / 280) * 0.05 : mesh === hovered ? 0.1 : 0) * (look ? look.pickBoost : 1);
      for (const mat of mesh.userData.hl as THREE.MeshStandardMaterial[]) mat.emissiveIntensity += (goal - mat.emissiveIntensity) * Math.min(1, dt * 8);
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
        // 手前のラベルほど上に重ねる（地図の枠の中だけで効く。枠に isolate を付けている）
        l.el.style.zIndex = String(Math.round((1 - v.z) * 900));
      }
    }

    wind.value = now / 1000;
    grade.uniforms.uTime.value = now / 1000;
    // 影の描き直し：光が変わっているとき、建物が伸びているとき、木の作り分けが変わったときだけ
    const treesMoved = trees.update(camera.position);
    if (treesMoved || shadowDirty || Math.abs(nv - shadowNv) > 0.005 || (intro && now < 4500)) {
      renderer.shadowMap.needsUpdate = true;
      shadowNv = nv;
      shadowDirty = false;
    }
    composer.render(dt);
    if (renderer.domElement.style.opacity === "0") renderer.domElement.style.opacity = "1";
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

  applyStyle(opts.style ?? "illust");
  toonGrade.uniforms.uRes.value.copy(size);
  toonGrade.uniforms.uDot.value = 5 * renderer.getPixelRatio();

  // 描き始める前に、すべての材質のシェーダーを組み立てておく（途中で画面が止まったり黒くなったりしないように）
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    // 組み立てに失敗しても、描くときにもう一度組み立てられる
  }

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
    edgeMat.resolution.set(w, h);
    toonGrade.uniforms.uRes.value.copy(size);
    // 大きさを変えると画面が空になるので、次のフレームを待たずにすぐ描き直す
    if (running) frame();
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
    // 撮影用：時間を止め、画面の細かい粒子を消し、解像度を上げる
    captureBegin(pixelRatio: number) {
      pause();
      fixedNow = 60000;
      fly = null;
      controls.autoRotate = false;
      controls.enabled = false;
      grade.uniforms.uGrain.value = 0;
      selected = null;
      hovered = null;
      beacon.visible = false;
      renderer.setPixelRatio(pixelRatio);
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
    },
    // 撮影用：(cx, cz) を中心に、角度 a・半径 r・高さ h の位置から見て 1 コマ描き、PNG で返す
    captureFrame(a: number, r: number, h: number, cx: number, cy: number, cz: number) {
      camera.position.set(cx + Math.cos(a) * r, cy + h, cz + Math.sin(a) * r);
      controls.target.set(cx, cy, cz);
      camera.lookAt(controls.target);
      renderer.shadowMap.needsUpdate = true;
      trees.update(camera.position, true);
      frame();
      return renderer.domElement.toDataURL("image/png");
    },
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
    // 見た目を切り替える（WebGL は作り直さない）
    setStyle(next: MapStyle) {
      if (next !== style) applyStyle(next);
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
      for (const t of [aerial, wide, concrete, waterNormals, env, envNight, grassTex, leafTex, grassMaskTex, roadTex, landTex, ...Object.values(ramps)]) t.dispose();
      // 今は使っていない側の材質（リアル／トゥーン）も消す
      for (const w of swaps) {
        w.real.dispose();
        w.toon.dispose();
      }
      for (const m of [skyMat, toonSky, edgeMat]) m.dispose();
      edgeGeo.dispose();
      lamps.dispose();
      traffic.dispose();
      trees.dispose();
      grass.dispose();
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

// 各階のひさしと屋上のふち：建物の形を少し外へ広げた薄い板を、窓の模様の階の切れ目にそろえて重ねる
function facadeLedges(ring: number[], cx: number, cy: number, base: number, from: number, roof: number) {
  let r = 0;
  for (let i = 0; i < ring.length; i += 2) r += Math.hypot(ring[i] - cx, ring[i + 1] - cy);
  r /= ring.length / 2;
  if (r < 4) return [];
  // grow：外へ広げる幅（m）。hole を付けると、内側を抜いた輪にする（屋上の写真が見えるように）
  const slab = (grow: number, y: number, thick: number, hole = 0) => {
    const k = 1 + grow / r;
    const shape = new THREE.Shape();
    for (let i = 0; i < ring.length; i += 2) {
      const x = (ring[i] - cx) * k;
      const z = (ring[i + 1] - cy) * k;
      if (i) shape.lineTo(x, z);
      else shape.moveTo(x, z);
    }
    if (hole > 0) {
      const kin = 1 - hole / r;
      const path = new THREE.Path();
      for (let i = 0; i < ring.length; i += 2) {
        const x = (ring[i] - cx) * kin;
        const z = (ring[i + 1] - cy) * kin;
        if (i) path.lineTo(x, z);
        else path.moveTo(x, z);
      }
      shape.holes.push(path);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y - base, 0);
    return g;
  };
  const out: THREE.BufferGeometry[] = [];
  // 窓の模様は world の高さ (y + 0.4) を 3.8 で割った余りで階を決めている。その切れ目に板を置く
  for (let y = Math.ceil((from + 0.4) / 3.8) * 3.8 - 0.4; y < roof - 1.5; y += 3.8) out.push(slab(0.55, y - 0.05, 0.28));
  out.push(slab(0.35, roof - 0.6, 1.1, 0.7));
  return out;
}

// 屋上の設備：屋上の中に、向きをそろえた箱（室外機・塔屋・水槽）をいくつか置く
function rooftopGear(ring: number[], cx: number, cy: number, top: number) {
  let area = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let longest = 0;
  let ang = 0;
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length;
    area += ring[i] * ring[j + 1] - ring[j] * ring[i + 1];
    minX = Math.min(minX, ring[i]);
    maxX = Math.max(maxX, ring[i]);
    minY = Math.min(minY, ring[i + 1]);
    maxY = Math.max(maxY, ring[i + 1]);
    const len = Math.hypot(ring[j] - ring[i], ring[j + 1] - ring[i + 1]);
    if (len > longest) {
      longest = len;
      ang = Math.atan2(ring[j + 1] - ring[i + 1], ring[j] - ring[i]);
    }
  }
  area = Math.abs(area) / 2;
  if (area < 120) return null;
  let seed = Math.floor(Math.abs(cx * 13.1 + cy * 7.3)) + 1;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const want = Math.min(9, Math.max(2, Math.round(area / 220)));
  const boxes: THREE.BufferGeometry[] = [];
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  for (let k = 0; k < want * 6 && boxes.length < want; k++) {
    const big = rnd() < 0.25;
    const w = big ? 4 + rnd() * 5 : 1.2 + rnd() * 2.2;
    const d = big ? 3 + rnd() * 4 : 1 + rnd() * 1.6;
    const h = big ? 2.2 + rnd() * 1.6 : 0.8 + rnd() * 0.9;
    const x = minX + rnd() * (maxX - minX);
    const y = minY + rnd() * (maxY - minY);
    // 箱の四隅（＋少し余白）が屋上に収まるときだけ置く
    const ok = [-1, 1].every((a) =>
      [-1, 1].every((b) => pointIn(x + ((a * (w / 2 + 1)) * c - b * (d / 2 + 1) * sn), y + ((a * (w / 2 + 1)) * sn + b * (d / 2 + 1) * c), ring)),
    );
    if (!ok) continue;
    // ひさしの板（インデックスなし）とまとめるので、箱もインデックスなしにそろえる
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.rotateY(-ang);
    g.translate(x - cx, top + h / 2, -(y - cy));
    boxes.push(g);
  }
  if (!boxes.length) return null;
  const merged = mergeGeometries(boxes);
  boxes.forEach((g) => g.dispose());
  return merged;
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

const fract = (x: number) => x - Math.floor(x);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => {
  const c1 = 1.5;
  return t <= 0 ? 0 : 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const lerp3 = (a: number[], b: number[], t: number) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as [number, number, number];
