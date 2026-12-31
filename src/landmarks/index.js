import { giveUp } from '../spent.js';
import { runAll } from '../frame-work.js';
import { meshoptModule, modelModule, modelTask } from '../model-module.js';
import {addBridgePlatforms, schedulePalaceTextures} from './palace-grounds.js';
// 서울 핵심 랜드마크 히어로 모델 Top 15 (7종 공유 PBR 재질 버킷, 테이퍼/돔/처마/트러스 복합 조형, 2-Tier LOD, Zero-GC, 무누수)
import * as THREE from '../three-ns.js';
import { wetFrontage, streetIrradiance, eveningWall, prepareLandmarkMaterial, measurePanes } from '../surface-highlights.js';
import { WATER_UV, paintGlass, clearGlassCaps } from './glass-paint.js';
import { warmObj, registerCutaway } from '../zero-hitch.js';
import { approachHeight, hasFixedGround } from './ground-reference.js';
import { glowName, prepareGlow, skylineGain } from './glow.js';
import { tex } from '../shell-pool.js'; // 멀티 드로우 텍스처 공유(부팅 streamer 청크)
import { SEOUL_ORIGIN, SEOUL_HERO_LANDMARKS, GOCHEOK_DOME_FOOTPRINT, GOCHEOK_DOME_PLINTH_SCALE, LANDMARK_DEM_Y } from '../districts.js';

const LM = await fetch('data/landmarks-meta.json').then(r => {
  if (!r.ok) throw new Error('landmarks-meta.json HTTP ' + r.status);
  return r.json();
});

const BUCKETS = ['stone', 'glass', 'metal', 'heritage', 'accent', 'glow', 'dark'];

// 10m DEM 타일 사전 샘플링 기준 지반 고도 (m), 근접 진입 시 실시간 heightAt()로 자동 정밀 동기화
// 표(랜드마크별 HDEM 샘플값,근거)는 public/data/world-static.json `landmarkDemY`, districts.js LANDMARK_DEM_Y live binding

// 좌표,이름,높이는 districts.js SEOUL_HERO_LANDMARKS 단일 출처 (값이 다른 항목만 landmarks-meta.json에 명시)
// The deployment metadata omits coordinates for over a thousand rows.
const heroes = new Map(SEOUL_HERO_LANDMARKS.map(l => [l.id, l]));
// Flat boxes a few centimetres in front of an ordinary building, which by now has real windows and night lights. Never loaded.
const COVERS = /^(ara-tower|pagoda-tower)$/;
export const SEOUL_TOP15_META = LM.meta.map(({ inline, ...m }) => (inline ? m : { ...heroes.get(m.id), ...m }));

// The landmark manager and nearby street layers need the same packed
// footprints. Share in-flight reads and successful results, never failures.
const collReads = new Map();
const collTask = (key, load) => (collReads.has(key) || collReads.set(key, modelTask(load)), collReads.get(key)());
const collFile = async file => {
  const r = await fetch('data/lm-coll/' + file + '.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};
// Outlines sharing a file (collG) are keyed by landmark id.
export const readLandmarkColl = (id, area) => collTask(id, async () => {
  const c = area ? (await collTask(area, () => collFile(area)))[id] : await collFile(id);
  if (!Array.isArray(c)) throw new Error('lm-coll ' + id + ': not an array');
  return c;
});

// The model and the exclusion share the surveyed OSM outline.
const GOCHEOK_META = heroes.get('gocheok-dome');
export const GOCHEOK_DOME_OUTLINE = GOCHEOK_DOME_FOOTPRINT.map(([lat, lon]) => [
  (lon - GOCHEOK_META.lon) * SEOUL_ORIGIN.kx,
  -(lat - GOCHEOK_META.lat) * SEOUL_ORIGIN.kz,
]);

// ── 공유 커튼월 PBR 텍스처 + 야간 오피스 발광 아틀라스 (단 2 텍스처) ──────────
export { WATER_UV };

function createGlassFacadeTextures() {
  const tiles = paintGlass().map(canvas => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
  tiles[0].anisotropy = 4;
  return tiles;
}

// Push 5: World-space Korean granite ashlar masonry (장대석/화강석) + mortar normal/roughness relief + base weathering AO (0 extra textures, 0 extra DC)
function installLandmarkStoneAshlar(mat) {
  const S = LM.ashlar;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', S.vCommon)
      .replace('#include <project_vertex>', S.vProj);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', S.fCommon)
      .replace('#include <color_fragment>', S.fColor)
      .replace('#include <roughnessmap_fragment>', S.fRough)
      .replace('#include <normal_fragment_maps>', S.fNorm);
  };
  mat.customProgramCacheKey = () => 'seoul-landmark-granite-ashlar-v1';
  mat.clone = function () {
    const c = Object.getPrototypeOf(this).clone.call(this);
    c.onBeforeCompile = this.onBeforeCompile;
    c.customProgramCacheKey = this.customProgramCacheKey;
    return c;
  };
}

function createSharedMaterials(glassTex) {
  const out = {};
  for (const k of BUCKETS) {
    const [em, ei, roughness, metalness, ns, env] = LM.matCfg[k];
    const o = { vertexColors: true, roughness, metalness };
    if (em != null) { o.emissive = new THREE.Color(em); o.emissiveIntensity = ei; }
    if (ns != null) o.normalScale = new THREE.Vector2(ns, ns);
    if (env != null) o.envMapIntensity = env;
    if (k === 'glass') [o.map, o.emissiveMap] = glassTex;
    if (k === 'metal') o.roughness = Math.max(.42, roughness);
    out[k] = new THREE.MeshStandardMaterial(o);
    if (k === 'glass' || k === 'metal') prepareLandmarkMaterial(out[k], k === 'glass');
  }
  installLandmarkStoneAshlar(out.stone);
  return out;
}

// ── 단일 BufferGeometry 버킷 빌더 (선형 RGB 정점색 + 복합 조형 프리미티브) ──────
const _tmpCol = new THREE.Color();

class BucketGeo {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.col = [];
  }
  pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, u0 = 0, v0 = 0, u1 = 0, v1 = 0, u2 = 0, v2 = 0) {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-8) return;
    nx /= len; ny /= len; nz /= len;
    this.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.uv.push(u0, v0, u1, v1, u2, v2);
    this.col.push(r, g, b, r, g, b, r, g, b);
  }
  pushQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, r, g, b, uMax = 0, vMax = 0) {
    this.pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, 0, 0, uMax, 0, uMax, vMax);
    this.pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b, 0, 0, uMax, vMax, 0, vMax);
  }
  // 정점별 법선,색 사각형 (곡면 셸 스무드 셰이딩용), P=[a,b,c,d] 각 [x,y,z], N 동일, C 각 [r,g,b]
  pushQuadSmooth(P, N, C, uMax = 0, vMax = 0) {
    const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2];
    const vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-8) return;
    const UV = [0, 0, uMax, 0, uMax, vMax, 0, vMax];
    for (const t of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(P[t][0], P[t][1], P[t][2]);
      this.nor.push(N[t][0], N[t][1], N[t][2]);
      this.uv.push(UV[t * 2], UV[t * 2 + 1]);
      this.col.push(C[t][0], C[t][1], C[t][2]);
    }
  }
  toGeometry() {
    if (!this.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.computeBoundingSphere();
    return geo;
  }
}

export const UV_METRIC = 6; // PBR 노멀/거칠기 1타일 = 6m

// Use the same local X/Z axes for walls, roof surfaces and rings.
function localPoint(cx, cz, ry) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
}

function quad(g, a, b, c, d, color, u, v, shade = 1) {
  g.pushQuad(...a, ...b, ...c, ...d, color[0] * shade, color[1] * shade, color[2] * shade, u, v);
}

// Ordinary and leaning boxes share winding, shade and UV scales.
function prismFaces(A, bucket, base, top, y0, y1, w, d, length, hex, bayW, floorH, capTop, capBottom) {
  const g = A.b[bucket], hx = w * 0.5, hz = d * 0.5;
  const p00 = base(-hx, y0, -hz), p10 = base(hx, y0, -hz), p11 = base(hx, y0, hz), p01 = base(-hx, y0, hz);
  const q00 = top(-hx, y1, -hz), q10 = top(hx, y1, -hz), q11 = top(hx, y1, hz), q01 = top(-hx, y1, hz);
  const span = bayW > 0 ? bayW * 4 : UV_METRIC;
  const uW = w / span, uD = d / span, vH = length / (floorH > 0 ? floorH * 4 : UV_METRIC);
  const front = A.rgb(hex, 1), back = A.rgb(hex, 0.94);
  quad(g, p01, p11, q11, q01, front, uW, vH);
  quad(g, p10, p00, q00, q10, back, uW, vH);
  quad(g, p00, p01, q01, q00, A.rgb(hex, 0.89), uD, vH);
  quad(g, p11, p10, q10, q11, A.rgb(hex, 0.92), uD, vH);
  if (capTop) quad(g, q01, q11, q10, q00, A.rgb(hex, 1.05), w / UV_METRIC, d / UV_METRIC);
  if (capBottom) quad(g, p00, p10, p11, p01, back, w / UV_METRIC, d / UV_METRIC);
}

// The soffit follows the same facets as the top. Close the ends of an open arc.
function shellFaces(g, section, segs, outer, inner, rim, h, edgeV, bayW, floorH, closed) {
  const v = h / (floorH > 0 ? 4 * floorH : UV_METRIC);
  let [base, top, inside, lip] = section(0);
  for (let i = 0; i < segs; i++) {
    const [b, t, a, l] = section((i + 1) / segs);
    const width = Math.hypot(b[0] - base[0], b[2] - base[2]);
    const u = width / (bayW > 0 ? 4 * bayW : UV_METRIC);
    quad(g, b, base, top, t, outer, u, v);
    quad(g, inside, a, l, lip, inner, u, v);
    quad(g, t, top, lip, l, rim, width / UV_METRIC, edgeV);
    quad(g, a, inside, base, b, inner, u, edgeV);
    if (!closed) {
      if (i === 0) quad(g, base, inside, lip, top, inner, edgeV, h / UV_METRIC);
      if (i === segs - 1) quad(g, a, b, t, l, inner, edgeV, h / UV_METRIC);
    }
    base = b; top = t; inside = a; lip = l;
  }
}

export class LandmarkAssembler {
  constructor() {
    this.b = {};
    for (const k of BUCKETS) this.b[k] = new BucketGeo();
  }
  rgb(hex, shade = 1) {
    _tmpCol.setHex(hex, THREE.SRGBColorSpace);
    return [
      Math.min(1, _tmpCol.r * shade),
      Math.min(1, _tmpCol.g * shade),
      Math.min(1, _tmpCol.b * shade),
    ];
  }
  // 회전 가능한 직육면체 (bottom y0 ~ y0+h)
  box(bucket, cx, y0, cz, w, h, d, ry, hex, bayW = 0, floorH = 0, capBottom = false, capTop = true) {
    const pt = localPoint(cx, cz, ry);
    prismFaces(this, bucket, pt, pt, y0, y0 + h, w, d, h, hex, bayW, floorH, capTop, capBottom);
  }
  // 테이퍼 다각기둥 / 원통 / 팔각 타워
  frustum(bucket, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, ry, hex, bayW = 0, floorH = 0, capTop = true, capBot = false) {
    const g = this.b[bucket], point = localPoint(cx, cz, ry), y1 = y0 + h;
    const bottom = [], top = [], cos = [], sin = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2, theta = a + Math.PI / segs;
      const x = Math.cos(theta), z = Math.sin(theta);
      bottom.push(point(x * rx0, y0, z * rz0));
      top.push(point(x * rx1, y1, z * rz1));
      // The cap texture uses the unshifted angle.
      cos.push(Math.cos(a));
      sin.push(Math.sin(a));
    }
    const v = h / (floorH > 0 ? floorH * 4 : UV_METRIC);
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs, a = bottom[i], b = bottom[j];
      const u = Math.hypot(b[0] - a[0], b[2] - a[2]) / (bayW > 0 ? bayW * 4 : UV_METRIC);
      const color = this.rgb(hex, 0.88 + 0.12 * Math.abs(cos[i]));
      quad(g, b, a, top[i], top[j], color, u, v);
    }
    const cap = (ring, y, rx, rz, up) => {
      const color = this.rgb(hex, up ? 1.04 : 0.78);
      const u = rx / UV_METRIC, v = rz / UV_METRIC;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs, a = up ? j : i, b = up ? i : j;
        g.pushTri(cx, y, cz, ...ring[a], ...ring[b], ...color, 0, 0, cos[a] * u, sin[a] * v, cos[b] * u, sin[b] * v);
      }
    };
    if (capTop) cap(top, y1, rx1, rz1, true);
    if (capBot) cap(bottom, y0, rx0, rz0, false);
  }
  // 분할 테이퍼 날개(롯데월드타워 상부 분할 크라운 등)
  splitArcWall(bucket, cx, y0, cz, rx0, rz0, rx1, rz1, h, aStart, aEnd, segs, thick, ry, hex, bayW = 0, floorH = 0) {
    const point = localPoint(cx, cz, ry), outer = this.rgb(hex, 0.95);
    const section = t => {
      const angle = aStart + (aEnd - aStart) * t;
      const x = Math.cos(angle), z = Math.sin(angle);
      const inset = r => Math.max(1, r - thick);
      return [
        point(x * rx0, y0, z * rz0), point(x * rx1, y0 + h, z * rz1),
        point(x * inset(rx0), y0, z * inset(rz0)), point(x * inset(rx1), y0 + h, z * inset(rz1)),
      ];
    };
    shellFaces(this.b[bucket], section, segs, outer, this.rgb(hex, 0.85), outer, h, thick / UV_METRIC, bayW, floorH, false);
  }
  // 중공 타원/원형 그릇,캔틸레버 링 (잠실,상암 스타디움, 예술의전당)
  ringShell(bucket, cx, y0, cz, rIn0, rOut0, rIn1, rOut1, h, segs, aspectZ, ry, hex) {
    const point = localPoint(cx, cz, ry);
    const section = t => {
      const x = Math.cos(t * Math.PI * 2), z = Math.sin(t * Math.PI * 2);
      return [
        point(x * rOut0, y0, z * rOut0 * aspectZ), point(x * rOut1, y0 + h, z * rOut1 * aspectZ),
        point(x * rIn0, y0, z * rIn0 * aspectZ), point(x * rIn1, y0 + h, z * rIn1 * aspectZ),
      ];
    };
    const width = Math.max(0.2, Math.abs(rOut1 - rIn1) / UV_METRIC);
    shellFaces(this.b[bucket], section, segs, this.rgb(hex, 0.96), this.rgb(hex, 0.86), this.rgb(hex, 1.04), h, width, 0, 0, true);
  }
  // 타원 돔 + 선택적 스탠딩심 리브,큐폴라 랜턴 (국회의사당, 구 서울역, 시청 도서관, 더현대 아트리움)
  dome(bucket, cx, y0, cz, rx, ryH, rz, segs, rings, hex, opts = null) {
    const g = this.b[bucket], [red, green, blue] = this.rgb(hex);
    const uStep = (Math.PI * 2 * rx) / (segs * UV_METRIC);
    const vStep = (Math.PI * 0.5 * ryH) / (rings * UV_METRIC);
    const point = localPoint(cx, cz, opts?.ry || 0);
    // Use the same latitude and longitude for the shell and the raised ribs.
    const sample = (longitude, latitude, offset = 0) => {
      const a = longitude * Math.PI * 2, phi = latitude * (Math.PI * 0.5), scale = Math.cos(phi);
      return point(Math.cos(a) * (rx + offset) * scale, y0 + Math.sin(phi) * ryH, Math.sin(a) * (rz + offset) * scale);
    };
    const row = j => {
      const points = [];
      for (let i = 0; i <= segs; i++) points.push(sample(i / segs, j / rings));
      return points;
    };
    let lower = row(0);
    for (let j = 0; j < rings; j++) {
      const upper = j === rings - 1 ? null : row(j + 1);
      const tint = 0.88 + 0.14 * (j / rings);
      const color = [red * tint, green * tint, blue * tint];
      const width = uStep * Math.cos((j / rings) * (Math.PI * 0.5));
      for (let i = 0; i < segs; i++) {
        const a = lower[i + 1], b = lower[i];
        if (upper) quad(g, a, b, upper[i], upper[i + 1], color, width, vStep);
        else g.pushTri(...a, ...b, cx, y0 + ryH, cz, ...color, uStep, 0, 0, 0, uStep * 0.5, vStep);
      }
      lower = upper;
    }
    if (opts?.ribs > 0) {
      const thick = opts.ribThick ?? Math.max(0.14, rx * 0.018);
      for (let i = 0; i < opts.ribs; i++) {
        let prev = sample(i / opts.ribs, 0, thick * 0.5);
        for (let j = 1; j <= rings; j++) {
          const next = sample(i / opts.ribs, j / rings, thick * 0.5);
          this.beam(opts.ribBucket || 'metal', ...prev, ...next, thick, opts.ribHex ?? 0x2a6156);
          prev = next;
        }
      }
    }
    if (opts?.lantern) {
      const lr = Math.max(0.9, rx * 0.18), lh = Math.max(1.8, ryH * 0.24);
      const topY = y0 + ryH - 0.2;
      this.frustum('stone', cx, topY, cz, lr * 1.15, lr * 1.15, lr, lr, lh * 0.65, 8, 0, 0xe4ddd0);
      this.frustum('glow', cx, topY + lh * 0.12, cz, lr * 0.92, lr * 0.92, lr * 0.92, lr * 0.92, lh * 0.42, 8, 0, 0xffe4a8, 0, 0, false, false);
      this.dome(bucket, cx, topY + lh * 0.65, cz, lr * 1.05, lh * 0.55, lr * 1.05, 8, 3, opts.lanternHex ?? hex);
      this.frustum('metal', cx, topY + lh * 1.15, cz, lr * 0.14, lr * 0.14, 0.06, 0.06, lh * 0.75, 6, 0, 0xc8d2dc);
    }
  }
  // 한국 전통 곡선 팔작지붕 (현수선 처마 반전 + 단청 공포 3단 + 용마루,추녀마루 + 취두)
  koreanRoof(cx, y0, cz, w, d, h, ry, tileHex, eaveHex, ridgeHex, tileWriter = null) {
    const hw = w * 0.5, hd = d * 0.5;
    const pt = localPoint(cx, cz, ry);

    // 3단 단청 공포,서까래 띠 (녹청 평방 + 주홍 창방 + 금빛 공포 포인트)
    this.box('heritage', cx, y0 - 0.85, cz, w * 0.80, 0.34, d * 0.76, ry, 0x9c2c20, 0, 0, true);
    this.box('heritage', cx, y0 - 0.52, cz, w * 0.84, 0.38, d * 0.80, ry, eaveHex, 0, 0, true);
    this.box('heritage', cx, y0 - 0.16, cz, w * 0.88, 0.20, d * 0.84, ry, 0xc89d4c, 0, 0, true);

    const g = tileWriter || this.b.heritage;
    const front = this.rgb(tileHex, 1.02);
    const back = this.rgb(tileHex, 0.90);
    // 처마 밑면: 서까래,부연에 칠한 녹청 단청(eaveHex). 예전 0x2a1f1a(짙은 밤색)는 아래를 보는 면이라 낮에도 새까맸음
    const soffit = this.rgb(eaveHex, 1.3);
    const rw = Math.max(2.2, w * 0.44);
    const rhw = rw * 0.5;
    const lift = Math.min(1.6, Math.max(0.55, h * 0.26)); // 추녀 처마 반전 곡률
    const nx = 4, ny = 4;

    // Sample the two curved slopes once. Their boundary rows also form the gables and ribs.
    const slope = side => Array.from({ length: nx + 1 }, (_, i) => {
      const s = -1 + (2 * i) / nx;
      const x = s * hw, z = side * hd * (0.96 + 0.04 * s * s);
      const rise = lift * Math.pow(Math.abs(s), 2.1);
      return Array.from({ length: ny + 1 }, (_, j) => {
        const t = j / ny;
        return pt(x + (s * rhw - x) * t, y0 + Math.pow(t, 1.55) * h + rise * (1 - t), z * (1 - t));
      });
    });
    const a = slope(1), b = slope(-1), u = w / (nx * 4.5), v = h / (ny * 3);
    const strip = (left, right, tiles, width, base, gain) => {
      for (let j = 1; j <= ny; j++) {
        quad(g, left[j - 1], right[j - 1], right[j], left[j], tiles, width, v, base + gain * (j / ny));
      }
    };
    for (let i = 0; i < nx; i++) strip(a[i], a[i + 1], front, u, 0.92, 0.10);
    for (let i = 0; i < nx; i++) strip(b[i + 1], b[i], back, u, 0.92, 0.10);
    strip(b[0], a[0], back, d / 4.5, 0.86, 0.12);
    strip(a[nx], b[nx], back, d / 4.5, 0.86, 0.12);
    // 기와의 가장자리를 따라 처마 마구리와 공포까지의 밑면을 닫는다. 두께 14cm는 추정값.
    // 청와대는 전용 기와 골을 그린 후 휘어진 밑면을 두 겹으로 댄다.
    if (!tileWriter) {
      const edge = (side, i) => {
        const p = (side > 0 ? a[i] : b[nx - i])[0];
        const inner = pt(side * (2 * i / nx - 1) * hw * .84, y0 - .12, side * hd * .8);
        return [p, [p[0], p[1] - .14, p[2]], inner];
      };
      const join = (l, r) => {
        for (let i = 0; i < 2; i++) quad(g, l[i + 1], r[i + 1], r[i], l[i], soffit, 1, .2);
      };
      for (const side of [-1, 1]) {
        for (let i = 0; i < nx; i++) join(edge(side, i), edge(side, i + 1));
        join(edge(side, nx), edge(-side, 0));
      }
    }

    // 용마루 + 양단 취두 장식 + 4개 추녀마루(내림마루) 리브
    this.box('heritage', cx, y0 + h - 0.12, cz, rw + 1.0, 0.62, 0.78, ry, ridgeHex, 0, 0, true);
    for (const side of [-1, 1]) {
      this.box('heritage', ...pt(side * (rhw + 0.35), y0 + h + 0.25, 0), 0.85, 0.95, 0.85, ry, ridgeHex, 0, 0, true);
    }
    for (const edge of [b[0], b[nx], a[0], a[nx]]) {
      for (let i = 1; i <= ny; i++) this.beam('heritage', ...edge[i - 1], ...edge[i], 0.26, ridgeHex);
    }
  }
  // 3D 구조 트러스,케이블,다이아그리드 빔
  beam(bucket, x0, y0, z0, x1, y1, z1, thick, hex) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
    const g = this.b[bucket];
    const color = this.rgb(hex, 0.96);
    const ux = dx / len, uy = dy / len, uz = dz / len;
    const normal = (ax, ay, az) => {
      const x = uy * az - uz * ay, y = uz * ax - ux * az, z = ux * ay - uy * ax;
      const scale = Math.hypot(x, y, z) || 1;
      return [(x / scale) * thick, (y / scale) * thick, (z / scale) * thick];
    };
    const p = Math.abs(uy) > 0.92 ? normal(1, 0, 0) : normal(0, 1, 0);
    const q = normal(...p);
    const ends = (x, y, z) => [
      [x + p[0], y + p[1], z + p[2]], [x + q[0], y + q[1], z + q[2]],
      [x - p[0], y - p[1], z - p[2]], [x - q[0], y - q[1], z - q[2]],
    ];
    const a = ends(x0, y0, z0), b = ends(x1, y1, z1);
    const shades = [1, 0.9, 0.85, 0.95];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(g, a[i], a[j], b[j], b[i], color, (thick * 2) / UV_METRIC, len / UV_METRIC, shades[i]);
    }
  }
  // 파라메트릭 곡면 셸 (DDP, 서울시청 웨이브, COEX 웨이브, KTX 역 지붕)
  curvedShell(bucket, cx, y0, cz, lenX, lenZ, thick, segX, segZ, ry, hFn, hex, thickFn = null, panelled = false) {
    const g = this.b[bucket];
    const cs = Math.cos(ry), sn = Math.sin(ry), point = localPoint(cx, cz, ry);
    const [red, green, blue] = this.rgb(hex, 1.03), under = this.rgb(hex, 0.78), edge = this.rgb(hex, 0.91);
    const uStep = (lenX / segX) / UV_METRIC, vStep = (lenZ / segZ) / UV_METRIC;
    const th = (u, v) => thickFn ? thickFn(u, v) : thick;
    const below = (u, v) => hFn(u, v) - th(u, v);
    const panelNormal = new THREE.Vector3(), cornerNormal = new THREE.Vector3();
    const blend = (corners, key, side) => {
      panelNormal.set(0, 0, 0);
      for (const corner of corners) panelNormal.add(corner[key]);
      panelNormal.normalize();
      return corners.map(c => cornerNormal.copy(c[key]).lerp(panelNormal, 0.45)
        .normalize().multiplyScalar(side).toArray());
    };
    // Panel edges use bounded differences. The smooth surface keeps its finer sample interval.
    const slope = (fn, t, steps, length) => {
      if (!panelled) return -(fn(t + 1e-3) - fn(t - 1e-3)) / (2e-3 * length);
      const low = Math.max(-0.5, t - 0.5 / steps), high = Math.min(0.5, t + 0.5 / steps);
      return (fn(low) - fn(high)) / ((high - low) * length);
    };
    const gradient = (height, u, v) => {
      let x = slope(t => height(t, v), u, segX, lenX);
      let z = slope(t => height(u, t), v, segZ, lenZ);
      if (panelled) return new THREE.Vector3(x * cs + z * sn, 1, -x * sn + z * cs).normalize();
      const up = 1 / Math.hypot(x, 1, z);
      x *= up; z *= up;
      return [x * cs + z * sn, up, -x * sn + z * cs];
    };
    // Retain the two rows bounding the current strip. Neighbours share their samples.
    const row = ix => {
      const u = ix / segX - 0.5;
      return Array.from({ length: segZ + 1 }, (_, iz) => {
        const v = iz / segZ - 0.5, y = y0 + hFn(u, v);
        return {
          top: point(u * lenX, y, v * lenZ),
          base: point(u * lenX, y - th(u, v), v * lenZ),
          up: gradient(hFn, u, v),
          down: panelled ? gradient(below, u, v) : null,
          shade: 0.96 + 0.06 * Math.cos((u + v) * 3.2),
        };
      });
    };
    const bottom = Array(4).fill(under);
    const close = (a, b, span) => quad(g, a.base, a.top, b.top, b.base, edge, span, thick / UV_METRIC);
    let left = row(0);
    for (let ix = 0; ix < segX; ix++) {
      const right = row(ix + 1);
      for (let iz = 0; iz < segZ; iz++) {
        const a = left[iz], b = right[iz], c = right[iz + 1], d = left[iz + 1];
        const top = [d, c, b, a];
        const tint = panelled ? ((ix * 3 + iz * 5) % 7 - 3) * 0.008 : 0;
        const colors = top.map(p => {
          const sh = p.shade + tint;
          return [red * sh, green * sh, blue * sh];
        });
        g.pushQuadSmooth(top.map(p => p.top), panelled ? blend(top, 'up', 1) : top.map(p => p.up), colors, uStep, vStep);
        if (panelled) {
          const low = [a, b, c, d];
          g.pushQuadSmooth(low.map(p => p.base), blend(low, 'down', -1), bottom, uStep, vStep);
        } else quad(g, a.base, b.base, c.base, d.base, under, uStep, vStep);
        if (iz === 0) close(a, b, uStep);
        if (iz === segZ - 1) close(c, d, uStep);
        if (ix === 0) close(d, a, vStep);
        if (ix === segX - 1) close(b, c, vStep);
      }
      left = right;
    }
  }
  // 보행 통과형 다중 반원 홍예문 석축 (6분할 반원 아치 스팬드럴 + 천장 볼트 + 이맛돌 키스톤)
  archPortalWall(cx, y0, cz, w, h, d, ry, openings, stoneHex, darkHex) {
    const hz = d * 0.5, pt = localPoint(cx, cz, ry);
    const front = this.rgb(stoneHex), back = this.rgb(stoneHex, 0.93);
    const vault = this.rgb(stoneHex, 0.5);
    const pier = (left, right) => {
      if (right > left + 0.05) {
        this.box('stone', ...pt((left + right) * 0.5, y0, 0), right - left, h, d, ry, stoneHex);
      }
    };
    let cursor = -w * 0.5;
    for (const op of openings) {
      pier(cursor, op.x0);
      const width = op.x1 - op.x0, center = (op.x0 + op.x1) * 0.5;
      const radius = Math.min(width * 0.5, op.h * 0.42), crown = y0 + op.h;
      if (h > op.h + 0.15) {
        this.box('stone', ...pt(center, crown, 0), width, h - op.h, d, ry, stoneHex);
      }
      // Adjacent arch sections share the ends of the vault and the two spandrels.
      const section = i => {
        const angle = Math.PI - (i / 6) * Math.PI;
        const x = center + Math.cos(angle) * (width * 0.5), y = crown - radius + Math.sin(angle) * radius;
        return { x, f: pt(x, y, hz), ft: pt(x, crown, hz), b: pt(x, y, -hz), bt: pt(x, crown, -hz) };
      };
      let left = section(0);
      for (let i = 1; i <= 6; i++) {
        const right = section(i), u = Math.abs(right.x - left.x) / UV_METRIC;
        quad(this.b.stone, left.f, right.f, right.ft, left.ft, front, u, radius / UV_METRIC);
        quad(this.b.stone, right.b, left.b, left.bt, right.bt, back, u, radius / UV_METRIC);
        quad(this.b.dark, right.f, left.f, left.b, right.b, vault, u, d / UV_METRIC);
        left = right;
      }
      this.box('stone', ...pt(center, crown - 0.35, 0), 0.95, 1.15, d + 0.38, ry, 0xddd6ca);
      cursor = op.x1;
    }
    pier(cursor, w * 0.5);
  }
  // ── OSM 실측 다각형 외곽 프리미티브 (A03 고척스카이돔 등, 중심 기준 별모양 다각형) ──
  // 외곽 [[x,z],...]을 음의 부호 면적(= pushQuad 외향 법선) 순서로 정렬하고 k배 등방 스케일
  static orientPoly(P, k = 1) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    const out = P.map(([x, z]) => [x * k, z * k]);
    return s > 0 ? out.reverse() : out;
  }
  // 다각형 직립 압출 (측벽 외향 + 선택적 상단 팬 캡), P는 orientPoly 결과
  polyPrism(bucket, P, y0, h, hex, capTop = true) {
    const g = this.b[bucket], y1 = y0 + h;
    for (let i = 0; i < P.length; i++) {
      const [x, z] = P[i], [u, v] = P[(i + 1) % P.length];
      const dx = u - x, dz = v - z;
      const wall = this.rgb(hex, 0.88 + 0.12 * Math.abs(Math.cos(Math.atan2(dz, dx))));
      g.pushQuad(x, y0, z, u, y0, v, u, y1, v, x, y1, z, ...wall, Math.hypot(dx, dz) / UV_METRIC, h / UV_METRIC);
    }
    if (capTop) {
      const cap = this.rgb(hex, 1.04);
      for (let i = 0; i < P.length; i++) {
        const [x, z] = P[i], [u, v] = P[(i + 1) % P.length];
        g.pushTri(0, y1, 0, x, y1, z, u, y1, v, ...cap, 0, 0, x / UV_METRIC, z / UV_METRIC, u / UV_METRIC, v / UV_METRIC);
      }
    }
  }
  // 다각형 기반 비대칭 셸 돔: 처마 외곽 P → 편심 정점(ax, az)으로 수렴, y = y0 + H,(1 − s^expo)
  domeRing(P, ax, az, s, y0, H, expo = 2.2) {
    const y = y0 + H * (1 - Math.pow(s, expo));
    return P.map(([x, z]) => [ax + (x - ax) * s, y, az + (z - az) * s]);
  }
  polyDome(bucket, P, y0, H, ax, az, rings, hex, hexTop = hex, expo = 2.2) {
    const g = this.b[bucket];
    const n = P.length;
    const base = this.rgb(hex), top = this.rgb(hexTop);
    let prev = this.domeRing(P, ax, az, 1, y0, H, expo);
    for (let k = 1; k <= rings; k++) {
      const t = k / rings;
      const cur = this.domeRing(P, ax, az, 1 - t, y0, H, expo);
      const mix = Math.min(1, t * 1.25), sh = 0.9 + 0.12 * t;
      const color = base.map((v, i) => Math.min(1, (v + (top[i] - v) * mix) * sh));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = prev[i], b = prev[j], c = cur[j], d = cur[i];
        const uS = Math.hypot(b[0] - a[0], b[2] - a[2]) / UV_METRIC;
        const vS = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
        if (k === rings) {
          g.pushTri(...a, ...b, ...c, ...color, 0, 0, uS, 0, uS * 0.5, vS);
        } else {
          quad(g, a, b, c, d, color, uS, vS);
        }
      }
      prev = cur;
    }
  }
  run(list) {
    for (const [op, ...a] of list) this[op](...a);
  }
  buildGroup(mats, name, castShadow = true) {
    clearGlassCaps(this.b.glass);
    const group = new THREE.Group();
    group.name = name;
    for (const k of BUCKETS) {
      const geo = this.b[k].toGeometry();
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mats[k]);
      m.castShadow = castShadow && k !== 'glow' && k !== 'dark';
      m.receiveShadow = k !== 'glow';
      group.add(m);
    }
    return group;
  }
}

// [JS-DIET-7/8] 히어로 스펙 테이블은 public/data/landmarks-meta.json `specs`로 이전 (기존 export 심볼,값 동일)
export const {
  HANYANG_GATE_SPECS, DOKRIPMUN_SPEC, GOCHEOK_SPEC, PEACE_GATE_SPEC, CGP_GATE_SPEC,
  BOTANIC_SPEC, DAEHANMUN_SPEC, SEOKJOJEON_SPEC, MYEONGDONG_SPEC, HYPERION_TOWERS,
  SEOUL_FOREST_SPEC, NMK_SPEC, BOSINGAK_SPEC,
  WAR_MEMORIAL_SPEC, DONHWAMUN_SPEC, INJEONGJEON_SPEC, KSPO_DOME_SPEC, NODEUL_SPEC, DMC_MBC_SPEC, TOWER_PALACE_SPEC,
  SEONGSU_TOWERS_SPEC, EUNPYEONG_HANOK_SPEC,
} = LM.specs;

// The unversioned metadata can outlive the hashed JS in a browser cache.
// Adapt the old two-roof layout before building any landmark platforms.
if (BOSINGAK_SPEC?.roof1 && !BOSINGAK_SPEC.roof) {
  const b = BOSINGAK_SPEC;
  b.roof = { ...b.roof1, h: 4.25 };
  b.steps = [2.12, .38, 10, .18];
  b.c2x = b.c1x;
  b.c2z = b.c1z;
}

// Fit two flights and a 1.25 m landing to the existing 5.7 m rise.
// The treads and both decks are also the walk surfaces before the model loads.
export function nodeulSteps() {
  const slabs = [
    // 처마 아래 통로는 남쪽 플랫폼과 같은 높이로, 뒤편과 서측 데크는 서로 맞물린다.
    ['stone', -2, -1.6, -3, 12.2, 1.96, 32, 0xd4cdc0],
    ['accent', -2, -2.2, -23.5, 77, 2.42, 11, 0xb08052],
    ['accent', -2, -2.2, -31.2, 24, 2.44, 4.6, 0xba8856],
    ['accent', -41.6, -2.2, -6.25, 7.6, 2.44, 45.5, 0xba8856],
    ['accent', -2, 5.88, 0, 12.6, .18, 6.4, 0xb08052, 0, 0, true],
    ['accent', -2, -1.2, 17.4, 72.96, 1.56, 8.8, 0xb08052],
  ];
  for (let i = 0; i < 3; i++) slabs.push(['accent', -2, -1, 22.4 + i * 1.15, 71 - i * 2, 1.32 - i / 10, 1.2, 0xba8856]);
  let z = 3.2;
  for (let i = 1; i < 32; i++) {
    const run = i === 16 ? 1.25 : .285;
    slabs.push(['stone', -6.25, -.44, z + run / 2, 2.5, 6.5 - i * 5.7 / 32, run, i === 16 ? 0xb08052 : 0xd2ccc0]);
    z += run;
  }
  return slabs;
}

// The National Museum map pin sits on the middle step of the east wing.
// Use the same stone boxes for walking and drawing, even before the near mesh loads.
export function museumPlatforms({ x0, x1, z0, z1, dir }) {
  const z = (z0 + z1) / 2, edge = dir > 0 ? x0 - 2 : x1 + 2;
  const slabs = [['stone', (x0 + x1) / 2, 2.05, z, x1 - x0 + 4.6, .28, z1 - z0 + 4.6, 0xdad4c8]];
  for (let i = 0; i < 5; ++i)
    slabs.push(['stone', edge - dir * (i * .75 + .4), -.4, z, .8, 2.2 - i * .42 + .4, 34, i % 2 ? 0xd0cabd : 0xdad4c8]);
  return slabs;
}

// 세계평화의문 양쪽 주탑만 지상까지 닿는다. 폭은 공식 정면 사진에서 추정.
export function peaceGateBlockPts(s) {
  const { wing, halfD: d } = PEACE_GATE_SPEC, a = s * wing.xIn, b = a + s * 4.9;
  return [[a, d], [b, d], [b, -d], [a, -d]];
}

export function pointInLocalPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < xi + (xj - xi) * (z - zi) / (zj - zi)) inside = !inside;
  }
  return inside;
}

// ── 덕수궁 대한문, 석조전 (중구 정동) ───────────────────────────────────
// 공용: 로컬 프레임(ry) 박스, 직선 계단(z0에서 dir 방향으로 하강, 단마다 지반 스커트)
export function localFrame(A, ry) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const V = (lx, y, lz) => { const [x, z] = P(lx, lz); return [x, y, z]; };
  const box = (b, lx, y, lz, w, h, d, hex, bayW = 0, floorH = 0, capBottom = false) => {
    const [x, z] = P(lx, lz);
    A.box(b, x, y, z, w, h, d, ry, hex, bayW, floorH, capBottom);
  };
  const boxes = list => { for (const a of list) box(...a); };
  const col = (lx, y0, lz, r, h, hex = 0xa22d20) => { const [x, , z] = V(lx, 0, lz); A.frustum('heritage', x, y0, z, r, r, r * 0.9, r * 0.9, h, 10, 0, hex, 0, 0, false, false); };
  const stairs = (lx0, lx1, z0, dir, yTop, yBot, run, hex) => {
    const n = Math.max(1, Math.ceil((yTop - yBot) / 0.24)), h = (yTop - yBot) / n;
    for (let i = 0; i < n; i++) box('stone', (lx0 + lx1) / 2, yBot - 0.8, z0 + dir * (i + 0.5) * run, lx1 - lx0, yTop - (i + 1) * h - yBot + 0.8, run + 0.02, i % 2 ? hex : 0xd2ccc0);
    return n * run;
  };
  const R = pts => pts.map(([lx, lz]) => P(lx, lz)); // 로컬 다각형 → 그룹 좌표(ry 회전)
  return { P, V, box, boxes, col, stairs, R };
}

// The builders of these models live outside the bundle, public/landmarks/<id>.js, and each is fetched when the player comes near it.
// They get their measures and helpers from here. Node reads the same files from the folder.
const heroLib = () => ({
  ...LM.specs, LandmarkAssembler, UV_METRIC, WATER_UV,
  localFrame, museumPlatforms, nodeulSteps, peaceGateBlockPts, pointInLocalPoly,
});
const builder = id => {
  const file = `landmarks/${id}.js`;
  const load = globalThis.process?.versions?.node ? () => import(/* @vite-ignore */ import.meta.url.replace(/\/src\/.*$/, '/public/' + file)) : modelModule(file);
  return modelTask(() => load().then(m => ({ [id]: m.make(heroLib()) })));
};
const BUILDERS = Object.fromEntries('bosingak botanic-greenhouse cgp-gate cheongwadae dmc-mbc dokripmun eunpyeong-hanok national-museum nodeul-island peace-gate seokjojeon seoul-forest war-memorial'
  .split(' ').map(id => [id, builder(id)]));

// The atlas and the game must use the same set of procedural models.
export function heroRegionFor(id) { return BUILDERS[id]; }

// 원거리(2.4km~24km) 서울 스카이라인 전용 1-Draw-Call 경량 실루엣 빌더
const FAR_OP = { f: 'frustum', b: 'box', r: 'ringShell' };

function yongsanSupports(A, ry) {
  const V = localPoint(0, 0, ry);
  // build_complex의 각 기둥 열에서 상판 양 끝만 남긴다. 북동쪽 도로와
  // 맞닿는 마지막 세 열은 안쪽 승강장에 서 있다. 상판과 지면에 묻힌 면은 뺀다.
  for (let x = -195; x <= 125; x += 32) {
    // 승강장 중심선의 기울기와 상판 끝에서 띄운 1.2 m는 근경 생성기와 같다.
    const rear = x < -140 || x > 60 ? -38 - .011 * x : x < -70 ? -59.2 - .014 * x : -57.3;
    const front = x < -140 ? 34.1 - .005 * x : x > 81 ? Math.min(50.3, 51.9 - .014 * x) : 51.9 - .014 * x;
    for (const z of [rear, front]) {
      A.box('glass', ...V(x, -6, z), 1.15, 14.2, .92, ry, 0x9c9a94, 0, 0, false, false);
    }
  }
  // 광장 계단의 54개 단을 원경에서 한 경사면으로 잇는다.
  const height = (_, v) => .792 + (9.25 - .792) * (.5 - v);
  A.curvedShell('glass', ...V(-55.15, 0, 80.5), 19.9, 30, 1, 1, 1, ry, height, 0xcbc7be,
    (u, v) => height(u, v) + 2);
}

function buildFarSilhouette(id, mat) {
  const A = new LandmarkAssembler();
  const shapes = LM.farShapes[id];
  // gen_a62_jongno_tower.py uses three cores and a hollow upper floor.
  // Work in the same local axes as the near mesh, with the catalog palette.
  if (id === 'jongno-tower' && shapes?.length === 4) {
    const ry = shapes[0][7], { box, V } = localFrame(A, ry);
    A.frustum('glass', ...V(0, -4, .45), 28.8, 18.5, 28.8, 15.3, 91.5, 12, ry, shapes[0][8]);
    for (const [x, z] of [[-29.3, 2.54], [29.54, 4.42], [.64, -15.22]])
      box('glass', x, -4, z, 8.5, 137, 7.6, shapes[1][8]);
    A.ringShell('glass', 0, 122, 0, 13.4, 32.4, 13.4, 32.4, 11.5, 12, .635, ry, shapes[3][8]);
  } else if (id === 'kyobo-tower' && shapes?.length === 3) {
    const ry = shapes[0][7], brick = shapes[0][8], glass = shapes[2][8];
    const { box, V } = localFrame(A, ry);
    for (const s of [-1, 1]) {
      const z = s * 19.95;
      box('glass', 0, -4, z, 48.4, 112, 22, brick);
      // The two crowns have an opening above the recessed glazing.
      for (const x of [-15.7, 15.7]) box('glass', x, 108, z, 17, 9.9, 22, brick);
      A.box('glass', ...V(0, 115.1, s * 29.53), 14.4, 2.8, 2.76, ry, brick, 0, 0, true);
      A.box('glass', ...V(s * 22.15, 10.96, 0), 4.01, 6.92, 17.9, ry, brick, 0, 0, true);
    }
    box('glass', 0, -4, 0, 35.4, 17, 17.9, glass);
    box('glass', 0, .45, 0, 14.66, 91.64, 18.66, glass);
    A.box('glass', 0, 91.96, 0, 20.59, 14.72, 18.9, ry, glass, 0, 0, true);
  } else if (shapes) {
    // A positive wall tag measures V down from the eaves, a negative tag up from
    // the foot of a multi-part building so the courses meet at the seams.
    // Reserve negative U bands 64 units apart in the existing UV buffer.
    const walls = LM.skyline?.walls[id], { uv, nor } = A.b.glass;
    const wang = id === 'wangsimni-station';
    // One continuous deck in sky_wangsimni.py, slightly narrower than
    // the annex above it. Keep the slots at the west facade open.
    if (wang) {
      const ry = shapes[0][7];
      A.box('glass', ...localFrame(A, ry).V(-5, 9, -14), 65, 1.2, 221, ry, shapes[0][8], 0, 0, true);
    }
    let i = 0;
    for (const [op, ...args] of shapes) {
      const start = uv.length, finish = walls?.[i++];
      // Only the slabs above the tracks need a downward face.
      if (op === 'b' && (wang && args[1] === 8.6 ||
          id === 'seoul-station' && (args[1] === 9 || args[1] === 9.1))) args[10] = true;
      A[FAR_OP[op]]('glass', ...args);
      if (!finish) continue;
      for (let j = start; j < uv.length; j += 6) {
        if (Math.abs(nor[j * 1.5 + 1]) > .5) continue; // no caps
        // A box can have a different finish on each two-triangle face.
        const tag = Array.isArray(finish) ? finish[Math.floor((j - start) / 12)] : finish;
        if (!tag) continue;
        const offset = Math.abs(tag) * 64 + 32 + (tag === 7 ? 0 : uv[j + 2] * .5);
        for (let k = j; k < j + 6; k += 2) {
          uv[k] -= offset;
          uv[k + 1] = tag < 0 ? uv[k + 1] + args[1] / UV_METRIC
            : args[op === 'b' ? 4 : 7] / UV_METRIC - uv[k + 1];
        }
      }
    }
    if (id === 'yongsan-station' && shapes.length === 25) yongsanSupports(A, shapes[0][7]);
  } else if (id === 'hyperion') {
    for (const [cx, cz, w, d, h, dy, ry] of HYPERION_TOWERS) A.box('glass', cx, dy - 5, cz, w, h + 5, d, ry, 0x9db2c6);
  } else if (id === 'gocheok-dome') {
    const o = GOCHEOK_SPEC;
    const R = LandmarkAssembler.orientPoly(GOCHEOK_DOME_OUTLINE, o.wallK);
    A.polyPrism('glass', R, o.skirt, o.eaveY - o.skirt, 0xc6ccd3, false);
    A.polyDome('glass', R, o.eaveY, o.top - o.eaveY, o.apex[0], o.apex[1], 5, 0xc3cbd4, 0xeef2f6, o.expo);
  } else if (id === 'national-museum') {
    const o = NMK_SPEC, { box } = localFrame(A, o.ry);
    for (const w of [o.east, o.west]) box('glass', (w.x0 + w.x1) * 0.5, o.skirt, (w.z0 + w.z1) * 0.5, w.x1 - w.x0, w.h - o.skirt, w.z1 - w.z0, 0xd4cec2);
    box('glass', o.court.x, 30, 6, o.court.w + 8, 10, 62, 0xb4bab0);
    A.dome('glass', ...localFrame(A, o.ry).V(o.dome.x, 40, o.dome.z), o.dome.r, 6.5, o.dome.r, 16, 3, 0x6f8a7a);
  } else if (id === 'kspo-dome') {
    const o = KSPO_DOME_SPEC;
    A.frustum('glass', 0, o.skirt, 0, o.drumR, o.drumR, o.eaveR, o.eaveR, o.eaveY - o.skirt, 16, 0, 0xd4d0c8, 0, 0, false);
    A.dome('glass', 0, o.eaveY, 0, o.eaveR, o.topY - o.eaveY, o.eaveR, 16, 4, 0xf2f6fa);
  } else {
    return null;
  }
  const geo = A.b.glass.toGeometry();
  return geo && new THREE.Mesh(geo, mat);
}

// ── 동적 충돌 폴리곤 생성 (광화문 3홍예문 보행 통과 포함) ────────────────
function makeRectFootprint(cx, cz, hw, hd, top) {
  return rotPolyFootprint(cx, cz, -hw, hw, -hd, hd, 0, top);
}

function wingFootprints(x, z, gy, o) {
  return [o.east, o.west].map(({ x0, x1, z0, z1, h }) => rotPolyFootprint(x, z, x0, x1, z0, z1, o.ry, gy + h));
}

function roundFootprint(x, z, r, segs, top) {
  const pts = new Float32Array(segs * 2);
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts[i * 2] = x + Math.cos(a) * r;
    pts[i * 2 + 1] = z + Math.sin(a) * r;
  }
  return { pts, x0: x - r, x1: x + r, z0: z - r, z1: z + r, top, _landmark: true };
}

// 임의 ry 회전 사각형 → 정확한 폴리곤 pts + 세계 AABB (A02 독립문 39.6° 사선 배치용)
function rotPolyFootprint(x, z, lx0, lx1, lz0, lz1, ry, top) {
  return localPolyFootprint(x, z, [lx0, lx1, lz0, lz1], ry, top, true);
}

// 임의 ry 회전 로컬 다각형 [[lx,lz],...] → 세계 폴리곤 pts + AABB (A04 세계평화의문 오목 날개 끝 본체)
// Rectangles use their four bounds directly. Avoid a separate list and
// four temporary points per wall when an entire block loads at once.
function localPolyFootprint(x, z, local, ry, top, rect = false) {
  const cs = Math.cos(ry), sn = Math.sin(ry), count = rect ? 4 : local.length;
  const pts = new Float32Array(count * 2);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let j = 0; j < count; j++) {
    const lx = rect ? local[j === 1 || j === 2 ? 1 : 0] : local[j][0];
    const lz = rect ? local[j < 2 ? 2 : 3] : local[j][1];
    const wx = pts[j * 2] = x + lx * cs + lz * sn;
    const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  }
  return { pts, x0, x1, z0, z1, top, _landmark: true };
}

// 숭례문,흥인지문: 홍예문 통로(-passW/2..+passW/2)를 비우고 좌우 육축,성곽 날개,옹성 호만 충돌 처리
function buildHanyangGateFootprints(x, z, gy, o) {
  const ry = o.ry, hw = o.baseW * 0.5, hd = o.baseD * 0.5, hp = o.passW * 0.5;
  const top = gy + o.baseTop;
  const out = [
    rotPolyFootprint(x, z, -hw, -hp, -hd, hd, ry, gy + o.roof2.y + o.roof2.h),
    rotPolyFootprint(x, z, hp, hw, -hd, hd, ry, gy + o.roof2.y + o.roof2.h),
  ];
  for (const wg of o.wings) {
    const a = wg.dir * (hw - 0.2), b = wg.dir * (hw + wg.len - 0.2);
    out.push(rotPolyFootprint(x, z, Math.min(a, b), Math.max(a, b), -3.8, 2.2, ry, top - 0.4));
  }
  if (o.ongseong) {
    const { r, thick, a0, a1, segs, h } = o.ongseong;
    const inner = r - 0.25 - thick;
    const point = (i, radius) => {
      const angle = a0 + (a1 - a0) * (i / segs);
      return [Math.cos(angle) * radius, hd + Math.sin(angle) * radius];
    };
    for (let i = 0; i < segs; i++) {
      out.push(localPolyFootprint(x, z, [
        point(i, r), point(i + 1, r), point(i + 1, inner), point(i, inner),
      ], ry, gy + h + 0.75));
    }
  }
  return out;
}

// 공유 텍스처(scripts/palaces/share-textures.mjs, 이미지 uri tex/*): 첫 GLB에서 한 번 읽고 모든 GLB가 같은 Source(GPU 텍스처 1장)를 쓴다
const shareTex = {};
// meshopt 압축 GLB(EXT_meshopt_compression, scripts/compress-heroes.mjs): 해독기(public/lib, meshoptimizer MIT, 번들 밖)는 WASM이라 빠르고 Pages gzip 위에서 전송량이 35~70% 준다
// 한옥 마을 GLB 집마다 런타임 지형에 앉힘(public/props/landmark-ground.js, 번들 밖, gpu-a shots-1213-i 1 하회 뜬 집)
const FIT_ID = /^palace-kr-hanok-/;
// 기울기 맞춤 궁궐 히어로(수원 화성행궁, gpu-a shots-1214-h 수원 1): 코드에 둠(meta fitTilt 재생성 없이도 됨, apply_palace_meta.py FIT_TILT와 같은 목록)
const FIT_TILT = new Set(['palace-kr-hwaseong-haenggung']);
let groundFitP = null, groundFitErr = '';
// 받기 실패는 기억하지 않음(다음 시도 때 다시 받음), 까닭은 groundFitErr(항목 e.fitErr로 보임)
const groundFit = () => (groundFitP ||= Promise.resolve().then(() => import(/* @vite-ignore */ new URL('props/landmark-ground.js', document.baseURI).href)).then(m => m.make(THREE)).catch(err => { groundFitErr = String(err?.message || err); return (groundFitP = null); }));
const pictures = modelModule('lib/picture-release.js'), fountains = modelModule('app-ext/fountains.js'), turf = modelModule('palaces/turf.js');
export const getGltfLoader = modelTask(() => Promise.all([import('../gltf-lazy.js'), meshoptModule()]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(p => ({
  name: 'shareTex',
  beforeRoot() { schedulePalaceTextures(p); },
  // 그래픽 카드에 올린 그림은 메모리에서 비운다. WebGPU 판은 올리는 방식이 달라 그대로 둔다.
  afterRoot(r) { return pictures().then(m => m.finishModel(THREE, p, r)).catch(() => {}); },
  loadTexture(i) {
    const t = p.json.textures[i], u = p.json.images[t.source]?.uri;
    if (!/^tex\//.test(u || '')) return null;
    return (shareTex[u] ||= p.loadTextureImage(i, t.source, p.textureLoader).then(x => x || Promise.reject(delete shareTex[u])));
  },
}))));
function disposeGlb(obj) {
  const res = new Set(), all = [];
  // Letting go of a shape can take others out of the model (their owners listen), which would break a walk through its children.
  obj.traverse(o => { all.push(o); });
  for (const o of all) {
    o.geometry?.dispose?.();
    for (const m of o.material ? [].concat(o.material) : []) {
      if (!m || res.has(m)) continue;
      res.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) res.add(v);
    }
  }
  for (const r of res) r.dispose();
}

function buildLandmarkFootprints(lm, gy) {
  const { id, x, z, h } = lm;
  if (lm.coll) {
    const ry = lm.ry || 0, lifts = lm.roofLift;
    return lm.coll.map(c => {
      const rect = Array.isArray(c), low = rect ? c[6] : c.low;
      const angle = (rect ? c[5] : c.ry) ?? ry, top = gy + ((rect ? c[4] : c.h) ?? h);
      const fp = localPolyFootprint(x, z, rect ? c : c.pts, angle, top, rect);
      // The optional lower edge, like the top, is relative to the landmark.
      if (low != null) fp.low = gy + low;
      // Straight blocks that fill their outline up to the roof hide what stands behind them (src/horizon.js).
      else if (/^gangnam-(?!.*street)/.test(id)) fp.solid = true;
      else if (c.solid) fp.solid = gy + c.solid; // closed only up to here
      // Wings of one complex can have separate entrances and roofs.
      // An overpass or its canopy must not call a lift from the street.
      if (lm.walkableRoof) fp.walkableRoof = true;
      if (lifts) {
        const lift = c.lift !== false && (Array.isArray(lifts) ? lifts[c.lift ?? 0] : lifts);
        fp.roofLift = lift;
        // Measure from this surface. The ground can stream in later
        // and move both this roof and the covered floor together.
        if (lift?.level != null) fp.liftRise = gy + lift.level - fp.top;
      }
      // A mono-pitch roof falls away from the first edge of the rotated
      // polygon. Share the worker roof profile used by push and roofAt.
      if (c.fall) fp.ridge = [...fp.pts.subarray(0, 4), ...c.fall, 0];
      return fp;
    });
  }
  if (HANYANG_GATE_SPECS[id]) return buildHanyangGateFootprints(x, z, gy, HANYANG_GATE_SPECS[id]);
  if (id === 'dokripmun') {
    // 홍예문 통로(-passW/2..+passW/2)를 비우고 좌우 육축 + 영은문 주초만 충돌 처리
    // ry=0.691(비직교)이므로 AABB가 아닌 회전 사각 폴리곤(pts)으로 통로를 정확히 개방
    const o = DOKRIPMUN_SPEC, hw = o.W * 0.5 + 0.2, hd = o.D * 0.5 + 0.2, hp = o.passW * 0.5;
    const out = [
      rotPolyFootprint(x, z, -hw, -hp, -hd, hd, o.ry, gy + h),
      rotPolyFootprint(x, z, hp, hw, -hd, hd, o.ry, gy + h),
    ];
    const pr = o.pillarR + 0.25;
    for (const p of o.pillars) out.push(rotPolyFootprint(x, z, p.lx - pr, p.lx + pr, p.lz - pr, p.lz + pr, o.ry, gy + o.pillarH + 0.15));
    return out;
  }
  if (id === 'peace-gate') {
    // 올림픽공원 9경 사진 1~3. 두 주탑, 성화대 외의 광장은 보행 개방.
    const o = PEACE_GATE_SPEC, f = o.flame;
    // Meet the two stone surfaces, leaving the air over the flame clear.
    const a = f.lz - 3.1, b = f.lz + 3.1, h = f.y0 + .35;
    const deck = [[-3.1, a], [3.1, a], [3.1, b], [-3.1, b]];
    const curb = Array.from({ length: 24 }, (_, i) => {
      const t = (i + .5) * Math.PI / 12;
      return [2.05 * Math.cos(t), f.lz + 2.05 * Math.sin(t)];
    });
    const q = o.basin, pan = s => [[s * q.x0, q.z0], [s * q.x1, q.z0], [s * q.x1, q.z1], [s * q.x0, q.z1]];
    lm.plat = [{ pts: localFrame(null, o.ry).R(deck), h }, ...[-1, 1].map(s => ({ pts: localFrame(null, o.ry).R(pan(s)), h: q.y }))];
    // 포물선 지붕을 따라 주탑의 높이 판정을 나눈다.
    const piers = [], dz = o.halfD / 4, w = o.wing;
    const rise = (24 - w.yIn) * (dz / w.hd) ** 2;
    for (const s of [-1, 1]) {
      const [[l], [r]] = peaceGateBlockPts(s);
      for (const f of [-1, 1]) for (let i = 1; i <= 4; i++) {
        const wall = rotPolyFootprint(x, z, l, r, f * i * dz, f * (i - 1) * dz, o.ry, gy + w.yIn + rise * i * i);
        wall.ridge = [...wall.pts.subarray(0, 4), rise * (2 * i - 1), dz, 0];
        piers.push(wall);
      }
    }
    return [
      ...piers,
      localPolyFootprint(x, z, deck, o.ry, gy + h),
      localPolyFootprint(x, z, curb, o.ry, gy + h + .75),
    ];
  }
  if (id === 'national-museum') {
    // 중앙 열린마당(lx=-64..+4) 통경축을 완전 개방해 보행 통과 허용, 동관/서관 본체 및 청자정 기단만 충돌 처리
    const o = NMK_SPEC, p = o.pav;
    return [...wingFootprints(x, z, gy, o), makeRectFootprint(x + p.wx, z + p.wz, p.r, p.r, gy + 9.8)];
  }
  if (id === 'bosingak') {
    // 화강석 기단 회전 폴리곤 충돌 (전면 계단 앞 광장은 보행 개방)
    const o = BOSINGAK_SPEC, hw = o.baseW * 0.5 + 0.25, hd = o.baseD * 0.5 + 0.25;
    return [rotPolyFootprint(x, z, -hw, hw, -hd, hd, o.ry, gy + h)];
  }
  if (id === 'changdeokgung-donhwamun') {
    // 실측 모델처럼 가운데 칸만 열려 있다. 닫힌 판문 두 칸(가운데 기둥 줄), 막힌 양 끝 칸, 원기둥이 막는다
    const o = DONHWAMUN_SPEC;
    const out = [
      rotPolyFootprint(x, z, o.c1x[0] - .3, o.c1x[1], o.c1z[0] - .3, o.c1z[2] + .3, o.ry, gy + h),
      rotPolyFootprint(x, z, o.c1x[4], o.c1x[5] + .3, o.c1z[0] - .3, o.c1z[2] + .3, o.ry, gy + h),
    ];
    for (const k of [1, 3]) out.push(rotPolyFootprint(x, z, o.c1x[k], o.c1x[k + 1], -.2, .2, o.ry, gy + 5.2));
    for (const lx of o.c1x.slice(1, 5)) for (const lz of o.c1z) out.push(rotPolyFootprint(x, z, lx - 0.36, lx + 0.36, lz - 0.36, lz + 0.36, o.ry, gy + 5.2));
    return out;
  }
  if (id === 'changdeokgung') {
    // -2: 인정전 2단 월대 회전 폴리곤 충돌 (남측 조정,품계석 어도는 보행 개방)
    const o = INJEONGJEON_SPEC;
    return [rotPolyFootprint(x, z, -17.0, 17.0, -14.0, 14.0, o.ry, gy + h)];
  }
  if (id === 'kspo-dome') {
    // 원형 아레나 본체(r = 63.5m) 32각 폴리곤 충돌, 외곽 진입 계단,올림픽공원 광장은 보행 개방
    const o = KSPO_DOME_SPEC;
    return [roundFootprint(x, z, o.drumR + 0.5, o.segs, gy + o.topY)];
  }
  if (id === 'nodeul-island') {
    // 동서 건물 사이 통로와 계단 입구는 비우고 계단 옆면과 상부 난간을 막는다.
    const o = NODEUL_SPEC;
    const wall = (l, r, a, b, h) => rotPolyFootprint(x, z, l, r, a, b, o.ry, gy + h);
    const guard = (l, z) => Object.assign(wall(l, 3.5, z - .05, z + .05, 7.2), { low: gy + 6 });
    // Close the solid north end below the top step. The passage under the deck stays open.
    return [
      ...wingFootprints(x, z, gy, o), wall(-7.5, -5, 3.2, 3.32, 5.4),
      guard(-7.5, -3.05), guard(-5.08, 3.05),
      ...[[3.05,7.475,7.14], [7.475,8.725,4.29], [8.725,13,4.29]].map(([a,b,h], i) => {
        const fp = wall(-5.13, -5.03, a, b, h);
        if (i !== 1) fp.ridge = [...fp.pts.subarray(0, 4), 2.85, b - a, 0];
        return fp;
      }),
    ];
  }
  if (id === 'dmc-mbc') {
    const o = DMC_MBC_SPEC;
    return [
      ...o.towers.map(([cx, cz, w, d, , h2]) => rotPolyFootprint(x, z, cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, o.ry, gy + h2)),
      rotPolyFootprint(x, z, -18.5, 16.5, -10, 14, o.ry, gy + 25),
    ];
  }
  if (id === 'tower-palace') {
    const o = TOWER_PALACE_SPEC;
    return [0, 1, 2].map(k => rotPolyFootprint(x, z, 0, 38, -8.8, 8.8, -(o.a0 + (k * Math.PI * 2) / 3), gy + h));
  }
  if (id === 'seongsu-towers') {
    // 갤러리아포레,아크로 주거,디타워,아트센터 본체만 충돌 처리 (서울숲2길 차도 및 중앙 아크로 광장은 보행 개방)
    const o = SEONGSU_TOWERS_SPEC, a = o.art, cs = Math.cos(o.ry), sn = Math.sin(o.ry);
    const ax = x + a.lx * cs + a.lz * sn, az = z - a.lx * sn + a.lz * cs;
    return [
      rotPolyFootprint(x, z, -225.5, -81.5, -105.1, -47.1, o.ry, gy + 170),
      rotPolyFootprint(x, z, -32, 26, 10, 86, o.ry, gy + 199),
      rotPolyFootprint(x, z, -35, 15, -65, -17, o.ry, gy + 152),
      rotPolyFootprint(ax, az, -18, 18, -10, 10, a.ry, gy + 18),
    ];
  }
  if (id === 'eunpyeong-hanok') {
    // 진관사 일주문 중앙 통로(lx = cx-2.0..cx+2.0) 보행 통과 개방, 좌우 기둥/담장 + 한옥 미술관 본관 + 동측 별채만 분할 충돌
    const o = EUNPYEONG_HANOK_SPEC, cx = o.cx;
    return [
      rotPolyFootprint(x, z, cx - 8.0, cx + 8.0, o.mz - 5.5, o.mz + 5.5, o.ry, gy + h),
      rotPolyFootprint(x, z, cx + 4.0, cx + 9.4, 2.4, 8.6, o.ry, gy + 7.2),
      rotPolyFootprint(x, z, cx - 9.8, cx - 2.0, o.gz - 0.9, o.gz + 0.9, o.ry, gy + 7.0),
      rotPolyFootprint(x, z, cx + 2.0, cx + 9.8, o.gz - 0.9, o.gz + 0.9, o.ry, gy + 7.0),
    ];
  }
  if (id === 'daehanmun') {
    // 실측 모델처럼 가운데 칸만 열려 있다. 원기둥 12본, 닫힌 양옆 판문, 양옆 벽이 막는다 (기단,계단은 보행)
    const o = DAEHANMUN_SPEC, out = [], { R } = localFrame(null, o.ry);
    lm.plat = [[6.9, -3.75, 3.75, .1], [6, 3.74, 5.76, .08]].map(([w, a, b, h]) =>
      ({ pts: R([[-w, a], [w, a], [w, b], [-w, b]]), h }));
    for (const lx of o.colX) for (const lz of o.colZ) out.push(rotPolyFootprint(x, z, lx - 0.38, lx + 0.38, lz - 0.38, lz + 0.38, o.ry, gy + o.D + o.colH));
    for (const s of [-1, 1]) {
      out.push(rotPolyFootprint(x, z, Math.min(s * 1.7, s * 6.6), Math.max(s * 1.7, s * 6.6), -.15, .15, o.ry, gy + o.D + o.colH));
      out.push(rotPolyFootprint(x, z, s * 6.65 - .15, s * 6.65 + .15, -3.3, 3.3, o.ry, gy + o.D + o.colH));
    }
    return out;
  }
  if (id === 'seokjojeon') {
    // 석조전 본체(베란다 열주선 포함),측면/정면 포티코,서관(OSM 기반 41점 다각형),서단 통로 (정면 계단,분수 정원은 보행)
    const o = SEOKJOJEON_SPEC, t = gy + 17.5, r = ([x0, x1, z0, z1], top) => rotPolyFootprint(x, z, x0, x1, z0, z1, o.ry, top);
    return [r(o.ver, t), r(o.porS, t), r(o.porW, t), r(o.porE, t), r(o.corr, gy + 4.5), localPolyFootprint(x, z, o.mus, o.ry, gy + o.musTop)];
  }
  if (id === 'cgp-gate') {
    // 누각 아래 중앙 통로는 비우고 기둥과 관리실, 양쪽 높이가 다른 화단만 막는다.
    const o = CGP_GATE_SPEC, pd = o.pedestal, kk = o.kiosk, pl = o.planter, out = [];
    for (const s of [-1, 1]) {
      const fx = s * o.footX, kx = s * kk.x;
      out.push(rotPolyFootprint(x, z, fx - pd.w / 2, fx + pd.w / 2, -pd.d / 2, pd.d / 2, o.ry, gy + 4.96));
      out.push(rotPolyFootprint(x, z, kx - kk.w / 2 - 0.1, kx + kk.w / 2 + 0.1, kk.z - kk.d / 2 - 0.1, kk.z + kk.d / 2 + 0.1, o.ry, gy + kk.h + 0.6));
      out.push(rotPolyFootprint(x, z, Math.min(s * pl.x0, s * pl.x1), Math.max(s * pl.x0, s * pl.x1), -pl.d / 2, pl.d / 2, o.ry, gy + (s < 0 ? .34 : 3.17)));
    }
    return out;
  }
  // 서울숲 보행교,호안은 보행 데크/지형 추종이라 충돌 없음 (기본 28m 박스 차단 방지)
  if (id === 'seoul-forest') return [];
  if (id === 'botanic-greenhouse') {
    // 원형 기단(R0 + 1.4m) 48각 폴리곤 충돌, 외곽 광장,호수원 보행로는 그대로 개방
    const o = BOTANIC_SPEC;
    return [roundFootprint(x, z, o.R0 + 1.4, o.segs, gy + o.rimY)];
  }
  if (id === 'gocheok-dome') {
    // OSM 외곽 34점 폴리곤(기단 k=1.03) 그대로 충돌 처리 (타원 AABB 대비 외곽 광장 보행 공간 보존)
    const R = LandmarkAssembler.orientPoly(GOCHEOK_DOME_OUTLINE, GOCHEOK_DOME_PLINTH_SCALE);
    return [localPolyFootprint(x, z, R, 0, gy + h)];
  }
  if (id === 'hyperion') return HYPERION_TOWERS.map(([cx, cz, w, d, h, dy, ry]) => rotPolyFootprint(x + cx, z + cz, -w / 2 - 2.5, w / 2 + 2.5, -d / 2 - 2.5, d / 2 + 2.5, ry, gy + dy + h));
  const rects = LM.fpRects[id];
  if (rects) return rects.map(([dx, dz, hw, hd, dh]) => makeRectFootprint(x + dx, z + dz, hw, hd, gy + (dh ?? h)));
  const [hw, hd] = LM.radMap[id] || [28, 28];
  return [makeRectFootprint(x, z, hw, hd, gy + h)];
}

export const createLandmarkManager = opt => runAll(landmarkSteps(opt));
// The same manager a piece at a time (src/frame-work.js).
export function* landmarkSteps({
  scene, renderer,
  origin = SEOUL_ORIGIN,
  heightAt,
  hasTerrainAt = null,
  coll = null,
  // 저사양(모바일)에서는 상세 메시 반경을 줄여 draw call과 메모리를 아낀다. 밖은 원거리 실루엣(배치 1개)
  nearScale = null,
  // 같은 셰이더 부품을 한 메시로 합칠지 (merge-glb.js). 게임은 모든 기기에서 켬(Mac 강남: draw 204 -> 183, render 6.3 -> 5.6 ms), 테스트는 부품별 이름을 보므로 끔
  mergeParts = null,
  shadowMap = null,
  zeroHitch = null,
  pbrSource = null,
  onToast = null,
} = {}) {
  const curOrigin = origin || SEOUL_ORIGIN;
  const toX = lon => (lon - curOrigin.lon) * curOrigin.kx;
  const toZ = lat => -(lat - curOrigin.lat) * curOrigin.kz;

  // One shared, lazy elevation atlas for the station blocks only.
  let frontage, probes;
  function streetTexture(path, uniform, linear = false) {
    const texture = new THREE.Texture();
    texture.flipY = false;
    if (linear) {
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
    }
    const use = image => {
      if (disposed) return;
      texture.image = image;
      texture.needsUpdate = true;
      uniform.value = texture;
    };
    // Decoded off the main thread. Sent as an image, the picture was decoded in the frame that first drew it. The same pixels.
    fetch(path).then(r => r.ok ? r.blob() : Promise.reject()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(use, () => {
      const image = new Image();
      image.onload = () => use(image);
      image.src = path;
    });
    return texture;
  }
  function gangnamFrontage() {
    if (!frontage && typeof Image !== 'undefined') {
      frontage = streetTexture('textures/gangnam_frontage.webp', wetFrontage);
      probes = streetTexture('textures/gangnam_irradiance.webp', streetIrradiance, true);
    }
    return frontage;
  }
  const glassTex = createGlassFacadeTextures();
  const mats = createSharedMaterials(glassTex);
  // Restore the authored LED and floodlight colors in the existing shared glow pass.
  const nightGlowTint = { value: 0 }, screenTime = { value: 0 };
  mats.glow.onBeforeCompile = shader => {
    shader.uniforms.uNightGlowTint = nightGlowTint;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNightGlowTint;')
      .replace('#include <emissivemap_fragment>', LM.ashlar.glowFrag);
  };
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  prepareLandmarkMaterial(farMat);
  if (LM.skyline) {
    const shade = farMat.onBeforeCompile;
    farMat.defines.USE_UV = '';
    farMat.onBeforeCompile = shader => {
      shade(shader);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', LM.skyline.lights);
      if (LM.skyline.haze) shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', LM.skyline.haze);
    };
  }
  const allMats = [...Object.values(mats), farMat];

  // Poly Haven CC0 PBR 노멀/거칠기 아틀라스 공유 바인딩 (추가 VRAM 0, 추가 Draw Call 0, 무누수 분리)
  const borrowedBindings = new Set();
  const bindSharedPbr = (mat, slot, tex) => {
    if (!tex) return;
    mat[slot] = tex;
    mat.needsUpdate = true;
    const detach = () => {
      tex.removeEventListener('dispose', detach);
      borrowedBindings.delete(detach);
      if (mat[slot] === tex) {
        mat[slot] = null;
        mat.needsUpdate = true;
      }
    };
    borrowedBindings.add(detach);
    tex.addEventListener('dispose', detach);
  };
  const pbrSlots = ['normalMap', 'roughnessMap'];
  function heritageMaterial() {
    const mat = mats.heritage.clone();
    for (const slot of pbrSlots) bindSharedPbr(mat, slot, mat[slot]);
    allMats.push(mat);
    return mat;
  }
  const srcMats = pbrSource?.mats;
  if (srcMats) {
    for (const [k, sk] of [['stone', 'wall'], ['heritage', 'shop'], ['accent', 'wall'], ['glass', 'glass'], ['metal', 'glass']]) {
      for (const slot of pbrSlots) bindSharedPbr(mats[k], slot, srcMats[sk]?.[slot]);
    }
  }

  const root = new THREE.Group();
  root.name = 'seoul-hero-landmarks'; root.userData.farShadow = 1;
  scene.add(root);

  // The painted timber and tiles of Bosingak and Daehanmun share one draw. Keep their own
  // colours in the night wash instead of adding flat amber to every surface.
  const bellPaint = heritageMaterial();
  bellPaint.onBeforeCompile = shader => {
    const tag = '#include <emissivemap_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(tag, tag + '\ntotalEmissiveRadiance *= vColor.rgb;');
  };

  const blueRoofMaterial = heritageMaterial();
  blueRoofMaterial.emissive.setHex(0x193d78);

  registerCutaway(allMats);

  // Zero-GC 프러스텀 컬링 스크래치
  const _projMat = new THREE.Matrix4();
  const _frustum = new THREE.Frustum();
  const _sphere = new THREE.Sphere();

  const entries = [];
  let khs, pendingPalace, parkRide;
  function loadPalace(){
    pendingPalace ??= import('./palace-detail.js').then(({heritageStream})=>{
      // A pending module import may finish after its scene was removed.
      if (disposed) return;
      khs=heritageStream(THREE,getGltfLoader,disposeGlb,heightAt,pbrSource,(x,z)=>{
        const base=heightAt(x,z);
        const h=Math.max(base,platformAt(x,z,base,1.3),coll?.surfaceAt?.(x,z,base,1.3)??base);
        return Math.min(h,base+1.3);
      },SEOKJOJEON_SPEC,root,renderer);
    }).catch(error=>{
      if (disposed) return;
      pendingPalace=null;
      console.warn("Palace details",error);
    });
  }
  const stepRadius = 512, sleepers = [];
  const area = { r: 0 };
  let active, scale;
  function asleep(sleep, x, z, margin = 0) {
    const r = sleep.r - margin;
    return r > 0 && (x - sleep.x) ** 2 + (z - sleep.z) ** 2 < r * r;
  }
  const footprints = [];
  let viewWalls = [];
  // A curved facade and the open space below a canopy already have exact
  // footprints. Reuse their world coordinates, yaw and streamed elevations.
  const sightFaces = e => e.viewColl.map(i => e.footprints[i]).filter(Boolean);

  // 1,700 landmarks stand in the list and a few dozen are ever near: the group of one is made when something first asks for it.
  // It is added to the scene once loaded. Three updates even invisible object matrices.
  const withGroup = {
    get nearGroup() {
      if (this.nearObj) return this.nearObj;
      const g = this.nearObj = new THREE.Group();
      g.name = `lm-near-${this.id}`;
      g.position.set(this.x, this.y + (this.yOff || 0), this.z);
      g.visible = false;
      return g;
    },
  };
  let nMade = 0;
  for (const meta of SEOUL_TOP15_META) {
    if (!(++nMade & 7)) yield;
    const loadRegion = heroRegionFor(meta.id);
    if (!loadRegion && !meta.glb) continue;
    const x = toX(meta.lon);
    const z = toZ(meta.lat);
    const demY = LANDMARK_DEM_Y[meta.id] ?? 24;
    const yOff = meta.yOff || 0;

    // Near 메시는 근접 시 loadNear()가 채운다 (그룹,좌표,충돌 풋프린트는 즉시 확정)
    if (meta.far) yield;
    const farMesh = meta.far ? buildFarSilhouette(meta.id, farMat) : null;
    if (farMesh) {
      farMesh.name = `lm-far-${meta.id}`;
      farMesh.position.set(x, demY + yOff, z);
      farMesh.visible = false; // 장면 밖 상태 프록시(visible*position), 그리기는 아래 farBatch
    }

    const entry = {
      __proto__: withGroup,
      ...meta,
      x,
      z,
      demY,
      y: demY,
      // heights measured from the sea (a bridge over an island): never seated on the ground below
      seaLevel: !!meta.seaLevel,
      demSynced: !!meta.water || !!meta.seaLevel || hasFixedGround(meta.id),
      nearRadius: COVERS.test(meta.id) ? 0 : meta.near ?? 2300,
      pre: COVERS.test(meta.id) ? 0 : meta.pre ?? 700, ev: meta.ev ?? 1500, // 거리 소품 히어로는 짧게 미리 받고 빨리 비운다 (메모리, 로드 몰림 완화)
      farRadius: 24000,
      boundR: Math.max(meta.r, meta.h * 0.55) + 30,
      nearObj: null, // the group, see withGroup
      farMesh,
      heritageMaterial: meta.id === 'cheongwadae' ? blueRoofMaterial : /^(bosingak|daehanmun)$/.test(meta.id) ? bellPaint : mats.heritage,
      loadRegion,
      nearLoaded: false,
      nearFetched: false, // 한 번이라도 빌더를 받아 조립했는지 (LRU 해제 후에도 유지, 지연 로딩 검증용)
      nearPromise: null,
      nearGen: 0,         // 해제 세대: 해제 전 시작된 지연 조립 결과가 늦게 도착해도 다시 붙지 않게 한다
      evictions: 0,
    };
    if (meta.id === 'seoul-forest') {
      // Register the cell now. The near model supplies the sloped deck polygons.
      entry.plat = [];
      entry.walkSlope = true;
    } else if (meta.id === 'bosingak') {
      const { ry, baseD, D, steps: [half, run, count, rise] } = BOSINGAK_SPEC;
      const { R } = localFrame(null, ry);
      // Rotate each walkable tread with the plinth. The public approach
      // stops at the existing footprint, not inside the bell enclosure.
      entry.plat = Array.from({length:count}, (_, i) => {
        const z = baseD / 2 + .2 + i * run;
        return { pts: R([[-half,z],[half,z],[half,z+run],[-half,z+run]]), h: D - i * rise };
      });
    } else if (meta.id === 'national-museum' || meta.id === 'nodeul-island') {
      const island = meta.id === 'nodeul-island';
      const { east, west, ry } = island ? NODEUL_SPEC : NMK_SPEC, { R } = localFrame(null, ry);
      const floors = island ? nodeulSteps() : [east, west].flatMap(museumPlatforms);
      entry.plat = [...(entry.plat || []), ...floors.map(([, x, y, z, w, h, d]) => {
        const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
        // Match the Float32 edges of the drawn treads even on a rotated riser.
        return { pts: R([[l,a],[r,a],[r,b],[l,b]]).map(p => p.map(Math.fround)), h: y + h };
      })];
    }
    entry.sleep = { i: entries.length, r: 0, x: 0, z: 0, sphere: null };
    sleepers.push(entry.sleep);
    entries.push(entry);

    // 배포본은 큰 충돌 외곽(coll, JSON 1500자+)을 data/lm-coll/<id>.json으로 빼 두고 collF = 1을 단다(scripts/pack-chunks-v2.mjs): 가까워지면 loadColl이 받아 만든다
    // [BLDG-D 1213-m 1b] 7d8762e2d에서 이 받기가 빠져 배포본 하회 1,2,4,5 등은 coll 없이 기본 28 m 상자 충돌 + 지형 맞춤 안 됨이었음. 받기 전에는 충돌 없음(기본 상자 안 만듦)
    entry.footprints = meta.collF ? [] : buildLandmarkFootprints(entry, demY);
    footprints.push(...entry.footprints);
    // 실제로 가리는 면만. 높은 출입문이 지상 통로를 막지 않게 한다.
    if (meta.viewColl && !meta.collF) viewWalls.push(...sightFaces(entry));
    if (meta.viewWalls) {
      entry.viewWalls = meta.viewWalls.map(([left, right, front, back, low, high]) => ({
        ...rotPolyFootprint(x, z, left, right, front, back, entry.ry || 0, demY + high), low: demY + low,
      }));
      viewWalls.push(...entry.viewWalls);
    }
  }

  if (coll && viewWalls.length) coll.viewWalls = viewWalls;
  if (coll && footprints.length) {
    coll.addExtra(footprints);
  }

  // 원거리 실루엣(전부 farMat,비인덱스,같은 속성)을 멀티 드로우 메시 1개로: DC 17~21 → 1(보이는 실루엣 0이면 0).
  // 렌더러 isBatchedMesh 경로, 실루엣 i의 행렬 = 이동(farMesh.position), 그리기 목록 = update()가 정한 farMesh.visible(기존 거리,절두체 규칙 그대로).
  yield;
  const fars = entries.filter(e => e.farMesh);
  const sources=[];
  let farBatch = null, trimMesh;
  if (fars.length) {
    const n = fars.length, G = new THREE.BufferGeometry(), S = [], C = [];
    let nv = 0;
    for (const e of fars) { const c = e.farMesh.geometry.attributes.position.count; S.push(nv); C.push(c); nv += c; }
    for (const k of ['position', 'normal', 'uv', 'color']) {
      const sz = fars[0].farMesh.geometry.attributes[k].itemSize, A = new Float32Array(nv * sz);
      fars.forEach((e, i) => A.set(e.farMesh.geometry.attributes[k].array, S[i] * sz));
      G.setAttribute(k, new THREE.BufferAttribute(A, sz));
    }
    giveUp(G);
    // The batch holds these points now. In the page each silhouette gives its own copy back (`_a`: public/lib/geometry-rest.js empties
    // arrays there anyway). Plain three, which the checks use, keeps them.
    for (const { farMesh: { geometry: g } } of fars) {
      g.dispose();
      if ('_a' in g.attributes.position) for (const k in g.attributes) g.deleteAttribute(k);
    }
    const mT = tex(n, 4), idT = tex(n, 1, 1), MD = mT.image.data, ids = idT.image.data;
    // tex()는 모든 원소를 1로 채운다. 단위 행렬과 자리를 처음 한 번 쓰고, 뒤로는 높이만 바뀐다.
    const M = fars.map(e => e.farMesh);
    M.forEach((f, i) => { f.updateMatrix(); f.matrix.toArray(MD, i * 16); });
    const fb = farBatch = new THREE.Mesh(G, farMat);
    root.add(Object.assign(fb, {
      name: 'lm-far-batch', isBatchedMesh: true, frustumCulled: false, raycast() {},
      _matricesTexture: mT, _indirectTexture: idT, _colorsTexture: null, _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0,
      onBeforeRender() {
        let k = 0;
        // 높이나 보이는 목록이 바뀐 때만 표를 다시 올린다
        for (let i = 0; i < n; i++) {
          const f = M[i], y = Math.fround(f.position.y), o = i * 16 + 13;
          if (MD[o] !== y) { MD[o] = y; mT.needsUpdate = true; }
          if (f.visible) {
            if (ids[k] !== i) { ids[k] = i; idT.needsUpdate = true; }
            fb._multiDrawStarts[k] = S[i]; fb._multiDrawCounts[k++] = C[i];
          }
        }
        if (fb._multiDrawCount !== k) { fb._multiDrawCount = k; idT.needsUpdate = true; }
      },
    }));
    // Selected rooftop lamps and facade ribs share the far batch's live
    // translations, including DEM corrections, through both levels of detail.
    const trim = LM.skyline?.trim;
    if (trim) {
      const pos=[], axis=[], uv=[], rgb=[], ix=[];
      for (const [i,e] of fars.entries()) {
        const lines=trim.lines[e.id];
        if (!lines) continue;
        sources.push(e);
        for (const [x,y,z,X,Y,Z,c,r] of lines) {
          const k=pos.length/3;
          ix.push(k,k+1,k+2,k,k+2,k+3);
          for (let j=0;j<4;j++) {
            const end=j===1||j===2;
            pos.push(end?X:x,end?Y:y,end?Z:z);
            axis.push(X-x,Y-y,Z-z);
            uv.push(j<2?-r:r,i*2+Number(end));
            rgb.push(c>>16,c>>8&255,c&255);
          }
        }
      }
      const g=new THREE.BufferGeometry();
      for (const [key,a] of Object.entries({position:pos,normal:axis,uv,color:rgb}))
        g.setAttribute(key,new THREE.BufferAttribute(new Float32Array(a),key==='uv'?2:3));
      g.setIndex(ix);
      trimMesh=new THREE.Mesh(g,new THREE.ShaderMaterial({
        vertexShader:trim.v,fragmentShader:trim.f,vertexColors:true,
        uniforms:{anchors:{value:mT},gain:{value:farMat.emissive}},
        side:THREE.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
      }));
      root.add(Object.assign(trimMesh,{name:'lm-roof-lights',visible:false,frustumCulled:false,renderOrder:2,raycast(){}}));
    }
  }

  // 실제 건물에 쓰는 재질만 프레임별로 나눠 준비한다.
  yield;
  if (zeroHitch?.prewarmSteps) {
    yield* zeroHitch.prewarmSteps(allMats, glassTex);
  }

  // [SENTINEL-08] 히어로 빌더 지연 로드: 청크 도착 → 기존과 동일한 조립,머티리얼,그림자 규칙으로 nearGroup을 채운다.
  let disposed = false;
  // 프리페치 반경(e.pre, 기본 700): Near 반경 진입 전 미리 받아 팝인 없이 전환
  // LRU 메모리 해제: 프리페치 반경 + 히스테리시스 밖으로 벗어난 히어로 Near 지오메트리는 VRAM/힙에서 회수한다.
  // (빌더 JS 모듈은 브라우저 모듈 캐시에 남으므로 재접근 시 네트워크 없이 즉시 재조립, 머티리얼은 공유라 해제하지 않음)
  // 해제 여유(e.ev, 기본 1500)
  let cutaway = false;
  let lastTodId = 'noon', dark = 0, eve = 1;
  // Dusk and dawn run into the night: dark goes from 0 to 1 below the horizon.
  const lit = (night, sunset, day = 0) => {
    const v = lastTodId === 'night' ? night : lastTodId === 'sunset' ? day + (sunset - day) * eve : day; // eve: floodlight comes up with the lit windows (environment.js mate)
    return v + (night - v) * dark;
  };

  function syncGlb(e) {
    if (!e.glbMats) return;
    const k = lit(1, .55, e.emissiveDay);
    const gain = skylineGain(e.id, LM.skyline, farMat.emissive.r);
    for (const m of e.glbMats) {
      if (m._em) m.emissiveIntensity = m._em * k * gain;
      const tr = cutaway || !!m._oTr;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = cutaway ? 0.34 : (m._oOp ?? 1);
      m.depthWrite = !cutaway && !m._oTr;
    }
  }
  function attachNear(e) {
    root.add(e.nearGroup);
    e.nearLoaded = e.nearFetched = true;
    e.fails = 0;
    return e;
  }
  function clearNear(e) {
    khs?.clear(e);
    if (e.groves) for (const g of e.groves) g.free();
    e.groves = null;
    if (e.glb) { disposeGlb(e.nearGroup); e.glbMats = null; }
    else e.nearGroup.traverse(o => o.geometry?.dispose());
    e.nearGroup.removeFromParent();
    e.nearGroup.clear();
    e.detailParts = e.strips = null;
    e.viewBox = null;
    e.jets = null;
    if (e.ride) e.carriage = null;
    e.pics = e.laid = null;
    e.fit = null;
    e.fitMs = null;
    e.nearGroup.visible = false;
    e.nearLoaded = false;
    e.nearPromise = null;
    e.nearGen++;
  }
  // 한옥 GLB 지형 맞춤 준비(G.prepare). e.fitPending 동안 다시 부르지 않음
  // 빠진 충돌 외곽 받기(collF 1 → 받는 중 2 → 다 받으면 3). 실패하면 10초 뒤 다시. 받으면 충돌 상자를 만들고, near GLB가 기다리고 있으면(e.fitMs) 맞춤 시작
  function loadColl(e, now) {
    e.collF = 2;
    const install = c => {
      if (disposed) return;
      // Cache the source even if this neighbourhood has been retired.
      // Only a current visit can add walls, start a fit or move the camera.
      e.coll = c;
      if (e.collF !== 2) return;
      e.collF = 3;
      const f = e.footprints = buildLandmarkFootprints(e, e.y);
      coll?.addExtra(f);
      // The walking camera caches nearby walls by list identity.
      if (coll && e.viewColl) coll.viewWalls = viewWalls = viewWalls.concat(sightFaces(e));
      if (e.fitMs && !e.fit && e.nearLoaded) tryFit(e, e.nearGen);
    };
    // The packed source survives a long trip. Rebuild from it before this
    // frame's first ray or footstep, without another fetch or decode.
    if (e.coll) return install(e.coll);
    // A return while the read is still in flight reactivates that same job.
    return e.collP ??= readLandmarkColl(e.id, e.collG).then(install).catch(err => {
      if (disposed) return;
      e.collP = null;
      e.collF = 1;
      e.collRetry = now + 10000;
      e.collErr = String(err?.message || err);
    });
  }
  function tryFit(e, gen) {
    if (e.fitPending) return;
    // 충돌 외곽을 아직 받는 중이면 e.fitMs를 남겨 두고 기다림(loadColl 또는 update가 다시 부름)
    if ((e.collF && e.collF < 3) || !(e.coll?.length > 1)) { e.fitErr = e.collF ? 'coll loading (data/lm-coll)' : 'coll < 2'; return; }
    e.fitPending = true;
    groundFit().then(G => {
      if (disposed || gen !== e.nearGen || !e.fitMs) { e.fitPending = false; return; }
      if (!G) { e.fitPending = false; e.fitErr = 'landmark-ground.js: ' + (groundFitErr || 'load failed'); return; }
      const ms = e.fitMs, done = f => { e.fitPending = false; e.fit = f; e.fitRuns = 0; e.fitErr = f ? '' : 'no houses'; e.fitMs = null; };
      // prepareSteps: the same fit in 6 ms slices (one hanok village took 130 to 190 ms in a single task); node or old module: in one go
      const it = typeof document !== 'undefined' && G.prepareSteps?.(e, ms);
      if (!it) { try { e.fit = G.prepare(e, ms); done(e.fit); } catch (err) { e.fitPending = false; e.fitErr = String(err); e.fitMs = null; } return; }
      const step = () => {
        if (disposed || gen !== e.nearGen) { e.fitPending = false; return; }
        const t0 = performance.now(); let r;
        try { while (!(r = it.next()).done) if (performance.now() - t0 > 6) { setTimeout(step, 0); return; } } catch (err) { e.fitPending = false; e.fitErr = String(err); e.fitMs = null; return; }
        done(r.value);
      };
      step();
    });
  }
  function loadNear(e) {
    const sleep = e.sleep;
    if (sleep.r) { sleep.r = 0; area.r = 0; }
    if (!e.nearPromise) {
      const gen = e.nearGen;
      // A rapid return can start a new load for this same entry. Never install
      // the old model's trees, lighting or fountains on the replacement visit.
      const current = () => !disposed && gen === e.nearGen;
      e.nearPromise = (e.glb
        ? getGltfLoader().then(l => current() ? l.loadAsync(e.glb) : null).then(async gltf => {
          if (!current()) { if (gltf) disposeGlb(gltf.scene); return e; }
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse(o => {
            if (!o.isMesh) return;
            if (o.material.name === 'Sky glazing') measurePanes(o);
            for (const m of [].concat(o.material)) {
              if (!m || m.onBeforeCompile !== THREE.MeshStandardMaterial.prototype.onBeforeCompile) continue;
              prepareLandmarkMaterial(m, undefined, screenTime,
                m.name === 'Sky glazing' && (e.id.startsWith('gangnam-') || e.id === 'meritz-tower') ? gangnamFrontage() : null, e.id);
              if (e.id.startsWith('gangnam-')) eveningWall(m);
            }
          });
          if (/^(ifc-parc1|parc1|myeongdong-cathedral|sungnyemun|heunginjimun(-walls)?|gwanghwamun|bongeunsa|kaist-campus|daejeon-district-.+)$/.test(e.id)) await import('./night.js').then(M => current() && M.prepareNight(e, gltf.scene, pbrSource)).catch(console.warn);
          if (/palace-gate-(dae|don)h/.test(e.glb)) await import('./night.js').then(M => current() && M.lightPalace(e.glb.match(/gate-(\w+)/)[1], gltf.scene, undefined, e.nearGroup)).catch(console.warn);
          if (/^(gwanghwamun-(square|statues)|cheonggye-plaza|seoul-(plaza|arts-center)|civic-.+-office)$/.test(e.id)) await fountains().then(M => current() && M.prepareFountains(THREE, e, gltf.scene, screenTime, heightAt)).catch(console.warn);
          // 거리 모델(*-street)은 부품 재질 이름을 다른 모듈이 찾으므로(media-poles 화면, street-clear) 그대로 둔다
          // 같은 셰이더,같은 텍스처를 쓰는 부품을 한 번에 그린다(부품별 거칠기,금속성,발광색,UV 변환은 셰이더 배열, 화면 같음)
          const mg = (globalThis.__koopLmMerge ?? (mergeParts?.() ? 1 : 0)) && !e.ride && !/street$/.test(e.id) && !gltf.animations.length && !(FIT_ID.test(e.id) || e.id.startsWith('palace-hanok-') || FIT_TILT.has(e.id) || e.fitProps);
          if (e.ride) parkRide ??= await import('./park-motion.js').then(M => M.updateParkRide).catch(console.warn);
          const MM = mg ? await import('./merge-glb.js').catch(() => null) : null;
          const grow = e.treePts?.length && pbrSource?.addTrees && await import('./groves.js').catch(console.warn);
          const g = gltf.scene;
          const grass = /^palace-\w+(neung|reung|unmyo)$/.test(e.id) && await turf().catch(console.warn); // 왕릉 봉분과 단의 잔디
          if (!current()) { disposeGlb(g); return e; }
          if (!MM) grass?.growTurf?.(g);
          if (!MM) await warmObj(g);
          if (!current()) { disposeGlb(g); return e; }
          g.updateMatrixWorld(true);
          const parts = MM ? new THREE.Group() : e.nearGroup;
          const gMats = new Set(), ms = [];
          g.traverse(o => { if (o.isMesh) ms.push(o); });
          for (const o of ms) {
            o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
            const n = o.userData.standardCount;
            // Fine parts wait for e.fit.strips (landmark-ground.js)
            if (o.userData.strips || o.userData.levels) o.geometry.setDrawRange(0, n);
            let glow = glowName(o.name);
            for (const m of [].concat(o.material)) {
              if (!m) continue;
              if (!gMats.has(m)) { m._oTr = m.transparent; m._oOp = m.opacity; gMats.add(m); }
              glow = prepareGlow(m, e, glow);
            }
            // A baked pool of light on a surface still needs the day shadow pass.
            o.castShadow = o.receiveShadow = !glow || o.material?.userData?.receiveShadow === true;
            parts.add(o);
            if (e.ride && o.name === 'Ride') e.carriage = o;
          }
          if (MM) {
            // Link only the materials that survive merging. Keep this generation
            // detached until its shaders are ready, even if the site is evicted.
            const merged = await MM.mergeLandmarkGlbSoft(parts, gMats);
            if (!current()) { disposeGlb(parts); return e; }
            grass?.growTurf?.(parts);
            await warmObj(parts);
            if (!current()) { disposeGlb(parts); return e; }
            for (const o of parts.children.slice()) e.nearGroup.add(o);
            e.merged = merged;
          }
          e.pics = gltf.pics;
          if (e.ry) e.nearGroup.rotation.y = e.ry;
          if (e.scale) e.nearGroup.scale.setScalar(e.scale);
          const fine = e.nearGroup.children.filter(({ geometry: g, userData: { standardCount: n, strips, levels } }) => !strips && !levels && Number.isInteger(n) && n > 0 && n % 3 === 0 && n < g?.index?.count);
          if (fine.length) e.detailParts = fine;
          registerCutaway(gMats);
          e.glbMats = gMats;
          syncGlb(e);
          // meta fitProps(전주 한옥마을 거리 소품, gpu-a shots-1213-z 1)는 소품마다 앉힘(landmark-ground.js prepareProps)
          // fitTilt(FIT_TILT 목록 또는 meta, 수원 화성행궁, gpu-a shots-1214-h 수원 1: 담이 묻혀 기와 갓만 땅 위)는 만든 쪽,런타임 지면 평면 차로 맞춤(landmark-ground.js prepare fitTilt)
          // e.fitRuns = 지형에 다시 앉힌 횟수(gpu-a 확인용), prepare 오류는 e.fitErr
          // [BLDG-D 1213-m] 못 맞춘 까닭도 e.fitErr에 남기고(맞춤 모듈 받기 실패, coll 없음, prepare 빈 결과), 모듈 받기 실패면 가까이 있는 동안 update가 120프레임마다 다시 시도(e.fitMs)
          if (FIT_TILT.has(e.id)) e.fitTilt = 1;
          if (FIT_ID.test(e.id) || e.id.startsWith('palace-hanok-') || e.fitTilt || e.fitProps) { if (e.coll?.length > 1 || e.collF) { e.fitMs = ms; tryFit(e, gen); } else e.fitErr = 'coll < 2'; }
          // Tall GLBs often span the entire vertical frustum despite being
          // off screen horizontally. Reuse loader bounds, never scan vertices.
          else if (shadowMap && !e.water && !e.ride && ms.length && !gltf.animations.length &&
                   ms.every(o => o.geometry.boundingBox && !o.isSkinnedMesh && !o.isInstancedMesh && !o.morphTargetInfluences)) {
            e.viewBox = new THREE.Box3().setFromObject(e.nearGroup).expandByScalar(.25);
          }
          // 거리 히어로의 나무(meta.treePts = [x, z, 높이] 지역 좌표, meta.trees = 수종, scripts/gwanghwamun/street-trees-to-engine.mjs)는 엔진 가로수 풀에 세운다 (Draw Call 증가 없음)
          if (grow) e.groves = grow.plantGroves(e, pbrSource, heightAt);
          return attachNear(e);
        })
        : e.loadRegion().then(builders => {
          if (disposed || gen !== e.nearGen) return e;
          const asm = new LandmarkAssembler();
          const deck = builders[e.id](asm);
          const built = asm.buildGroup({ ...mats, heritage: e.heritageMaterial }, e.nearGroup.name, true);
          return warmObj(built).then(() => {
          if (disposed || gen !== e.nearGen) { built.traverse(o => o.geometry?.dispose()); return e; }
          if (e.id === 'seoul-forest' && !e.nearFetched) e.pendingDeck = deck;
          for (const mesh of [...built.children]) e.nearGroup.add(mesh);
          if (e.id === 'peace-gate') {
            for (const mesh of e.nearGroup.children) mesh.castShadow = mesh.material === mats.stone || mesh.material === mats.accent;
          }
          if (e.id === 'botanic-greenhouse') {
            for (const mesh of e.nearGroup.children) mesh.castShadow = mesh.material === mats.accent;
          }
          if (e.id === 'seokjojeon') fountains().then(M => gen === e.nearGen && M.prepareFountains(THREE, e, e.nearGroup, screenTime)).catch(console.warn);
          return attachNear(e);
          });
        })
      ).catch(err => {
        if (disposed || gen !== e.nearGen) return e;
        e.nearPromise = null; // 네트워크 실패 시 다음 접근에서 재시도 (2s, 4s, ... 최대 60s 간격: 매 프레임 재요청 폭주 방지)
        e.retryAt = performance.now() + Math.min(60000, 2000 * 2 ** (e.fails = (e.fails || 0) + 1) / 2);
        console.warn('[landmarks] load failed', e.id, e.fails, err);
        return e;
      });
    }
    return e.nearPromise;
  }
  // 촬영,텔레포트용: pos 기준 프리페치 반경 안 히어로 메시가 모두 준비될 때까지 대기
  function ensureNear(pos, arrival = false) {
    if (disposed || !pos) return Promise.resolve([]);
    const jobs = [], walls = [];
    for (const e of entries) {
      const distance = Math.hypot(e.x - pos.x, e.z - pos.z);
      if (distance < e.nearRadius * nk() + e.pre) {
        jobs.push(loadNear(e));
        // Also wait for a separately packed outline at the arrival point.
        // Leave unrelated large files in the wider prefetch ring asynchronous.
        if (e.collF < 3 && (e.collG && !e.walkableRoof || arrival && distance < e.r + 12))
          walls.push(e.collF === 1 ? loadColl(e, performance.now()) : e.collP);
      }
    }
    return Promise.all(walls).then(() => Promise.all(jobs));
  }

  function showTrim() {
    if (trimMesh) trimMesh.visible=!cutaway && farMat.emissive.r>0 && sources.some(e=>e.nearObj?.visible || e.farMesh.visible);
  }

  function setTod(preset) {
    if (!preset) return;
    lastTodId = preset.id || 'noon'; dark = preset.dark || 0; eve = preset.lit ?? 1;
    nightGlowTint.value = lit(1, 0);
    if (LM.skyline) farMat.emissive.setScalar(lit(1, .35));
    mats.glass.emissiveIntensity = (preset.glassGlow ?? 0.06) * 1.15;
    for (const [m, ...k] of [[mats.stone, .14, .04], [mats.metal, .09, .03], [mats.heritage, .24, .12], [bellPaint, .66, .38, .18],
      [blueRoofMaterial, .32, .14], [mats.glow, 1.85, 1.15, lastTodId === 'morning' ? .35 : .18]]) m.emissiveIntensity = lit(...k);
    for (const e of entries) syncGlb(e);
    showTrim();
  }

  function setCutaway(on) {
    const next = !!on;
    if (cutaway === next) return cutaway;
    cutaway = next;
    showTrim();
    for (const m of allMats) {
      if (m.transparent !== cutaway) {
        m.transparent = cutaway;
        m.needsUpdate = true;
      }
      m.opacity = cutaway ? 0.34 : 1.0;
      m.depthWrite = !cutaway;
    }
    for (const e of entries) syncGlb(e);
    return cutaway;
  }

  function nk() { return nearScale?.() || [1, .8, .6][globalThis.__koopLean | 0]; } // koop.lean: index.html
  let fitTick = 0;
  function update(pos, camera = null, elapsed = 0, arrival = false) {
    fitTick++;
    screenTime.value = elapsed;
    if (disposed || !pos) return;
    let frustum = null, stale, wallBudget = 384;
    if (camera?.isCamera) {
      if (zeroHitch) {
        frustum = zeroHitch.updateFrustum(camera);
      } else {
        camera.updateMatrixWorld();
        _projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum = _frustum.setFromProjectionMatrix(_projMat);
      }
    }

    const px = pos.x, pz = pos.z, now = performance.now(), k = nk();
    if(khs)khs.survey(px,pz,entries);
    else if(!pendingPalace&&Math.abs(px-400)<1800&&Math.abs(pz+900)<1600)loadPalace();
    // Only omit idle landmarks whose sleep circle contains the entire
    // neighbourhood. In-range silhouettes still follow every camera turn.
    if (k !== scale) {
      scale = k;
      area.r = 0;
      for (const sleep of sleepers) sleep.r = 0;
    }
    const local = asleep(area, px, pz);
    for (const sleep of local ? active : sleepers) {
      if (asleep(sleep, px, pz)) {
        const s = sleep.sphere;
        if (s) s.far.visible = s.on && (!frustum || frustum.intersectsSphere(s));
        continue;
      }
      sleep.r = 0;
      const i = sleep.i, e = entries[i];
      const dx = e.x - px, dz = e.z - pz;
      if(khs) khs.update(e,dx,dz);
      else if(!pendingPalace && e.nearLoaded && Math.abs(e.x)<2200 && Math.abs(e.z)<2300) loadPalace();
      const distanceSquared = dx * dx + dz * dz;
      const nr = e.nearRadius * k, isNear = distanceSquared < nr * nr;
      // A return to the centre can wake 12,000 walls. Never defer the
      // player's surroundings. Spread only cached, distant rebuilds.
      if (e.collF === 1 && distanceSquared < (e.nearRadius + 1500) ** 2 && !(e.collRetry > now) &&
          (!e.coll || wallBudget > 0 || distanceSquared < (e.boundR + 200) ** 2)) {
        if (e.coll) wallBudget -= e.coll.length;
        loadColl(e, now);
      }

      const pre = nr + e.pre, evictR = pre + e.ev;
      const outer = Math.max(evictR, e.nearRadius + 3000);
      // A player can cross the outline prefetch ring without ever seeing
      // the near model. Retire its walls even if no GLB was loaded.
      if (e.collF === 2 && distanceSquared > outer * outer) e.collF = 1;
      if (e.collF === 3 && distanceSquared > outer * outer && !e.fitPending && coll?.removeExtra) {
        // Change the list identity only if this entrance contributed
        // camera walls. A canopy may have an independent, permanent outline.
        if (e.viewColl) coll.viewWalls = viewWalls = viewWalls.filter(w => !e.footprints.includes(w));
        (stale ??= []).push(...e.footprints);
        e.footprints = [];
        e.collF = 1;
      }
      const far = e.farMesh;
      if (!e.nearPromise && distanceSquared >= pre * pre) {
        const d = Math.sqrt(distanceSquared);
        // Do not sleep across either boundary or a late response.
        const walls = !e.collF ? Infinity : e.collF === 3 ? outer - d :
          e.collF === 2 ? 0 : d - e.nearRadius - 1500;
        const r = Math.min(d - pre, walls, far ? Math.abs(d - e.farRadius) : Infinity) - 1;
        if (r > 0) { sleep.r = r; sleep.x = px; sleep.z = pz; }
        if (!far) continue;
        const s = sleep.sphere ??= new THREE.Sphere();
        s.center.set(e.x, e.y + e.h * 0.5, e.z); s.radius = e.boundR; s.far = far; s.on = d < e.farRadius;
      }
      // A regional terrain tile can start at zoom 12 or the overview and
      // later be replaced by zoom 14. Re-seat its near rigid GLBs on the
      // existing staggered fit tick, including the roof and collision tops.
      // A return trip can load a different terrain level. Refresh the arrival
      // site before deciding whether the player is beneath a roof.
      if (isNear && !e.water && !e.seaLevel && (!e.demSynced || e.kr && !e.fit &&
          ((fitTick + i) % 30 === 0 || arrival && distanceSquared < (e.r + 12) ** 2)) && heightAt) {
        const liveY = approachHeight(e, heightAt, hasTerrainAt);
        if (liveY != null) {
          const deltaY = liveY - e.y;
          if (deltaY) for (const fp of e.footprints) { fp.top += deltaY; if (fp.low != null) fp.low += deltaY; }
          if (deltaY && e.viewWalls) for (const w of e.viewWalls) { w.top += deltaY; w.low += deltaY; }
          e.y = liveY;
          if (e.viewBox) { e.viewBox.min.y += deltaY; e.viewBox.max.y += deltaY; }
          e.nearGroup.position.y = liveY + (e.yOff || 0);
          if (e.farMesh) e.farMesh.position.y = liveY + (e.yOff || 0);
          e.demSynced = true;
        }
      }
      // The near mesh can arrive before the terrain. Install its walk surface
      // and guard heights together at the final elevation, once per park.
      if (e.pendingDeck && e.demSynced) {
        const { plat, rails } = e.pendingDeck;
        e.plat = plat;
        const guards = e.footprints = rails.map(([pts, low, top]) => {
          const fp = localPolyFootprint(e.x, e.z, pts, 0, e.y + top);
          fp.low = e.y + low;
          return fp;
        });
        footprints.push(...guards);
        coll?.addExtra(guards);
        e.pendingDeck = null;
      }
      // 한옥 마을 GLB: 30프레임마다 집 바닥 지형 표본이 바뀌었으면 다시 앉힘
      // 지형 타일 유무(hasTerrainAt)는 보지 않음: DEM이 없거나 안 오는 곳(gpu-a shots-1213-k 1 하회)은 타일이 끝내 안 생겨 맞춤이 한 번도 안 돌았음.
      //   개관 지형(macroHeightAt)에 먼저 앉히고 타일이 오면 표본 서명이 바뀌어 다시 앉힘
      if (e.fit && heightAt && isNear && (fitTick + i) % 30 === 0 && e.fit.conform(e, heightAt, e.nearGroup.position.y, e.footprints, e.y)) e.fitRuns++;
      else if (e.fitMs && !e.fit && isNear && e.nearLoaded && (fitTick + i) % 120 === 0) tryFit(e, e.nearGen);
      if (e.groves?.reseat && isNear && (fitTick + i) % 30 === 0) e.groves = e.groves.reseat() || e.groves;
      if (e.detailParts && isNear) {
        // `everyDevice`: small parts of the building itself, which phones show close up too.
        for (const { geometry, userData: u } of e.detailParts)
          geometry.setDrawRange(0, (k >= 1 || u.everyDevice) && distanceSquared < (u.detailWithin || 420) ** 2 ? Infinity : u.standardCount);
      }
      if (isNear) e.fit?.strips?.(dx, dz);
      if (e.water && isNear) {
        e.nearGroup.position.y = e.demY + Math.sin(elapsed * 1.3) * 0.06;
        for (const mesh of e.nearGroup.children) {
          if (mesh.userData.distant) mesh.geometry.setDrawRange(0, distanceSquared < 650 ** 2 ? Infinity : mesh.userData.distant);
        }
      }

      if (e.nearPromise && distanceSquared > evictR * evictR) {
        if (e.nearLoaded) e.evictions++;
        clearNear(e);
      } else if (!e.nearLoaded && distanceSquared < pre * pre && !(e.retryAt > now)) {
        loadNear(e);
      }
      // 히어로 청크 도착 전에는 원거리 실루엣을 유지해 빈 화면(팝 홀)을 막는다
      // A façade relies on the chunk for its ground floor, solid roof and doors.
      const showNear = isNear && e.nearLoaded && (!e.hostChunk ||
        pbrSource?.isChunkLoaded?.(e.hostChunk[0], e.hostChunk[1], true) !== false);
      let inView = true;
      const isFar = !showNear && e.farMesh && distanceSquared < e.farRadius * e.farRadius;
      if (frustum && (showNear || isFar)) {
        // Offscreen buildings can cast shadows into view. Fall back to
        // the original sphere for shadow maps, moving models and far LOD.
        if (showNear && e.viewBox && !shadowMap.enabled) inView = frustum.intersectsBox(e.viewBox);
        else {
          _sphere.center.set(e.x, e.y + e.h * 0.5, e.z);
          _sphere.radius = e.boundR;
          inView = frustum.intersectsSphere(_sphere);
        }
      }

      // 비워 둔 그림을 다시 푸는 몇 프레임은 먼 모습으로 둔다 (public/lib/picture-release.js)
      // 카드에 아직 안 간 모양의 숫자도 화면 밖에서는 디스크에서 쉰다. 그림과 같은 때에 함께 되읽는다 (public/lib/geometry-rest.js, 그림자를 따로 그리는 PC는 제외)
      if (!e.laid && e.nearLoaded && !e.fit && !e.fitMs && !shadowMap?.enabled) e.laid = globalThis.__koopRest?.lay?.(e.nearGroup);
      let wait = !!(showNear && inView && e.pics && !e.pics(distanceSquared));
      // 고개를 돌리는 동안 늦지 않게, 화면 가장자리에서 30도쯤 앞서 부른다
      if (showNear && e.laid) {
        const m = camera?.matrixWorld.elements, ahead = inView || !m || -m[8] * dx - m[10] * dz > .17 * Math.sqrt(distanceSquared) - e.boundR;
        if (ahead && !e.laid() && inView) wait = true;
      }
      const shown = showNear && inView && !wait;
      if (shown || e.nearObj) e.nearGroup.visible = shown;
      // Keep street trees at either end of a long avenue when the player is
      // close to that end. Trees have their own bounds, outside the GLB box.
      if (e.groves) for (const {free,bs} of e.groves) if (free.group)
        free.group.visible = e.groves.length === 1 ? showNear
          : (px-bs[0])**2+(pz-bs[2])**2 < (nr+bs[3])**2;
      if (shown && e.carriage) parkRide?.(e.carriage, e.ride, elapsed);
      if (shown && e.jets) e.jets.mesh.visible = Math.hypot(pos.x - e.x - e.jets.x, pos.z - e.z - e.jets.z) < e.jets.reach && (e.jets.open?.() ?? true);
      if (e.farMesh) {
        e.farMesh.visible = (isFar || wait) && inView;
      }
    }
    if (!local) {
      area.x = px; area.z = pz; area.r = stepRadius;
      active = sleepers.filter(sleep => sleep.sphere?.on || !asleep(sleep, px, pz, stepRadius));
    }
    // One grid update for a whole district, including the cached roof.
    if (stale) coll.removeExtra(stale);
    showTrim();
  }

  function stats() {
    let nearVis = 0, farVis = 0, nearResident = 0, evictions = 0;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].nearObj?.visible) nearVis++;
      if (entries[i].farMesh?.visible) farVis++;
      if (entries[i].nearObj?.children.length) nearResident++;
      evictions += entries[i].evictions;
    }
    return { total: entries.length, nearVis, farVis, nearResident, evictions, cutaway, tod: lastTodId };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    khs?.dispose();
    scene.remove(root);
    for (const e of entries) {
      if (e.collF === 3) footprints.push(...e.footprints);
      if (e.nearObj || e.nearPromise) clearNear(e);
      if (e.farMesh) e.farMesh.geometry?.dispose?.();
    }
    if (trimMesh) { trimMesh.geometry.dispose(); trimMesh.material.dispose(); }
    if (farBatch) for (const r of [farBatch.geometry, farBatch._matricesTexture, farBatch._indirectTexture]) r.dispose();
    root.clear();
    // 공유 차용한 streamer PBR 텍스처는 소유권이 streamer에 있으므로 슬롯만 분리(dispose 금지)
    for (const detach of borrowedBindings) detach();
    for (const tex of glassTex) tex.dispose?.();
    if (wetFrontage.value === frontage) wetFrontage.value = null;
    frontage?.dispose();
    if (streetIrradiance.value === probes) streetIrradiance.value = null;
    probes?.dispose();
    for (const m of allMats) m.dispose();
    if (coll?.extra) {
      if (coll.viewWalls === viewWalls) delete coll.viewWalls;
      // Retire inline and streamed walls together, including the cached landing surface.
      if (footprints.length) coll.removeExtra(footprints);
    }
  }

  // 보행 단(meta.plat): 광화문 월대, 화단 앉음턱, 벤치 상면. 로컬 다각형(ry 0), slope면 [y0, dy/dz, z 보정, 선택 dy/dx], d면 지형 + d (광장 판석)
  addBridgePlatforms(entries);
  // Only the horizontal footprint is fixed. Read the live deck, step and water heights on every query.
  const platforms = new Map(), cell = n => Math.floor(n / 256);
  for (const e of entries) if (e.plat) {
    for (let i = cell(e.x - e.r); i <= cell(e.x + e.r); i++) {
      for (let j = cell(e.z - e.r); j <= cell(e.z + e.r); j++) {
        const key = i * 65536 + j;
        if (!platforms.has(key)) platforms.set(key, []);
        platforms.get(key).push(e);
      }
    }
  }
  const boxOf = pts => {
    const X = pts.map(p => p[0]), Z = pts.map(p => p[1]);
    return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)];
  };
  function platformAt(x, z, curY = Infinity, step = 2.8, groundOnly = false) {
    let best = khs?.platformAt(x,z,curY+step) ?? -Infinity;
    const platE = platforms.get(cell(x) * 65536 + cell(z));
    if (!platE) return best;
    for (let index = 0; index < platE.length; index++) {
      const e = platE[index], lx = x - e.x, lz = z - e.z;
      if (lx * lx + lz * lz > e.r * e.r) continue;
      if (e.id === 'daehanmun' && e.khs?.[0]?.obj) continue; // use the streamed gate's paving
      // The streamed Seokjojeon stair starts closer to the facade than the
      // fallback model. Blend its bottom landing into the garden path.
      if(e.id==='seokjojeon'&&e.khs?.[0]?.obj){
        const angle=SEOKJOJEON_SPEC.ry,cs=Math.cos(angle),sn=Math.sin(angle);
        const u=lx*cs-lz*sn,v=lx*sn+lz*cs;
        if(Math.abs(u)<4&&v>=23.55&&v<27.3){
          const landing=e.nearGroup.position.y;
          const t=Math.max(0,(v-23.6)/3.7);
          const y=landing+(heightAt(x,z)+.06-landing)*t;
          if(y<=curY+step)best=Math.max(best,y);
          continue;
        }
      }
      for (const p of e.plat) {
        // People ask for every step they take: the four sides of the platform settle most of them.
        const b = p.box ??= boxOf(p.pts);
        if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue;
        const { pts, h, slope: s, d } = p;
        if (groundOnly && !(s && e.walkSlope) && (d == null || d < 0 || d > .55)) continue;
        if (!pointInLocalPoly(lx, lz, pts)) continue;
        let y;
        if (d != null) y = heightAt(x, z) + d;
        else if (s) {
          let rise = s[1] * (lz + s[2]) + (s[3] || 0) * (lx + (s[4] || 0));
          if (s[5]) rise = s[5] * Math.floor(rise / s[5]);
          y = (e.water ? e.nearGroup.position.y : e.y) + s[0] + rise;
        } else y = (e.water ? e.nearGroup.position.y : e.y) + h;
        if (y <= curY + step && y > best) best = y;
      }
    }
    return best;
  }

  return {
    root,
    entries,
    mats,
    platformAt,
    setTod,
    setCutaway,
    update,
    stats,
    dispose,
    ensureNear,
    get(id) { return entries.find(e => e.id === id) || null; },
  };
}
