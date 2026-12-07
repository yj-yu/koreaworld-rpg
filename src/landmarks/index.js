// T16 서울 핵심 랜드마크 히어로 모델 Top 15 (7종 공유 PBR 재질 버킷 · 테이퍼/돔/처마/트러스 복합 조형 · 2-Tier LOD · Zero-GC · 무누수)
import * as THREE from '../three-ns.js';
import { SEOUL_ORIGIN, SEOUL_HERO_LANDMARKS, GOCHEOK_DOME_FOOTPRINT, GOCHEOK_DOME_PLINTH_SCALE } from '../districts.js';

const BUCKETS = ['stone', 'glass', 'metal', 'heritage', 'accent', 'glow', 'dark'];

// 10m DEM 타일 사전 샘플링 기준 지반 고도 (m) — 근접 진입 시 실시간 heightAt()로 자동 정밀 동기화
const LANDMARK_DEM_Y = {
  'lotte-tower': 24.0,
  'namsan-tower': 260.3,
  '63-building': 26.2,
  'ifc-parc1': 13.5,
  'parc1': 20.6,
  'gwanghwamun': 37.6,
  'ddp': 24.9,
  'seoul-station': 30.0,
  'assembly': 50.2,
  'city-hall': 39.6,
  'sac': 76.6,
  'coex': 30.8,
  'jamsil-stadium': 42.5,
  'sebit': 5.5,
  'worldcup': 15.2,
  'cheongwadae': 78.5,
  'sungnyemun': 46.0,   // A01 HDEM 타일 샘플 (±24m 범위 44.2~46.5)
  'heunginjimun': 28.3, // A01 HDEM 중심 보간값
  'dokripmun': 53.7,    // A02 HDEM 타일 샘플 (OSM 외곽 중심, ±10m 범위 53.4~54.2)
  'gocheok-dome': 12.0, // A03 HDEM 타일 샘플 (OSM 외곽 중심 11.95, 외곽 11.1~17.5 · 내부 8.8~17.4 → -9m 스커트)
  'peace-gate': 19.05,  // A04 HDEM 타일 샘플 (외곽 중심 19.05, 동측 광장 18.8 · 서측 진입부 15.5 → -4.8m 스커트)
  'cgp-gate': 23.64,    // A10 HDEM 타일 샘플 (OSM #416764452 정문 면적 중심, 외곽 -1.1~+2.0m 경사 → 요소별 로컬 지반 격자)
  'seoul-forest': 17.96, // A10 HDEM 타일 샘플 (보행교 중심선 위 큐 좌표, 호수 바닥 10.6m)
  'botanic-greenhouse': 7.91, // A05 HDEM 타일 샘플 (외곽 중심 7.91, 반경 52m 내 6.5~9.5 → -2.6m 스커트)
  'daehanmun': 37.45,   // A09 HDEM 타일 샘플 (OSM #377289797 대한문 면적 중심, 남·동측 +2~4m 경사 → 기단 기준 2.0m)
  'seokjojeon': 43.56,  // A09 HDEM 타일 샘플 (석조전 본체 중심, 본체 외곽 −1.8~+0.1m → −2.8m 스커트)
  'myeongdong-cathedral': 48.3, // A08 HDEM 타일 샘플 (청크 #138 외곽 중심 = 큐 좌표, 본당 범위 ±0.3m → −1.5m 스커트)
  'hyperion': 4.73, // A07 HDEM 타일 샘플 (3동 중심, 타워별 dy +1.0/+1.3/+4.1m)
};

export const SEOUL_TOP15_META = [
  { id: 'lotte-tower', name: '롯데월드타워', gu: '송파구', lat: 37.5125, lon: 127.1025, h: 555, r: 95, far: true },
  { id: 'namsan-tower', name: '남산서울타워', gu: '용산구', lat: 37.5512, lon: 126.9882, h: 237, r: 55, far: true },
  { id: '63-building', name: '63빌딩', gu: '영등포구', lat: 37.5194, lon: 126.9403, h: 249, r: 50, far: true },
  { id: 'ifc-parc1', name: '여의도 IFC', gu: '영등포구', lat: 37.5254, lon: 126.9255, h: 284, r: 125, far: true },
  { id: 'parc1', name: '파크원(Parc1)·더현대서울', gu: '영등포구', lat: 37.5257, lon: 126.9286, h: 333, r: 95, far: true },
  { id: 'gwanghwamun', name: '광화문 · 경복궁', gu: '종로구', lat: 37.5759, lon: 126.9769, h: 22, r: 70, far: false },
  { id: 'ddp', name: '동대문디자인플라자(DDP)', gu: '중구', lat: 37.5665, lon: 127.0092, h: 29, r: 75, far: false },
  { id: 'seoul-station', name: '서울역(문화역284+KTX)', gu: '용산구', lat: 37.5553, lon: 126.9708, h: 30, r: 80, far: false },
  { id: 'assembly', name: '국회의사당', gu: '영등포구', lat: 37.5318, lon: 126.9142, h: 58, r: 70, far: false },
  { id: 'city-hall', name: '서울시청 · 서울도서관', gu: '중구', lat: 37.5665, lon: 126.9779, h: 68, r: 60, far: false },
  { id: 'sac', name: '예술의전당 오페라하우스', gu: '서초구', lat: 37.4791, lon: 127.0118, h: 46, r: 55, far: false },
  { id: 'coex', name: '코엑스 · 트레이드타워', gu: '강남구', lat: 37.5110, lon: 127.0601, h: 228, r: 135, far: true },
  { id: 'jamsil-stadium', name: '잠실올림픽주경기장', gu: '송파구', lat: 37.5159, lon: 127.0728, h: 44, r: 135, far: true },
  { id: 'sebit', name: '세빛섬', gu: '서초구', lat: 37.5121, lon: 126.9953, h: 24, r: 85, far: false, water: true },
  { id: 'worldcup', name: '서울월드컵경기장', gu: '마포구', lat: 37.5683, lon: 126.8973, h: 52, r: 135, far: true },
  { id: 'cheongwadae', name: '청와대 본관', gu: '종로구', lat: 37.5866, lon: 126.9748, h: 22, r: 65, far: false },
  // A01 Tier 2 한양도성 문루 — 22m급 저층 문화재라 Near 반경을 1.2km로 축소해 도심 Draw Call 중첩 억제
  { id: 'sungnyemun', name: '숭례문(남대문)', gu: '중구', lat: 37.55998, lon: 126.97530, h: 22, r: 32, far: false, near: 1200, approxDims: true },
  { id: 'heunginjimun', name: '흥인지문(동대문)', gu: '종로구', lat: 37.571153, lon: 127.009639, h: 21, r: 30, far: false, near: 1200, approxDims: true },
  // A02 독립문 — 14.3m 석조 개선문, Near 1.0km (stone/accent/dark/glow 4 calls)
  { id: 'dokripmun', name: '독립문', gu: '서대문구', lat: 37.572402, lon: 126.959533, h: 14.3, r: 20, far: false, near: 1000, approxDims: true },
  // A03 고척스카이돔 — OSM #258637347 외곽(height 62) + #842076947 지붕(maxheight 67.5), Near 1.8km (stone/glass/accent/metal/glow 5 calls) + Far 1 call
  { ...SEOUL_HERO_LANDMARKS.find(l => l.id === 'gocheok-dome'), r: 118, far: true, near: 1800, approxDims: true },
  // A04 올림픽공원 세계평화의문 — 청크 외곽 62×37.5m 중심, 구조물 높이 24.111m, Near 1.2km (stone/heritage/accent/glow/dark 5 calls)
  { id: 'peace-gate', name: '올림픽공원 세계평화의문', gu: '송파구', lat: 37.518302, lon: 127.115351, h: 24.1, r: 36, far: false, near: 1200, approxDims: true },
  // A10 공원 진입 상징 조형 — 서울어린이대공원 정문 아치 · 서울숲 거울연못+보행교 2경간 (각 stone/glass/metal/accent/glow/dark 6 calls, 신규 재질 0), Near 1.0km
  { id: 'cgp-gate', name: '서울어린이대공원 정문', gu: '광진구', lat: 37.549394, lon: 127.076324, h: 13.0, r: 20, far: false, near: 1000, approxDims: true },
  { id: 'seoul-forest', name: '서울숲 거울연못·보행교', gu: '성동구', lat: 37.54438, lon: 127.03744, h: 6, r: 125, far: false, near: 1000, approxDims: true },
  // A05 서울식물원 온실 — 청크 원형 외곽(반경 45.6m) 중심, 지름 100m · 최고 25m 오목 접시 지붕, Near 1.2km (stone/glass/metal/accent/glow 5 calls)
  { id: 'botanic-greenhouse', name: '서울식물원 온실', gu: '강서구', lat: 37.569385, lon: 126.835026, h: 25, r: 50, far: false, near: 1200, approxDims: true },
  // A09 덕수궁 — 대한문(stone/heritage/accent/glow 4 calls) · 석조전+서관+분수 정원(stone/glass/metal/glow/dark 5 calls), Near 1.0/1.1km
  { id: 'daehanmun', name: '덕수궁 대한문', gu: '중구', lat: 37.565032, lon: 126.976549, h: 10.6, r: 12, far: false, near: 1000, approxDims: true },
  { id: 'seokjojeon', name: '덕수궁 석조전 · 분수 정원', gu: '중구', lat: 37.566389, lon: 126.97424, h: 17.5, r: 75, far: false, near: 1100, approxDims: true },
  // A08 명동대성당 — stone/heritage(스테인드글라스, 정점색 발광)/metal/dark/glow 5 calls, Near 1.1km
  { id: 'myeongdong-cathedral', name: '명동대성당', gu: '중구', lat: 37.56327, lon: 126.98731, h: 47, r: 38, far: false, near: 1100, approxDims: true },
  // A07 목동 하이페리온 — stone/glass/metal/glow/accent 5 calls + Far 1-call 스카이라인
  { id: 'hyperion', name: '목동 현대하이페리온', gu: '양천구', lat: 37.526986, lon: 126.874855, h: 256, r: 95, far: true, approxDims: true },
];

// The model and the exclusion share the surveyed OSM outline.
const GOCHEOK_META = SEOUL_HERO_LANDMARKS.find(l => l.id === 'gocheok-dome');
const GOCHEOK_DOME_OUTLINE = GOCHEOK_DOME_FOOTPRINT.map(([lat, lon]) => [
  (lon - GOCHEOK_META.lon) * SEOUL_ORIGIN.kx,
  -(lat - GOCHEOK_META.lat) * SEOUL_ORIGIN.kz,
]);

// ── 공유 커튼월 PBR 텍스처 + 야간 오피스 발광 아틀라스 (단 2 텍스처) ──────────
const GLASS_TEX_N = 4;
const glassPaneSeed = (r, c) => ((r * 31 + c * 17 + 9) * 1103515245) >>> 0;
const glassPaneLit = seed => (seed % 100) < 58;
// A10 수면: 소등(발광 0) 유리 패널 중앙 텍셀 고정 UV — UV 미분 0 → 밉 0·탄젠트 0(노멀맵 무효) → 매끈한 반사면 (추가 재질·Draw Call 0)
const WATER_UV = (() => {
  for (let r = 0; r < GLASS_TEX_N; r++) for (let c = 0; c < GLASS_TEX_N; c++) {
    if (!glassPaneLit(glassPaneSeed(r, c))) return [(c + 0.5) / GLASS_TEX_N, 1 - (r * 64 + 39) / 256];
  }
  return [0.0, 0.0];
})();

function createGlassFacadeTextures() {
  const S = 256, N = GLASS_TEX_N, B = S / N;
  const dc = document.createElement('canvas'); dc.width = S; dc.height = S;
  const dg = dc.getContext('2d', { alpha: false });
  const ec = document.createElement('canvas'); ec.width = S; ec.height = S;
  const eg = ec.getContext('2d', { alpha: false });

  dg.fillStyle = '#a2b2c0';
  dg.fillRect(0, 0, S, S);
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, S, S);

  for (let r = 0; r < N; r++) {
    const y = r * B;
    // 층간 스팬드럴 대역
    dg.fillStyle = '#6c7c8c';
    dg.fillRect(0, y, S, 13);
    dg.fillStyle = '#d4dde6';
    dg.fillRect(0, y + 13, S, 2);

    for (let c = 0; c < N; c++) {
      const x = c * B;
      const seed = glassPaneSeed(r, c);
      const tone = (seed % 3 === 0) ? ['#b2cce0', '#84a4bf'] : (seed % 3 === 1 ? ['#c2d8ea', '#94b2cc'] : ['#a8c0d6', '#7b98b2']);
      const grd = dg.createLinearGradient(0, y + 16, 0, y + B - 2);
      grd.addColorStop(0, tone[0]);
      grd.addColorStop(1, tone[1]);
      dg.fillStyle = grd;
      dg.fillRect(x + 3, y + 16, B - 6, B - 18);

      // 상단 유리 하이라이트 + 멀리언
      dg.fillStyle = 'rgba(255,255,255,0.22)';
      dg.fillRect(x + 3, y + 16, B - 6, 7);
      dg.fillStyle = '#dbe4ec';
      dg.fillRect(x, y, 3, B);
      dg.fillRect(x + B - 2, y, 2, B);

      if (glassPaneLit(seed)) {
        eg.fillStyle = (seed % 7 === 0) ? '#bfe2ff' : (seed % 3 === 0 ? '#ffe8b5' : '#ffd28a');
        eg.fillRect(x + 5, y + 18, B - 10, B - 22);
      }
    }
  }

  const map = new THREE.CanvasTexture(dc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

function createSharedMaterials(glassTex) {
  return {
    stone: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffe2b5),
      emissiveIntensity: 0.0,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.05,
      normalScale: new THREE.Vector2(0.55, 0.55),
      envMapIntensity: 0.82,
    }),
    glass: new THREE.MeshStandardMaterial({
      map: glassTex.map,
      emissiveMap: glassTex.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.08,
      vertexColors: true,
      roughness: 0.16,
      metalness: 0.36,
      normalScale: new THREE.Vector2(0.24, 0.24),
      envMapIntensity: 1.28,
    }),
    metal: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xc8dcf0),
      emissiveIntensity: 0.0,
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.30,
      normalScale: new THREE.Vector2(0.18, 0.18),
      envMapIntensity: 1.25,
    }),
    heritage: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffcf88),
      emissiveIntensity: 0.0,
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.14,
      normalScale: new THREE.Vector2(0.48, 0.48),
      envMapIntensity: 0.88,
    }),
    accent: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.44,
      metalness: 0.12,
      normalScale: new THREE.Vector2(0.30, 0.30),
      envMapIntensity: 0.88,
    }),
    glow: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.22,
      vertexColors: true,
      roughness: 0.30,
      metalness: 0.08,
    }),
    dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.04 }),
  };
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

const UV_METRIC = 6; // PBR 노멀/거칠기 1타일 = 6m

class LandmarkAssembler {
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
  box(bucket, cx, y0, cz, w, h, d, ry, hex, bayW = 0, floorH = 0, capBottom = false) {
    const g = this.b[bucket];
    const hx = w * 0.5, hz = d * 0.5, y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const p00 = pt(-hx, y0, -hz), p10 = pt(hx, y0, -hz), p11 = pt(hx, y0, hz), p01 = pt(-hx, y0, hz);
    const q00 = pt(-hx, y1, -hz), q10 = pt(hx, y1, -hz), q11 = pt(hx, y1, hz), q01 = pt(-hx, y1, hz);
    const uW = bayW > 0 ? w / (bayW * 4) : w / UV_METRIC;
    const uD = bayW > 0 ? d / (bayW * 4) : d / UV_METRIC;
    const vH = floorH > 0 ? h / (floorH * 4) : h / UV_METRIC;

    const [rF, gF, bF] = this.rgb(hex, 1.0);
    const [rB, gB, bB] = this.rgb(hex, 0.94);
    const [rL, gL, bL] = this.rgb(hex, 0.89);
    const [rR, gR, bR] = this.rgb(hex, 0.92);
    const [rT, gT, bT] = this.rgb(hex, 1.05);

    g.pushQuad(...p01, ...p11, ...q11, ...q01, rF, gF, bF, uW, vH);
    g.pushQuad(...p10, ...p00, ...q00, ...q10, rB, gB, bB, uW, vH);
    g.pushQuad(...p00, ...p01, ...q01, ...q00, rL, gL, bL, uD, vH);
    g.pushQuad(...p11, ...p10, ...q10, ...q11, rR, gR, bR, uD, vH);
    g.pushQuad(...q01, ...q11, ...q10, ...q00, rT, gT, bT, w / UV_METRIC, d / UV_METRIC);
    if (capBottom) g.pushQuad(...p00, ...p10, ...p11, ...p01, rB, gB, bB, w / UV_METRIC, d / UV_METRIC);
  }
  // 테이퍼 다각기둥 / 원통 / 팔각 타워
  frustum(bucket, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, ry, hex, bayW = 0, floorH = 0, capTop = true, capBot = false) {
    const g = this.b[bucket];
    const y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const ring = (rx, rz, y) => {
      const out = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + Math.PI / segs;
        const lx = Math.cos(a) * rx, lz = Math.sin(a) * rz;
        out.push([cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs]);
      }
      return out;
    };
    const bPts = ring(rx0, rz0, y0);
    const tPts = ring(rx1, rz1, y1);
    const vH = floorH > 0 ? h / (floorH * 4) : h / UV_METRIC;
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const p0 = bPts[i], p1 = bPts[j], q1 = tPts[j], q0 = tPts[i];
      const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      const uS = bayW > 0 ? segLen / (bayW * 4) : segLen / UV_METRIC;
      const shade = 0.88 + 0.12 * Math.abs(Math.cos((i / segs) * Math.PI * 2));
      const [r, gr, bl] = this.rgb(hex, shade);
      g.pushQuad(...p1, ...p0, ...q0, ...q1, r, gr, bl, uS, vH);
    }
    if (capTop) {
      const [rT, gT, bT] = this.rgb(hex, 1.04);
      const uR = rx1 / UV_METRIC, vR = rz1 / UV_METRIC;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        const a0 = (i / segs) * Math.PI * 2, a1 = (j / segs) * Math.PI * 2;
        g.pushTri(cx, y1, cz, ...tPts[j], ...tPts[i], rT, gT, bT, 0, 0, Math.cos(a1) * uR, Math.sin(a1) * vR, Math.cos(a0) * uR, Math.sin(a0) * vR);
      }
    }
    if (capBot) {
      const [rB, gB, bB] = this.rgb(hex, 0.78);
      const uR = rx0 / UV_METRIC, vR = rz0 / UV_METRIC;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        const a0 = (i / segs) * Math.PI * 2, a1 = (j / segs) * Math.PI * 2;
        g.pushTri(cx, y0, cz, ...bPts[i], ...bPts[j], rB, gB, bB, 0, 0, Math.cos(a0) * uR, Math.sin(a0) * vR, Math.cos(a1) * uR, Math.sin(a1) * vR);
      }
    }
  }
  // 분할 테이퍼 날개(롯데월드타워 상부 분할 크라운 등)
  splitArcWall(bucket, cx, y0, cz, rx0, rz0, rx1, rz1, h, aStart, aEnd, segs, thick, ry, hex, bayW = 0, floorH = 0) {
    const g = this.b[bucket];
    const y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (r0, r1, a, y) => {
      const lx = Math.cos(a) * r0, lz = Math.sin(a) * r1;
      return [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    };
    const vH = floorH > 0 ? h / (floorH * 4) : h / UV_METRIC;
    for (let i = 0; i < segs; i++) {
      const t0 = aStart + (aEnd - aStart) * (i / segs);
      const t1 = aStart + (aEnd - aStart) * ((i + 1) / segs);
      const bo0 = pt(rx0, rz0, t0, y0), bo1 = pt(rx0, rz0, t1, y0);
      const to0 = pt(rx1, rz1, t0, y1), to1 = pt(rx1, rz1, t1, y1);
      const bi0 = pt(Math.max(1, rx0 - thick), Math.max(1, rz0 - thick), t0, y0);
      const bi1 = pt(Math.max(1, rx0 - thick), Math.max(1, rz0 - thick), t1, y0);
      const ti0 = pt(Math.max(1, rx1 - thick), Math.max(1, rz1 - thick), t0, y1);
      const ti1 = pt(Math.max(1, rx1 - thick), Math.max(1, rz1 - thick), t1, y1);
      const segLen = Math.hypot(bo1[0] - bo0[0], bo1[2] - bo0[2]);
      const uS = bayW > 0 ? segLen / (bayW * 4) : segLen / UV_METRIC;
      const [r, gr, bl] = this.rgb(hex, 0.95);
      const [ri, gi, bi] = this.rgb(hex, 0.85);
      g.pushQuad(...bo1, ...bo0, ...to0, ...to1, r, gr, bl, uS, vH);
      g.pushQuad(...bi0, ...bi1, ...ti1, ...ti0, ri, gi, bi, uS, vH);
      g.pushQuad(...to1, ...to0, ...ti0, ...ti1, r, gr, bl, segLen / UV_METRIC, thick / UV_METRIC);
      if (i === 0) g.pushQuad(...bi0, ...bo0, ...to0, ...ti0, ri, gi, bi, thick / UV_METRIC, h / UV_METRIC);
      if (i === segs - 1) g.pushQuad(...bo1, ...bi1, ...ti1, ...to1, ri, gi, bi, thick / UV_METRIC, h / UV_METRIC);
    }
  }
  // 중공 타원/원형 그릇·캔틸레버 링 (잠실·상암 스타디움, 예술의전당)
  ringShell(bucket, cx, y0, cz, rIn0, rOut0, rIn1, rOut1, h, segs, aspectZ, ry, hex) {
    const g = this.b[bucket];
    const y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (rad, a, y) => {
      const lx = Math.cos(a) * rad, lz = Math.sin(a) * rad * aspectZ;
      return [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    };
    const [rO, gO, bO] = this.rgb(hex, 0.96);
    const [rI, gI, bI] = this.rgb(hex, 0.86);
    const [rT, gT, bT] = this.rgb(hex, 1.04);
    const vH = h / UV_METRIC;
    const uTh = Math.max(0.2, Math.abs(rOut1 - rIn1) / UV_METRIC);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const bo0 = pt(rOut0, a0, y0), bo1 = pt(rOut0, a1, y0);
      const to0 = pt(rOut1, a0, y1), to1 = pt(rOut1, a1, y1);
      const bi0 = pt(rIn0, a0, y0), bi1 = pt(rIn0, a1, y0);
      const ti0 = pt(rIn1, a0, y1), ti1 = pt(rIn1, a1, y1);
      const uS = Math.hypot(bo1[0] - bo0[0], bo1[2] - bo0[2]) / UV_METRIC;
      g.pushQuad(...bo1, ...bo0, ...to0, ...to1, rO, gO, bO, uS, vH);
      g.pushQuad(...bi0, ...bi1, ...ti1, ...ti0, rI, gI, bI, uS, vH);
      g.pushQuad(...to1, ...to0, ...ti0, ...ti1, rT, gT, bT, uS, uTh);
      g.pushQuad(...bi1, ...bi0, ...bo0, ...bo1, rI, gI, bI, uS, uTh);
    }
  }
  // 타원 돔 + 선택적 스탠딩심 리브·큐폴라 랜턴 (국회의사당, 구 서울역, 시청 도서관, 더현대 아트리움)
  dome(bucket, cx, y0, cz, rx, ryH, rz, segs, rings, hex, opts = null) {
    const g = this.b[bucket];
    const [rC, gC, bC] = this.rgb(hex, 1.0);
    const uStep = (Math.PI * 2 * rx) / (segs * UV_METRIC);
    const vStep = (Math.PI * 0.5 * ryH) / (rings * UV_METRIC);
    // 선택적 평면 회전 opts.ry (box/frustum/ringShell과 동일 규약, ry=0이면 기존 정점과 동일)
    const rot = opts?.ry || 0, cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (ox, y, oz) => [cx + ox * cs + oz * sn, y, cz - ox * sn + oz * cs];
    for (let j = 0; j < rings; j++) {
      const phi0 = (j / rings) * (Math.PI * 0.5);
      const phi1 = ((j + 1) / rings) * (Math.PI * 0.5);
      const yA = y0 + Math.sin(phi0) * ryH, yB = y0 + Math.sin(phi1) * ryH;
      const cA = Math.cos(phi0), cB = Math.cos(phi1);
      const sh = 0.88 + 0.14 * (j / rings);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const p00 = P(Math.cos(a0) * rx * cA, yA, Math.sin(a0) * rz * cA);
        const p10 = P(Math.cos(a1) * rx * cA, yA, Math.sin(a1) * rz * cA);
        const p11 = P(Math.cos(a1) * rx * cB, yB, Math.sin(a1) * rz * cB);
        const p01 = P(Math.cos(a0) * rx * cB, yB, Math.sin(a0) * rz * cB);
        if (j === rings - 1) {
          g.pushTri(...p10, ...p00, cx, y0 + ryH, cz, rC * sh, gC * sh, bC * sh, uStep, 0, 0, 0, uStep * 0.5, vStep);
        } else {
          g.pushQuad(...p10, ...p00, ...p01, ...p11, rC * sh, gC * sh, bC * sh, uStep * cA, vStep);
        }
      }
    }
    if (opts?.ribs > 0) {
      const ribBucket = opts.ribBucket || 'metal';
      const ribHex = opts.ribHex ?? 0x2a6156;
      const ribThick = opts.ribThick ?? Math.max(0.14, rx * 0.018);
      for (let i = 0; i < opts.ribs; i++) {
        const a = (i / opts.ribs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let j = 0; j < rings; j++) {
          const p0 = (j / rings) * (Math.PI * 0.5);
          const p1 = ((j + 1) / rings) * (Math.PI * 0.5);
          this.beam(
            ribBucket,
            ...P(ca * (rx + ribThick * 0.5) * Math.cos(p0), y0 + Math.sin(p0) * ryH, sa * (rz + ribThick * 0.5) * Math.cos(p0)),
            ...P(ca * (rx + ribThick * 0.5) * Math.cos(p1), y0 + Math.sin(p1) * ryH, sa * (rz + ribThick * 0.5) * Math.cos(p1)),
            ribThick, ribHex
          );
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
  // 한국 전통 곡선 팔작지붕 (현수선 처마 반전 + 단청 공포 3단 + 용마루·추녀마루 + 취두)
  koreanRoof(cx, y0, cz, w, d, h, ry, tileHex, eaveHex, ridgeHex) {
    const hw = w * 0.5, hd = d * 0.5;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];

    // 3단 단청 공포·서까래 띠 (녹청 평방 + 주홍 창방 + 금빛 공포 포인트)
    this.box('heritage', cx, y0 - 0.85, cz, w * 0.80, 0.34, d * 0.76, ry, 0x9c2c20);
    this.box('heritage', cx, y0 - 0.52, cz, w * 0.84, 0.38, d * 0.80, ry, eaveHex);
    this.box('heritage', cx, y0 - 0.16, cz, w * 0.88, 0.20, d * 0.84, ry, 0xc89d4c);

    const g = this.b.heritage;
    const [rt, gt, bt] = this.rgb(tileHex, 1.02);
    const [rs, gs, bs] = this.rgb(tileHex, 0.90);
    const [ru, gu, bu] = this.rgb(0x2a1f1a, 0.95);
    const rw = Math.max(2.2, w * 0.44);
    const rhw = rw * 0.5;
    const lift = Math.min(1.6, Math.max(0.55, h * 0.26)); // 추녀 처마 반전 곡률
    const nx = 4, ny = 4;

    // 처마-용마루 곡면 사면 샘플러 (t=0 처마 ~ t=1 용마루, s=-1..+1 좌우)
    const slopePt = (sideZ, s, t) => {
      const eaveX = s * hw;
      const ridgeX = s * rhw;
      const lx = eaveX + (ridgeX - eaveX) * t;
      const eaveZ = sideZ * hd * (0.96 + 0.04 * s * s);
      const lz = eaveZ * (1 - t);
      const cornerLift = lift * Math.pow(Math.abs(s), 2.1) * (1 - t);
      const sag = Math.pow(t, 1.55) * h; // 전통 기와 현수선 곡률
      return pt(lx, y0 + sag + cornerLift, lz);
    };

    const uTile = w / (nx * 4.5), vTile = h / (ny * 3.0);
    // 전면(+Z) · 후면(-Z) 곡면 기와 사면
    for (const sideZ of [1, -1]) {
      const [cr, cg, cb] = sideZ > 0 ? [rt, gt, bt] : [rs, gs, bs];
      for (let ix = 0; ix < nx; ix++) {
        const s0 = -1 + (2 * ix) / nx, s1 = -1 + (2 * (ix + 1)) / nx;
        for (let iy = 0; iy < ny; iy++) {
          const t0 = iy / ny, t1 = (iy + 1) / ny;
          const p00 = slopePt(sideZ, s0, t0), p10 = slopePt(sideZ, s1, t0);
          const p11 = slopePt(sideZ, s1, t1), p01 = slopePt(sideZ, s0, t1);
          const sh = 0.92 + 0.10 * t1;
          if (sideZ > 0) {
            g.pushQuad(...p00, ...p10, ...p11, ...p01, cr * sh, cg * sh, cb * sh, uTile, vTile);
          } else {
            g.pushQuad(...p10, ...p00, ...p01, ...p11, cr * sh, cg * sh, cb * sh, uTile, vTile);
          }
        }
      }
    }

    // 좌(-1) · 우(+1) 합각 사면 및 박공 합각벽
    for (const sideX of [-1, 1]) {
      for (let iy = 0; iy < ny; iy++) {
        const t0 = iy / ny, t1 = (iy + 1) / ny;
        const f0 = slopePt(1, sideX, t0), b0 = slopePt(-1, sideX, t0);
        const f1 = slopePt(1, sideX, t1), b1 = slopePt(-1, sideX, t1);
        const sh = 0.86 + 0.12 * t1;
        if (sideX < 0) {
          g.pushQuad(...b0, ...f0, ...f1, ...b1, rs * sh, gs * sh, bs * sh, d / 4.5, vTile);
        } else {
          g.pushQuad(...f0, ...b0, ...b1, ...f1, rs * sh, gs * sh, bs * sh, d / 4.5, vTile);
        }
      }
    }

    // 처마 밑면 (서까래 그늘)
    const e00 = slopePt(-1, -1, 0), e10 = slopePt(-1, 1, 0);
    const e11 = slopePt(1, 1, 0), e01 = slopePt(1, -1, 0);
    g.pushQuad(...e11, ...e01, ...e00, ...e10, ru, gu, bu, w / 4, d / 4);

    // 용마루 + 양단 취두 장식 + 4개 추녀마루(내림마루) 리브
    this.box('heritage', cx, y0 + h - 0.12, cz, rw + 1.0, 0.62, 0.78, ry, ridgeHex);
    const rL = pt(-rhw - 0.35, y0 + h + 0.25, 0), rR = pt(rhw + 0.35, y0 + h + 0.25, 0);
    this.box('heritage', rL[0], rL[1], rL[2], 0.85, 0.95, 0.85, ry, ridgeHex);
    this.box('heritage', rR[0], rR[1], rR[2], 0.85, 0.95, 0.85, ry, ridgeHex);
    // 추녀마루를 기와 사면과 같은 구간으로 나누어 곡면에서 뜨지 않도록 한다.
    for (const sideZ of [-1, 1]) {
      for (const sideX of [-1, 1]) {
        let prev = slopePt(sideZ, sideX, 0);
        for (let i = 1; i <= ny; i++) {
          const next = slopePt(sideZ, sideX, i / ny);
          this.beam('heritage', ...prev, ...next, 0.26, ridgeHex);
          prev = next;
        }
      }
    }
  }
  // 3D 구조 트러스·케이블·다이아그리드 빔
  beam(bucket, x0, y0, z0, x1, y1, z1, thick, hex) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
    const g = this.b[bucket];
    const [r, gr, bl] = this.rgb(hex, 0.96);
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let ax = 0, ay = 1, az = 0;
    if (Math.abs(uy) > 0.92) { ax = 1; ay = 0; az = 0; }
    let px = uy * az - uz * ay, py = uz * ax - ux * az, pz = ux * ay - uy * ax;
    const pl = Math.hypot(px, py, pz) || 1;
    px = (px / pl) * thick; py = (py / pl) * thick; pz = (pz / pl) * thick;
    let qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
    const ql = Math.hypot(qx, qy, qz) || 1;
    qx = (qx / ql) * thick; qy = (qy / ql) * thick; qz = (qz / ql) * thick;

    const a0 = [x0 + px, y0 + py, z0 + pz], a1 = [x0 + qx, y0 + qy, z0 + qz];
    const a2 = [x0 - px, y0 - py, z0 - pz], a3 = [x0 - qx, y0 - qy, z0 - qz];
    const b0 = [x1 + px, y1 + py, z1 + pz], b1 = [x1 + qx, y1 + qy, z1 + qz];
    const b2 = [x1 - px, y1 - py, z1 - pz], b3 = [x1 - qx, y1 - qy, z1 - qz];

    const uB = (thick * 2) / UV_METRIC, vB = len / UV_METRIC;
    g.pushQuad(...a0, ...a1, ...b1, ...b0, r, gr, bl, uB, vB);
    g.pushQuad(...a1, ...a2, ...b2, ...b1, r * 0.9, gr * 0.9, bl * 0.9, uB, vB);
    g.pushQuad(...a2, ...a3, ...b3, ...b2, r * 0.85, gr * 0.85, bl * 0.85, uB, vB);
    g.pushQuad(...a3, ...a0, ...b0, ...b3, r * 0.95, gr * 0.95, bl * 0.95, uB, vB);
  }
  // 파라메트릭 곡면 셸 (DDP · 서울시청 웨이브 · COEX 웨이브 · KTX 역 지붕)
  curvedShell(bucket, cx, y0, cz, lenX, lenZ, thick, segX, segZ, ry, hFn, hex, thickFn = null) {
    const g = this.b[bucket];
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const [rT, gT, bT] = this.rgb(hex, 1.03);
    const [rB, gB, bB] = this.rgb(hex, 0.78);
    const [rE, gE, bE] = this.rgb(hex, 0.91);
    const uStep = (lenX / segX) / UV_METRIC;
    const vStep = (lenZ / segZ) / UV_METRIC;
    const th = (u, v) => (thickFn ? thickFn(u, v) : thick);
    for (let ix = 0; ix < segX; ix++) {
      const u0 = ix / segX - 0.5, u1 = (ix + 1) / segX - 0.5;
      for (let iz = 0; iz < segZ; iz++) {
        const v0 = iz / segZ - 0.5, v1 = (iz + 1) / segZ - 0.5;
        const x0 = u0 * lenX, x1 = u1 * lenX, z0 = v0 * lenZ, z1 = v1 * lenZ;
        const y00 = y0 + hFn(u0, v0), y10 = y0 + hFn(u1, v0), y11 = y0 + hFn(u1, v1), y01 = y0 + hFn(u0, v1);
        const t00 = pt(x0, y00, z0), t10 = pt(x1, y10, z0), t11 = pt(x1, y11, z1), t01 = pt(x0, y01, z1);
        const d00 = pt(x0, y00 - th(u0, v0), z0), d10 = pt(x1, y10 - th(u1, v0), z0);
        const d11 = pt(x1, y11 - th(u1, v1), z1), d01 = pt(x0, y01 - th(u0, v1), z1);
        const sh = 0.96 + 0.06 * Math.cos((u0 + v0) * 3.2);
        g.pushQuad(...t01, ...t11, ...t10, ...t00, rT * sh, gT * sh, bT * sh, uStep, vStep);
        g.pushQuad(...d00, ...d10, ...d11, ...d01, rB, gB, bB, uStep, vStep);
        if (iz === 0) g.pushQuad(...d00, ...t00, ...t10, ...d10, rE, gE, bE, uStep, thick / UV_METRIC);
        if (iz === segZ - 1) g.pushQuad(...d11, ...t11, ...t01, ...d01, rE, gE, bE, uStep, thick / UV_METRIC);
        if (ix === 0) g.pushQuad(...d01, ...t01, ...t00, ...d00, rE, gE, bE, vStep, thick / UV_METRIC);
        if (ix === segX - 1) g.pushQuad(...d10, ...t10, ...t11, ...d11, rE, gE, bE, vStep, thick / UV_METRIC);
      }
    }
  }
  // 보행 통과형 다중 반원 홍예문 석축 (6분할 반원 아치 스팬드럴 + 천장 볼트 + 이맛돌 키스톤)
  archPortalWall(cx, y0, cz, w, h, d, ry, openings, stoneHex, darkHex) {
    const cs = Math.cos(ry), sn = Math.sin(ry), hz = d * 0.5;
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const gs = this.b.stone, gd = this.b.dark;
    const [rS, gS, bS] = this.rgb(stoneHex, 1.0);
    const [rB, gB, bB] = this.rgb(stoneHex, 0.93);
    const [rD, gD, bD] = this.rgb(darkHex, 1.0);
    let cursor = -w * 0.5;

    for (const op of openings) {
      if (op.x0 > cursor + 0.05) {
        const pw = op.x0 - cursor;
        const pcx = (cursor + op.x0) * 0.5;
        this.box('stone', cx + pcx * cs, y0, cz - pcx * sn, pw, h, d, ry, stoneHex);
      }
      const ow = op.x1 - op.x0;
      const ocx = (op.x0 + op.x1) * 0.5;
      const rArch = Math.min(ow * 0.5, op.h * 0.42);
      const springY = y0 + op.h - rArch;
      const crownY = y0 + op.h;
      const topY = y0 + h;

      // 아치 상부 인방 석축
      if (h > op.h + 0.15) {
        this.box('stone', cx + ocx * cs, crownY, cz - ocx * sn, ow, h - op.h, d, ry, stoneHex);
      }
      // 6분할 반원 홍예 스팬드럴 + 어두운 홍예 천장 볼트
      const segs = 6;
      for (let i = 0; i < segs; i++) {
        const a0 = Math.PI - (i / segs) * Math.PI;
        const a1 = Math.PI - ((i + 1) / segs) * Math.PI;
        const ax0 = ocx + Math.cos(a0) * (ow * 0.5), ay0 = springY + Math.sin(a0) * rArch;
        const ax1 = ocx + Math.cos(a1) * (ow * 0.5), ay1 = springY + Math.sin(a1) * rArch;
        const segU = Math.abs(ax1 - ax0) / UV_METRIC;
        // 전면(+hz) & 후면(-hz) 곡선 스팬드럴
        const f0 = pt(ax0, ay0, hz), f1 = pt(ax1, ay1, hz), ft1 = pt(ax1, crownY, hz), ft0 = pt(ax0, crownY, hz);
        const k0 = pt(ax0, ay0, -hz), k1 = pt(ax1, ay1, -hz), kt1 = pt(ax1, crownY, -hz), kt0 = pt(ax0, crownY, -hz);
        gs.pushQuad(...f0, ...f1, ...ft1, ...ft0, rS, gS, bS, segU, rArch / UV_METRIC);
        gs.pushQuad(...k1, ...k0, ...kt0, ...kt1, rB, gB, bB, segU, rArch / UV_METRIC);
        // 홍예 천장 볼트 (내부 아치 곡면)
        gd.pushQuad(...f1, ...f0, ...k0, ...k1, rD, gD, bD, segU, d / UV_METRIC);
      }
      // 중앙 이맛돌(키스톤) 돌출 강조
      this.box('stone', cx + ocx * cs, crownY - 0.35, cz - ocx * sn, 0.95, 1.15, d + 0.38, ry, 0xddd6ca);
      cursor = op.x1;
    }
    if (w * 0.5 > cursor + 0.05) {
      const pw = w * 0.5 - cursor;
      const ocx = (cursor + w * 0.5) * 0.5;
      this.box('stone', cx + ocx * cs, y0, cz - ocx * sn, pw, h, d, ry, stoneHex);
    }
  }
  // ── OSM 실측 다각형 외곽 프리미티브 (A03 고척스카이돔 등 · 중심 기준 별모양 다각형) ──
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
  // 다각형 직립 압출 (측벽 외향 + 선택적 상단 팬 캡) — P는 orientPoly 결과
  polyPrism(bucket, P, y0, h, hex, capTop = true) {
    const g = this.b[bucket];
    const y1 = y0 + h, n = P.length, vH = h / UV_METRIC;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      const sh = 0.88 + 0.12 * Math.abs(Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0])));
      const [r, gr, bl] = this.rgb(hex, sh);
      const uS = Math.hypot(b[0] - a[0], b[1] - a[1]) / UV_METRIC;
      g.pushQuad(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1], r, gr, bl, uS, vH);
    }
    if (capTop) {
      const [rT, gT, bT] = this.rgb(hex, 1.04);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n];
        g.pushTri(0, y1, 0, a[0], y1, a[1], b[0], y1, b[1], rT, gT, bT,
          0, 0, a[0] / UV_METRIC, a[1] / UV_METRIC, b[0] / UV_METRIC, b[1] / UV_METRIC);
      }
    }
  }
  // 다각형 기반 비대칭 셸 돔: 처마 외곽 P → 편심 정점(ax, az)으로 수렴, y = y0 + H·(1 − s^expo)
  domeRing(P, ax, az, s, y0, H, expo = 2.2) {
    const y = y0 + H * (1 - Math.pow(s, expo));
    return P.map(([x, z]) => [ax + (x - ax) * s, y, az + (z - az) * s]);
  }
  polyDome(bucket, P, y0, H, ax, az, rings, hex, hexTop = hex, expo = 2.2) {
    const g = this.b[bucket];
    const n = P.length;
    let prev = this.domeRing(P, ax, az, 1, y0, H, expo);
    for (let k = 1; k <= rings; k++) {
      const t = k / rings;
      const cur = this.domeRing(P, ax, az, 1 - t, y0, H, expo);
      _tmpCol.setHex(hex, THREE.SRGBColorSpace);
      const c0 = [_tmpCol.r, _tmpCol.g, _tmpCol.b];
      _tmpCol.setHex(hexTop, THREE.SRGBColorSpace);
      const mix = Math.min(1, t * 1.25), sh = 0.9 + 0.12 * t;
      const r = Math.min(1, (c0[0] + (_tmpCol.r - c0[0]) * mix) * sh);
      const gr = Math.min(1, (c0[1] + (_tmpCol.g - c0[1]) * mix) * sh);
      const bl = Math.min(1, (c0[2] + (_tmpCol.b - c0[2]) * mix) * sh);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = prev[i], b = prev[j], c = cur[j], d = cur[i];
        const uS = Math.hypot(b[0] - a[0], b[2] - a[2]) / UV_METRIC;
        const vS = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
        if (k === rings) {
          g.pushTri(...a, ...b, ...c, r, gr, bl, 0, 0, uS, 0, uS * 0.5, vS);
        } else {
          g.pushQuad(...a, ...b, ...c, ...d, r, gr, bl, uS, vS);
        }
      }
      prev = cur;
    }
  }
  buildGroup(mats, name, castShadow = true) {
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

// ── 15대 서울 랜드마크 정밀 건축 빌더 ──────────────────────────────
function buildLotteTower(A) {
  // 기단 & 롯데월드몰 저층부 (반경 <= 38m로 남측 서비스도로 이격)
  A.box('stone', 0, -5, 0, 74, 8, 74, 0, 0xd8dde3);
  A.frustum('glass', 0, 3, 0, 35, 35, 33, 33, 22, 8, 0, 0xc8dcf0, 3.2, 4.0);
  // 555m 테이퍼 팔각 본체 + 다이아그리드 외골격 (10단)
  const tiers = 10, baseH = 25, shaftTop = 472;
  const rAt = t => 32 * Math.pow(1 - t * 0.63, 0.86);
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1) / tiers;
    const y0 = baseH + (shaftTop - baseH) * t0;
    const y1 = baseH + (shaftTop - baseH) * t1;
    const r0 = rAt(t0), r1 = rAt(t1);
    A.frustum('glass', 0, y0, 0, r0, r0, r1, r1, y1 - y0, 8, 0, 0xdcebf7, 3.2, 4.2, i === tiers - 1, false);
    A.frustum('metal', 0, y0 - 0.5, 0, r0 + 0.35, r0 + 0.35, r0 + 0.35, r0 + 0.35, 1.1, 8, 0, 0xb8c6d4, 0, 0, false, false);
    // X자 다이아그리드 철골 리브 (8면)
    for (let s = 0; s < 8; s++) {
      const a0 = (s / 8) * Math.PI * 2 + Math.PI / 8;
      const a1 = ((s + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const x0a = Math.cos(a0) * (r0 + 0.3), z0a = Math.sin(a0) * (r0 + 0.3);
      const x0b = Math.cos(a1) * (r0 + 0.3), z0b = Math.sin(a1) * (r0 + 0.3);
      const x1a = Math.cos(a0) * (r1 + 0.3), z1a = Math.sin(a0) * (r1 + 0.3);
      const x1b = Math.cos(a1) * (r1 + 0.3), z1b = Math.sin(a1) * (r1 + 0.3);
      A.beam('metal', x0a, y0, z0a, x1b, y1, z1b, 0.38, 0xcad6e2);
      A.beam('metal', x0b, y0, z0b, x1a, y1, z1a, 0.38, 0xcad6e2);
    }
  }
  // 472m~555m 시그니처 갈라진 유리 랜턴 크라운 + 야간 발광 스파인
  A.splitArcWall('glass', 0, 472, 0, 12.2, 12.2, 3.8, 3.8, 83, -0.45 * Math.PI, 0.45 * Math.PI, 4, 2.2, 0, 0xe8f4ff, 3.0, 4.0);
  A.splitArcWall('glass', 0, 472, 0, 12.2, 12.2, 3.8, 3.8, 83, 0.55 * Math.PI, 1.45 * Math.PI, 4, 2.2, 0, 0xe8f4ff, 3.0, 4.0);
  A.box('glow', 0, 474, 0, 1.8, 76, 6.2, 0, 0xd8f3ff);
  A.box('glow', 0, 553.5, 0, 1.6, 2.5, 1.6, 0, 0xff453a);
}

function buildNamsanTower(A) {
  // 남산 팔각광장 다단 기단 (-8m 급경사 스커트) + 전망 테라스
  A.frustum('stone', 0, -8, 0, 30, 30, 27, 27, 11, 8, 0, 0xc4beb2, 0, 0, true, false);
  A.frustum('glass', 0, 3, 0, 22, 22, 20.5, 20.5, 11.5, 8, 0, 0x88a4c0, 3.0, 3.8);
  A.box('stone', 0, 14.5, 0, 37, 1.8, 37, 0, 0xd8d2c6);
  A.box('glow', 0, 14.2, 0, 37.4, 0.45, 37.4, 0, 0xffe0a3);
  // 팔각정 (광장 서남측 — 화강석 기단 + 8주홍 기둥 + 곡선 팔각 기와지붕)
  A.frustum('stone', -24, 1.5, 18, 9.4, 9.4, 9.0, 9.0, 1.8, 8, 0, 0xd4cec2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    A.frustum('heritage', -24 + Math.cos(a) * 7.2, 3.3, 18 + Math.sin(a) * 7.2, 0.42, 0.42, 0.38, 0.38, 4.4, 6, 0, 0x9b2c20, 0, 0, false, false);
  }
  A.koreanRoof(-24, 7.6, 18, 19, 19, 4.8, 0, 0x363b42, 0x265844, 0x525a64);

  // 세장형 콘크리트 타워 샤프트 (16~138m) + 8개 수직 건축 리브 & 야간 LED 스파인
  A.frustum('stone', 0, 16, 0, 6.8, 6.8, 5.2, 5.2, 122, 16, 0, 0xeae7e0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    A.beam('metal', ca * 6.9, 16, sa * 6.9, ca * 5.3, 138, sa * 5.3, 0.28, 0xd2d8e0);
    if (i % 2 === 0) {
      A.beam('glow', ca * 7.1, 24, sa * 7.1, ca * 5.5, 135, sa * 5.5, 0.18, 0x38bdf8);
    }
  }

  // 다단 캔틸레버 전망대 포드 (136~175m) — 16개 방사형 강철 캔틸레버 핀 + T1~T5 유리층 + 회전 레스토랑
  A.frustum('metal', 0, 136, 0, 5.5, 5.5, 19.2, 19.2, 8.2, 16, 0, 0xc2ccd6, 0, 0, false, false);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    A.beam('metal', ca * 5.4, 136, sa * 5.4, ca * 19.4, 144.2, sa * 19.4, 0.34, 0x9aa6b4);
    A.beam('metal', ca * 19.7, 144.2, sa * 19.7, ca * 19.2, 164.2, sa * 19.2, 0.24, 0xb8c4d0);
  }
  A.frustum('glass', 0, 144.2, 0, 19.3, 19.3, 19.8, 19.8, 8.8, 16, 0, 0x5c8ab8, 2.4, 3.4);
  A.frustum('metal', 0, 152.8, 0, 20.2, 20.2, 20.2, 20.2, 0.8, 16, 0, 0xd4dce4, 0, 0, false, false);
  A.frustum('glow', 0, 153.6, 0, 20.3, 20.3, 20.3, 20.3, 1.8, 16, 0, 0x38bdf8);
  A.frustum('glass', 0, 155.4, 0, 19.7, 19.7, 18.6, 18.6, 8.6, 16, 0, 0x6e9cc8, 2.4, 3.4);
  A.frustum('stone', 0, 164.0, 0, 18.8, 18.8, 13.8, 13.8, 4.4, 16, 0, 0xe8e4dc);
  // 상부 회전 레스토랑 링 + 에메랄드 LED 크라운
  A.frustum('glass', 0, 168.4, 0, 13.8, 13.8, 12.6, 12.6, 5.6, 16, 0, 0x86b2da, 2.2, 3.0);
  A.frustum('glow', 0, 174.0, 0, 13.0, 13.0, 13.0, 13.0, 0.9, 16, 0, 0x34d399);

  // 4각 개방형 강철 격자 송신 철탑 마스트 (174~237m) — X자 브레이싱 + 방송 안테나 링 + 야간 발광축
  const mastTiers = 5;
  const mastY0 = 174.8, mastH = 42;
  const mRad = t => 3.5 * (1 - t * 0.66);
  for (let i = 0; i < mastTiers; i++) {
    const t0 = i / mastTiers, t1 = (i + 1) / mastTiers;
    const y0 = mastY0 + mastH * t0, y1 = mastY0 + mastH * t1;
    const r0 = mRad(t0), r1 = mRad(t1);
    for (let c = 0; c < 4; c++) {
      const a0 = (c / 4) * Math.PI * 2 + Math.PI / 4;
      const a1 = ((c + 1) / 4) * Math.PI * 2 + Math.PI / 4;
      const x0a = Math.cos(a0) * r0, z0a = Math.sin(a0) * r0;
      const x1a = Math.cos(a0) * r1, z1a = Math.sin(a0) * r1;
      const x0b = Math.cos(a1) * r0, z0b = Math.sin(a1) * r0;
      const x1b = Math.cos(a1) * r1, z1b = Math.sin(a1) * r1;
      A.beam('metal', x0a, y0, z0a, x1a, y1, z1a, 0.28, 0xdce4ec);
      A.beam('metal', x0a, y0, z0a, x1b, y1, z1b, 0.14, 0xb8c6d4);
      A.beam('metal', x0b, y0, z0b, x1a, y1, z1a, 0.14, 0xb8c6d4);
    }
    if (i === 1 || i === 3) {
      A.frustum('metal', 0, y1 - 0.5, 0, r1 + 1.8, r1 + 1.8, r1 + 1.6, r1 + 1.6, 1.0, 8, 0, 0xc8d2dc);
      A.frustum('glow', 0, y1 + 0.5, 0, r1 + 1.85, r1 + 1.85, r1 + 1.85, r1 + 1.85, 0.55, 8, 0, 0x38bdf8);
    }
  }
  A.frustum('glow', 0, 175, 0, 0.65, 0.65, 0.28, 0.28, 56, 6, 0, 0x7dd3fc);
  A.frustum('metal', 0, 216.8, 0, 1.1, 1.1, 0.22, 0.22, 18.8, 8, 0, 0xe8eef4);
  A.box('glow', 0, 235.5, 0, 1.2, 2.4, 1.2, 0, 0xff3b30);
}

function build63Building(A) {
  const ry = -0.38;
  // 화강석 기단 & 로비
  A.box('stone', 0, -6, 0, 56, 8, 34, ry, 0xd4cec2);
  A.box('glass', 0, 2, 0, 50, 12, 28, ry, 0xe8c45e, 3.2, 4.0);
  // 63빌딩 황금 반사 테이퍼 I-슬래브 (14~249m)
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1) / tiers;
    const y0 = 14 + 224 * t0, y1 = 14 + 224 * t1;
    const w0 = 50 - 16 * t0, w1 = 50 - 16 * t1;
    const d0 = 26 - 9 * t0, d1 = 26 - 9 * t1;
    // frustum(segs=4)는 이미 내부적으로 +PI/4 회전되어 box()와 동일한 축에 정렬되므로 ry만 전달
    A.frustum('glass', 0, y0, 0, w0 * Math.SQRT1_2, d0 * Math.SQRT1_2, w1 * Math.SQRT1_2, d1 * Math.SQRT1_2, y1 - y0, 4, ry, 0xf2c95d, 3.0, 3.9, i === tiers - 1, false);
    // 금빛 사이드 날개 핀
    A.box('metal', 0, y0, 0, w0 + 1.4, (y1 - y0) * 0.98, 4.2, ry, 0xd9a83e);
  }
  // 60층 전망대 + 골드 크라운 밴드
  A.box('glass', 0, 238, 0, 34, 9.5, 17, ry, 0xf8dc80, 2.8, 3.6);
  A.box('glow', 0, 247.5, 0, 34.6, 1.6, 17.6, ry, 0xffe082);
}

function buildIfc(A) {
  // IFC Mall 아트리움 포디움 (중심 부근)
  A.box('stone', 18, -5, 12, 74, 9, 58, 0.22, 0xd4d8de);
  A.box('glass', 18, 4, 12, 68, 11, 52, 0.22, 0xcde2f4, 3.2, 4.0);
  // Three IFC (284m, 남측)
  const tx3 = -5, tz3 = 86;
  A.frustum('glass', tx3, 0, tz3, 27, 27, 23, 23, 266, 4, 0.55, 0x9ab8d4, 3.2, 4.0, true, false);
  A.box('metal', tx3, 266, tz3, 33.2, 18, 33.2, 0.55, 0xc4d0dc);
  A.box('glow', tx3, 282, tz3, 31.2, 2.0, 31.2, 0.55, 0xdbeafe);
  // Two IFC (176m, 중앙 북)
  A.frustum('glass', 11, 0, -32, 24, 24, 21, 21, 176, 4, 0.22, 0xa8c2dc, 3.2, 4.0);
  // One IFC (185m, 북동)
  A.frustum('glass', 49, 0, -56, 25, 25, 22, 22, 185, 4, 0.22, 0xb8cee4, 3.2, 4.0);
  // 콘래드 서울 (199m, 동측)
  A.frustum('glass', 102, 0, 12, 26, 22, 22, 18, 199, 6, 0.22, 0xd8d6ce, 3.2, 3.8);
}

function buildParc1(A) {
  // 더현대 서울 테라스형 포디움 + 유리 천창 돔
  A.box('stone', 0, -5, 0, 112, 11, 96, -0.35, 0xe8e6e0);
  A.box('glass', 0, 6, 0, 106, 22, 90, -0.35, 0xdcebf7, 3.4, 4.2);
  A.dome('glass', 4, 28, 4, 28, 10, 22, 12, 5, 0xeaf4fc);

  const drawParcTower = (cx, cz, w, h) => {
    // 커튼월 유리 코어
    A.box('glass', cx, 10, cz, w - 3.5, h - 14, w - 3.5, -0.35, 0xc2d8ee, 3.2, 4.0);
    // 시그니처 선홍색 외골격 메가 프레임 (4모서리 + 수평 트러스 + 크라운 포털)
    const ry = -0.35, cs = Math.cos(ry), sn = Math.sin(ry), hw = w * 0.5;
    const red = 0xc81e1e;
    const corners = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([lx, lz]) => [
      cx + lx * cs + lz * sn,
      cz - lx * sn + lz * cs,
    ]);
    for (const [kx, kz] of corners) {
      A.box('metal', kx, 4, kz, 2.8, h - 4, 2.8, ry, red);
    }
    for (let y = 45; y < h; y += 52) {
      A.box('metal', cx, y, cz, w + 1.8, 2.6, w + 1.8, ry, red);
    }
    // 최상부 붉은 철골 아치 크라운
    A.box('metal', cx, h - 4, cz, w + 2.0, 4.2, 3.0, ry, red);
    A.box('metal', cx, h - 4, cz, 3.0, 4.2, w + 2.0, ry, red);
    A.box('glow', cx, h - 1, cz, w - 2, 1.4, w - 2, ry, 0xfef3c7);
  };
  drawParcTower(-28, 24, 34, 333); // 파크원 타워1 (333m)
  drawParcTower(34, -22, 30, 256); // 파크원 타워2 (256m)
}

function buildGwanghwamun(A) {
  // 남향 월대 화강석 기단 (-6m 스커트, 보행자 발밑 0.12m 마감) + 좌우 석조 난간 & 해태상
  A.box('stone', 0, -6, 16, 46, 6.12, 18, 0, 0xded8cc);
  for (const side of [-1, 1]) {
    A.box('stone', side * 22.2, 0.12, 16, 0.75, 0.95, 17.5, 0, 0xeae4d8); // 월대 석조 난간
    // 해태 석상 (2단 기단 + 조각 실루엣)
    A.box('stone', side * 19, 0.1, 26, 2.8, 1.5, 3.2, 0, 0xe8e2d5);
    A.box('stone', side * 19, 1.6, 26, 2.1, 0.65, 2.5, 0, 0xded7c9);
    A.frustum('stone', side * 19, 2.25, 25.8, 0.82, 1.05, 0.72, 0.95, 1.35, 8, 0, 0xd4cdc0);
    A.frustum('stone', side * 19, 3.4, 26.3, 0.58, 0.62, 0.48, 0.52, 0.75, 8, 0, 0xd8d1c4);
  }
  // 3개 보행 통과형 반원 홍예문 석축 (중앙 어칸 -2.8..+2.8 h=7.1 보존!)
  A.archPortalWall(0, -1.5, 0, 48, 9.1, 11.5, 0, [
    { x0: -9.8, x1: -5.8, h: 6.0 },
    { x0: -2.8, x1: 2.8, h: 7.1 },
    { x0: 5.8, x1: 9.8, h: 6.0 },
  ], 0xd0c9bc, 0x1a1612);
  // 좌·우 궁장 성벽 날개 + 석조 지붕 캡
  for (const side of [-1, 1]) {
    A.box('stone', side * 44, -3, -2, 40, 8.2, 3.2, 0, 0xc8c1b6);
    A.box('heritage', side * 44, 5.2, -2, 40.6, 0.65, 3.8, 0, 0x3b4048);
  }
  // 성벽 여장 (전·후면 요철 성가퀴)
  A.box('stone', 0, 7.6, 4.9, 46.8, 0.72, 0.95, 0, 0xdcd5c9);
  A.box('stone', 0, 7.6, -4.9, 46.8, 0.72, 0.95, 0, 0xdcd5c9);
  for (let x = -21; x <= 21; x += 3.5) {
    A.box('stone', x, 8.32, 4.9, 2.2, 0.65, 0.85, 0, 0xe4ddd0);
    A.box('stone', x, 8.32, -4.9, 2.2, 0.65, 0.85, 0, 0xe4ddd0);
  }
  // 1층 문루 — 주홍 원형 기둥 열주 + 어두운 목조 격자문 + 흰색 '광화문' 현판
  A.box('dark', 0, 7.8, 0, 29.6, 3.6, 7.4, 0, 0x261a16);
  A.box('heritage', 0, 7.8, 0, 30.2, 0.55, 7.8, 0, 0x8f2d22);
  for (let i = -3; i <= 3; i++) {
    const px = i * 4.8;
    A.frustum('heritage', px, 7.8, 4.05, 0.42, 0.42, 0.38, 0.38, 3.8, 8, 0, 0xa12e22, 0, 0, false, false);
    A.frustum('heritage', px, 7.8, -4.05, 0.42, 0.42, 0.38, 0.38, 3.8, 8, 0, 0xa12e22, 0, 0, false, false);
  }
  // 광화문 흰색 현판 (중앙 어칸 상단) + 야간 처마 은은한 경관조명
  A.box('accent', 0, 9.7, 4.45, 3.2, 1.35, 0.25, 0, 0xf4efe4);
  A.box('heritage', 0, 9.55, 4.35, 3.6, 1.65, 0.18, 0, 0x2a2420);
  A.box('glow', 0, 7.7, 5.2, 40, 0.24, 0.24, 0, 0xffd28a);
  A.box('glow', 0, 11.4, 4.5, 30, 0.22, 0.22, 0, 0xffd28a);
  // 1층 곡선 팔작지붕
  A.koreanRoof(0, 11.9, 0, 38.5, 14.2, 3.6, 0, 0x363b42, 0x255a45, 0x525a64);
  // 2층 중층 문루 + 주홍 열주 + 상부 곡선 팔작지붕
  A.box('dark', 0, 14.7, 0, 22.0, 2.9, 5.8, 0, 0x261a16);
  for (let i = -2.5; i <= 2.5; i += 1) {
    const px = i * 4.2;
    A.frustum('heritage', px, 14.7, 3.15, 0.36, 0.36, 0.33, 0.33, 3.0, 8, 0, 0xa12e22, 0, 0, false, false);
    A.frustum('heritage', px, 14.7, -3.15, 0.36, 0.36, 0.33, 0.33, 3.0, 8, 0, 0xa12e22, 0, 0, false, false);
  }
  A.box('glow', 0, 17.3, 3.6, 22, 0.20, 0.20, 0, 0xffd28a);
  A.koreanRoof(0, 17.8, 0, 30.5, 11.8, 4.8, 0, 0x30353c, 0x255a45, 0x525a64);
}

function buildDdp(A) {
  // 자하 하디드 비정형 유선형 알루미늄 3개 매스 (알림터 · 배움터 · 살림터) + 테이퍼 언더컷 + 야간 LED 코브
  const ry = -0.25;
  A.box('stone', 0, -6, 0, 118, 6.4, 66, ry, 0x9ca4ac);
  // 서측 알림터 유선형 알루미늄 셸 (14×10 매끄러운 곡면 + 가장자리 얇아지는 캔틸레버)
  A.curvedShell('metal', -26, 2.5, -6, 66, 46, 12, 14, 10, ry, (u, v) => {
    const r2 = Math.min(1, u * u * 3.1 + v * v * 3.5);
    return Math.pow(1 - r2, 0.85) * 21.5 + Math.sin(u * 4.2 + v * 1.4) * 2.4;
  }, 0xd8dfe6, (u, v) => {
    const edge = Math.min(1, u * u * 3.6 + v * v * 3.6);
    return 11.5 - edge * 8.2;
  });
  // 동측 살림터 유선형 알루미늄 셸
  A.curvedShell('metal', 28, 2.2, 8, 58, 40, 11, 14, 10, ry, (u, v) => {
    const r2 = Math.min(1, u * u * 3.2 + v * v * 3.5);
    return Math.pow(1 - r2, 0.85) * 18.5 + Math.cos(v * 3.8 - u * 1.2) * 2.1;
  }, 0xcfd7e0, (u, v) => {
    const edge = Math.min(1, u * u * 3.6 + v * v * 3.6);
    return 10.5 - edge * 7.5;
  });
  // 중앙 배움터 연결 캔틸레버 브리지 셸 + 리세스 리본 유리창
  A.curvedShell('metal', 2, 9.5, 1, 44, 24, 4.5, 10, 6, ry, (u, v) => {
    return (1 - Math.min(1, v * v * 3.4)) * 7.5 + Math.sin(u * 3.2) * 1.4;
  }, 0xe0e6ec, (_u, v) => 4.2 - Math.min(1, v * v * 3.4) * 2.4);
  A.box('glass', 2, 2.5, 2, 76, 8.2, 24, ry, 0x6286a8, 3.0, 3.6);
  A.box('dark', -24, 1.5, 12, 34, 4.6, 5.5, ry, 0x1b222c);
  // 유선형 야간 LED 코브 라이트 (언더컷 처마·광장 곡선 띠에 밀착)
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const pt = (lx, y, lz) => [lx * cs + lz * sn, y, -lx * sn + lz * cs];
  for (let i = 0; i < 12; i++) {
    const u0 = -0.46 + (i / 12) * 0.92, u1 = -0.46 + ((i + 1) / 12) * 0.92;
    const z0 = 12.2 + Math.cos(u0 * 3.2) * 2.8, z1 = 12.2 + Math.cos(u1 * 3.2) * 2.8;
    const y0 = 6.8 + Math.sin(u0 * 4.2) * 1.4, y1 = 6.8 + Math.sin(u1 * 4.2) * 1.4;
    A.beam('glow', ...pt(u0 * 78, y0, z0), ...pt(u1 * 78, y1, z1), 0.28, 0xbae6fd);
    A.beam('glow', ...pt(u0 * 74, 2.2, z0 + 1.2), ...pt(u1 * 74, 2.2, z1 + 1.2), 0.22, 0xfef3c7);
  }
}

function buildSeoulStation(A) {
  // 문화역서울284 (구 서울역, 1925 르네상스 적벽돌+화강석, 동향 정면 +X)
  A.box('stone', 24, -6, 0, 34, 7.2, 62, 0, 0xcac3b8);
  A.box('heritage', 24, 1.2, 0, 22, 12.8, 56, 0, 0x8f3a30); // 적벽돌 본관
  // 수평 화강석 띠장(stringcourse) + 상부 처마 코니스 + 코너 쿈(quoins)
  A.box('stone', 24, 1.2, 0, 22.8, 2.2, 56.8, 0, 0xd8d1c4);
  A.box('stone', 24, 7.8, 0, 22.6, 0.75, 56.6, 0, 0xe4ddd0);
  A.box('stone', 24, 13.6, 0, 23.4, 1.1, 57.4, 0, 0xe8e1d4);
  for (const sz of [-27.8, 27.8]) {
    A.box('stone', 34.8, 1.2, sz, 1.4, 13.0, 1.6, 0, 0xe4ddd0);
  }
  // 좌·우 날개 동측 리듬 아치 창호 베이 (유리창 + 화강석 창틀)
  for (const wz of [-21, -15.5, -10.5, 10.5, 15.5, 21]) {
    A.box('glass', 35.1, 3.8, wz, 0.6, 3.4, 2.8, 0, 0x5c7388, 2.8, 3.4);
    A.box('glass', 35.1, 9.0, wz, 0.6, 3.2, 2.6, 0, 0x5c7388, 2.8, 3.2);
    A.box('stone', 35.2, 12.2, wz, 0.8, 0.55, 3.2, 0, 0xe8e1d4);
  }
  // 동측 중앙 3연 아치 화강석 포티코 + 4열주 + 삼각 박공 페디먼트 + 시계 메달리온 + 차양 캐노피
  A.box('stone', 35.6, 1.2, 0, 4.4, 13.2, 18.4, 0, 0xe2dbd0);
  for (const az of [-5.2, 0, 5.2]) {
    A.box('dark', 37.2, 1.4, az, 1.8, 6.2, 3.2, 0, 0x1a2028);
    A.box('glass', 37.3, 8.8, az, 1.0, 3.2, 3.0, 0, 0x6a8298, 2.6, 3.2);
  }
  for (const cz of [-8.0, -2.7, 2.7, 8.0]) {
    A.frustum('stone', 38.0, 1.4, cz, 0.55, 0.55, 0.48, 0.48, 12.2, 8, 0, 0xf0eae0, 0, 0, false, false);
  }
  // 삼각 페디먼트 + 시계 + 동측 차양 캐노피
  A.box('stone', 37.1, 13.4, 0, 3.4, 2.2, 19.2, 0, 0xebe4d8, 0, 0, true);
  A.box('stone', 36.6, 15.6, 0, 2.8, 1.5, 13.0, 0, 0xe4ddd0);
  A.box('stone', 36.4, 17.1, 0, 2.4, 1.4, 7.2, 0, 0xe4ddd0);
  A.frustum('glow', 38.1, 15.8, 0, 1.2, 1.2, 1.2, 1.2, 0.35, 12, 0, 0xfff3c4);
  A.box('metal', 39.8, 6.8, 0, 4.2, 0.45, 13.5, 0, 0x4b5563);
  A.box('glow', 38.6, 13.8, 0, 0.35, 0.35, 18.0, 0, 0xffd28a);

  // 중앙 비잔틴 청동 녹청 리브 돔 + 12창 아치 석조 드럼 + 큐폴라 랜턴 + 양측 코너 큐폴라
  A.frustum('stone', 24, 14.4, 0, 8.8, 8.8, 8.6, 8.6, 5.8, 12, 0, 0xe0d8cc);
  A.frustum('stone', 24, 19.8, 0, 9.2, 9.2, 9.0, 9.0, 0.75, 12, 0, 0xebe4d8);
  A.frustum('glass', 24, 15.5, 0, 8.85, 8.85, 8.85, 8.85, 3.2, 12, 0, 0x5c768e, 2.2, 3.0, false, false);
  A.dome('heritage', 24, 20.5, 0, 8.8, 9.5, 8.8, 16, 7, 0x3b8070, { ribs: 16, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  for (const side of [-1, 1]) {
    A.frustum('stone', 26, 14.4, side * 22, 3.8, 3.8, 3.6, 3.6, 2.4, 8, 0, 0xe0d8cc);
    A.dome('heritage', 26, 16.8, side * 22, 3.6, 4.4, 3.6, 12, 5, 0x3b8070, { ribs: 8, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  }

  // 서측 현대식 KTX 아치형 강철·유리 콘코스 + 노출 아치 트러스 리브
  A.box('stone', -24, -6, 0, 62, 8, 52, 0, 0x9aa2ab);
  A.box('glass', -24, 2, 0, 58, 12.5, 46, 0, 0xa8c6e0, 3.4, 4.0);
  A.curvedShell('accent', -24, 15.2, 0, 64, 50, 1.4, 8, 10, 0, (_u, v) => Math.cos(v * Math.PI) * 9.5, 0xe2e8f0);
  for (let i = -2; i <= 2; i++) {
    const rx = -24 + i * 13;
    for (let s = 0; s < 8; s++) {
      const v0 = -0.5 + s / 8, v1 = -0.5 + (s + 1) / 8;
      A.beam('metal', rx, 14.6 + Math.cos(v0 * Math.PI) * 9.5, v0 * 50, rx, 14.6 + Math.cos(v1 * Math.PI) * 9.5, v1 * 50, 0.34, 0xb8c4d0);
    }
  }
}

function buildAssembly(A) {
  // 여의도 의사당 화강석 기단 + 정면 대계단
  A.box('stone', 0, -6, 0, 96, 15, 76, 0, 0xdcd7cd);
  A.box('stone', 0, -2, 42, 44, 10, 14, 0, 0xe8e4da);
  // 내부 청동 커튼월 본체
  A.box('glass', 0, 9, 0, 80, 20, 60, 0, 0x7c8b96, 3.2, 4.0);
  // 24개 팔각 화강석 열주 (전후 8열 × 좌우 6열)
  for (let i = -3.5; i <= 3.5; i += 1) {
    A.frustum('stone', i * 11.4, 9, 34, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
    A.frustum('stone', i * 11.4, 9, -34, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
  }
  for (let j = -2; j <= 2; j += 1) {
    A.frustum('stone', -44, 9, j * 12, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
    A.frustum('stone', 44, 9, j * 12, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
  }
  // 상부 엔타블러처 + 팔각 석조 드럼 + 시그니처 24리브 청록색 돔 (58m)
  A.box('stone', 0, 29, 0, 94, 4.5, 74, 0, 0xe4e0d6, 0, 0, true);
  A.frustum('stone', 0, 33.5, 0, 23, 23, 22, 22, 8, 8, 0, 0xdcd8ce);
  A.dome('heritage', 0, 41.5, 0, 21.5, 16.5, 21.5, 24, 8, 0x3b8a78, { ribs: 24, ribHex: 0x265f52, lantern: true, lanternHex: 0x3b8a78 });
}

function buildCityHall(A) {
  // 전면(남측): 서울도서관 (1926 근대 르네상스 석조 — 열주 포티코 + 시계탑 + 리브 청동 돔)
  A.box('stone', 0, -6, 20, 64, 7.2, 25, 0, 0xcac3b6);
  A.box('stone', 0, 1.2, 20, 60, 13.6, 22, 0, 0xe4ded2);
  // 수평 코니스 띠장 + 리듬 창호 + 필라스터
  A.box('stone', 0, 7.6, 20, 60.8, 0.65, 22.8, 0, 0xeee8dc);
  A.box('stone', 0, 14.4, 20, 61.6, 1.0, 23.4, 0, 0xf0eae0);
  for (const wx of [-24, -18.5, -13, 13, 18.5, 24]) {
    A.box('glass', wx, 3.2, 31.1, 2.8, 3.6, 0.5, 0, 0x5c748c, 2.8, 3.6);
    A.box('glass', wx, 9.2, 31.1, 2.8, 3.8, 0.5, 0, 0x5c748c, 2.8, 3.8);
  }
  // 중앙 돌출 포티코 + 4열주 + 삼각 박공 + 시계탑 드럼 + 리브 녹청 돔
  A.box('stone', 0, 1.2, 31.4, 16, 13.8, 3.2, 0, 0xeae4d8);
  A.box('dark', 0, 1.6, 32.4, 9.6, 6.2, 1.8, 0, 0x1c232d);
  for (const cx of [-6.4, -2.2, 2.2, 6.4]) {
    A.frustum('stone', cx, 1.6, 33.1, 0.52, 0.52, 0.45, 0.45, 12.6, 8, 0, 0xf4efe4, 0, 0, false, false);
  }
  A.box('stone', 0, 15.0, 31.4, 17.0, 1.4, 3.6, 0, 0xf0eae0);
  A.box('stone', 0, 16.4, 31.4, 11.2, 1.4, 3.2, 0, 0xeae4d8);
  A.frustum('stone', 0, 15.0, 20, 6.0, 6.0, 5.6, 5.6, 4.6, 12, 0, 0xe4ded2);
  A.frustum('glow', 0, 17.0, 25.8, 1.35, 1.35, 1.35, 1.35, 0.35, 12, 0, 0xfff3c4);
  A.dome('heritage', 0, 19.6, 20, 5.6, 6.8, 5.6, 14, 6, 0x3b8070, { ribs: 12, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  A.box('glow', 0, 14.2, 32.8, 56, 0.25, 0.25, 0, 0xffd28a);

  // 배면(북측): 서울시청 신청사 — 연속 12단 파도 곡면 캔틸레버 유리 셸 + 대각 다이아그리드 트러스 (68m)
  A.box('stone', 0, -6, -14, 78, 9, 34, 0, 0xbec5cc);
  const tiers = 12;
  const waveZ = t => -14 + Math.pow(t, 1.28) * 16.5; // 남측으로 유려하게 휘어져 나오는 파도 곡선
  const waveW = t => 75 - Math.sin(t * Math.PI * 0.65) * 7.5;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1) / tiers;
    const y0 = 3 + t0 * 54.5, h = 54.5 / tiers + 0.35;
    const zc = waveZ((t0 + t1) * 0.5);
    const w = waveW((t0 + t1) * 0.5);
    const d = 32 - t0 * 6.5;
    A.box('glass', 0, y0, zc, w, h, d, 0, 0xc2e2f8, 2.8, 3.6);
    // 수평 알루미늄 스팬드럴 띠
    A.box('metal', 0, y0, zc + d * 0.5 + 0.15, w + 0.4, 0.42, 0.45, 0, 0xd4e0ea);
    // 남측 파도 유리면 대각 다이아그리드 트러스
    if (i % 2 === 0 && i + 2 <= tiers) {
      const yA = 3 + t0 * 54.5, yB = 3 + ((i + 2) / tiers) * 54.5;
      const zA = waveZ(t0) + (32 - t0 * 6.5) * 0.5 + 0.25;
      const zB = waveZ((i + 2) / tiers) + (32 - ((i + 2) / tiers) * 6.5) * 0.5 + 0.25;
      for (let bx = -30; bx < 30; bx += 12) {
        A.beam('metal', bx, yA, zA, bx + 12, yB, zB, 0.22, 0xdce6f0);
        A.beam('metal', bx + 12, yA, zA, bx, yB, zB, 0.22, 0xdce6f0);
      }
    }
  }
  // 최상부 파도 캔틸레버 지붕 셸 + 하늘광장 발광 코브
  A.curvedShell('metal', 0, 58.2, -1, 76, 38, 1.8, 12, 8, 0, (u, v) => Math.cos(u * 2.8) * 5.2 - v * 6.8 + Math.sin(v * 3.1) * 1.4, 0xd4e0ea);
  A.box('glow', 0, 56.2, 13.5, 66, 1.1, 1.4, 0, 0xbae6fd);
  A.box('glow', 0, 36.5, 7.5, 68, 0.55, 0.8, 0, 0x7dd3fc);
}

function buildSac(A) {
  // 서초 예술의전당 오페라하우스 — 갓(전통 관모) 실루엣
  A.frustum('stone', 0, -6, 0, 44, 44, 42, 42, 9, 20, 0, 0xd4cec2);
  A.frustum('stone', 0, 3, 0, 29, 29, 28, 28, 13, 20, 0, 0xe2dcd0);
  A.frustum('glass', 0, 4, 0, 29.6, 29.6, 29.6, 29.6, 10, 20, 0, 0x7290ac, 3.0, 3.8, false, false);
  // 넓은 원형 갓 챙(brim)
  A.ringShell('accent', 0, 16, 0, 21, 41.5, 22, 39.5, 2.8, 24, 1.0, 0, 0xedeae2);
  // 상단 갓 모자(crown)
  A.frustum('glass', 0, 18.5, 0, 22.5, 22.5, 17.5, 17.5, 24.5, 20, 0, 0xc8baa4, 3.2, 4.0);
  A.ringShell('metal', 0, 43, 0, 14, 19.5, 13, 18.5, 2.5, 20, 1.0, 0, 0xb8a890);
  A.frustum('glow', 0, 42.2, 0, 18.2, 18.2, 18.2, 18.2, 1.2, 20, 0, 0xfde68a);
}

function buildCoex(A) {
  const ry = 0.32, cs = Math.cos(ry), sn = Math.sin(ry);
  // 북서측: 코엑스 전시장 + 다면 유리 아트리움 캐노피 + 수평 브리즈솔레이 루버 (-18, -20)
  A.box('stone', -18, -6, -20, 94, 10, 72, ry, 0xc8ced4);
  A.box('glass', -18, 4, -20, 86, 16.5, 64, ry, 0x9ec2e0, 3.2, 3.8);
  // 수평 알루미늄 루버 밴드 + 동측 광장 다면 유리 아트리움
  for (const ly of [8.5, 13.0, 17.5]) {
    A.box('metal', -18, ly, -20, 88.2, 0.55, 66.2, ry, 0xd4dce4);
  }
  A.box('glass', 18, 4, -8, 22, 15, 34, ry, 0xbbe0f8, 2.8, 3.6);
  A.box('glow', 18, 18.6, -8, 22.4, 0.65, 34.4, ry, 0xbae6fd);
  A.curvedShell('metal', -18, 22.2, -20, 98, 74, 1.8, 12, 8, ry, (u, v) => Math.sin(u * 6.2) * 3.8 + Math.cos(v * 4.5) * 2.2, 0xdce4ec);
  A.box('glow', -18, 20.6, -20, 84, 0.65, 2.2, ry, 0xe0f2fe);

  // 남동측: 트레이드타워 (228m, dx=+72, dz=+84) — 4단 계단식 셋백 + 8각 수직 핀 + 기계층 띠 + 야간 크라운
  const tx = 72, tz = 84;
  A.box('stone', tx, -6, tz, 48, 9, 48, ry, 0xc2cad2);
  const tiers = [
    [3, 30.5, 27.5, 86, 0x7c98b4],
    [89, 25.0, 22.2, 66, 0x8aa6c2],
    [155, 19.2, 16.5, 44, 0x9ab6d2],
    [199, 14.5, 12.2, 26, 0xacc8e2],
  ];
  for (const [y0, r0, r1, h, hex] of tiers) {
    A.frustum('glass', tx, y0, tz, r0, r0, r1, r1, h, 8, ry, hex, 3.0, 3.8, true, false);
    A.frustum('metal', tx, y0 - 0.8, tz, r0 + 0.6, r0 + 0.6, r0 + 0.6, r0 + 0.6, 1.6, 8, ry, 0xc4d0dc, 0, 0, false, false);
    // 8모서리 수직 알루미늄 핀 리브
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
      const lx0 = Math.cos(a) * (r0 + 0.35), lz0 = Math.sin(a) * (r0 + 0.35);
      const lx1 = Math.cos(a) * (r1 + 0.35), lz1 = Math.sin(a) * (r1 + 0.35);
      A.beam(
        'metal',
        tx + lx0 * cs + lz0 * sn, y0, tz - lx0 * sn + lz0 * cs,
        tx + lx1 * cs + lz1 * sn, y0 + h, tz - lx1 * sn + lz1 * cs,
        0.38, 0xcad6e2
      );
    }
  }
  A.frustum('glow', tx, 224.2, tz, 12.8, 12.8, 12.8, 12.8, 2.0, 8, ry, 0xfef3c7);
  A.frustum('metal', tx, 226.2, tz, 8.2, 8.2, 4.5, 4.5, 4.5, 8, ry, 0xd8e2ec);
  A.frustum('glow', tx, 230.5, tz, 1.2, 1.2, 0.3, 0.3, 4.0, 6, ry, 0xbae6fd);
}

function buildJamsilStadium(A) {
  // 조선 백자 곡선형 올림픽주경기장 (DEM 요철 대비 -7m 스커트 + +14m 플린스)
  A.frustum('stone', 0, -7, 0, 96, 80, 96, 80, 20, 28, 0, 0xc8c4ba, 0, 0, true, false);
  // 백자 외벽 사발 셸
  A.ringShell('accent', 0, 12, 0, 74, 92, 92, 114, 24, 32, 0.84, 0, 0xf2efe8);
  // 캔틸레버 상부 지붕 링
  A.ringShell('accent', 0, 36, 0, 68, 118, 70, 120, 3.2, 32, 0.84, 0, 0xf8fafc);
  // 32개 외곽 수직 백자 리브 기둥
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    A.beam('stone', Math.cos(a) * 92, 12, Math.sin(a) * 92 * 0.84, Math.cos(a) * 116, 37, Math.sin(a) * 116 * 0.84, 1.1, 0xe4e0d8);
  }
  // 내부 육상 트랙 & 잔디 구장
  A.frustum('heritage', 0, 12.6, 0, 72, 60, 72, 60, 0.8, 24, 0, 0xb8523e);
  A.box('accent', 0, 13.2, 0, 96, 0.6, 62, 0, 0x2d7a42);
  // 1988 서울올림픽 성화대 (남측 개방구)
  A.frustum('metal', 0, 12, 96, 3.5, 3.5, 6.2, 6.2, 26, 10, 0, 0xd8dee6);
  A.frustum('glow', 0, 38, 96, 4.5, 4.5, 1.2, 1.2, 5.5, 8, 0, 0xff7b29);
}

function buildSebit(A) {
  // 반포 한강 세빛섬 3개 빛의 꽃봉오리 인공섬 (수위 y=0 기준, waterY=5.5m)
  const islands = [
    [-34, 28, 24, 22, 0x38bdf8], // 가빛섬
    [42, -22, 19, 17, 0xf472b6], // 채빛섬
    [-36, -34, 15, 13, 0xfbbf24], // 솔빛섬
  ];
  for (const [ix, iz, rad, h, ledHex] of islands) {
    A.frustum('accent', ix, -2.0, iz, rad + 2.5, rad + 2.5, rad + 2.0, rad + 2.0, 2.8, 16, 0, 0xe2e8f0);
    A.frustum('glass', ix, 0.8, iz, rad * 0.85, rad * 0.85, rad * 0.56, rad * 0.56, h * 0.55, 12, 0, 0xcbe8f8, 3.0, 3.6);
    A.frustum('glass', ix, 0.8 + h * 0.55, iz, rad * 0.56, rad * 0.56, rad * 0.14, rad * 0.14, h * 0.45, 12, 0, 0xe2f2ff, 3.0, 3.6);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      A.beam('glow', ix + Math.cos(a) * rad * 0.88, 1.2, iz + Math.sin(a) * rad * 0.88, ix + Math.cos(a) * rad * 0.18, h + 0.5, iz + Math.sin(a) * rad * 0.18, 0.42, ledHex);
    }
  }
  // 섬 연결 보행 교량 (가빛↔채빛↔솔빛)
  A.beam('metal', -34, 1.4, 28, 42, 1.4, -22, 1.4, 0xd8dee6);
  A.beam('metal', -34, 1.4, 28, -36, 1.4, -34, 1.4, 0xd8dee6);
}

function buildWorldCup(A) {
  // 서울월드컵경기장 — 한국 전통 방패연 · 소반형 인장막 지붕 + 16개 마스트
  A.frustum('stone', 0, -6, 0, 102, 92, 102, 92, 14, 16, 0, 0xcac8c2, 0, 0, true, false);
  A.ringShell('stone', 0, 8, 0, 74, 100, 92, 106, 18, 16, 0.90, 0, 0xdcdad2);
  // 녹색 천연잔디 피치
  A.box('accent', 0, 8.2, 0, 108, 0.8, 74, 0, 0x2f8545);
  // 팔각 방패연 백색 인장막 지붕 (오픈 중앙 스카이 오큘러스)
  A.ringShell('accent', 0, 27, 0, 52, 114, 54, 110, 4.2, 8, 0.90, Math.PI / 8, 0xf8fafc);
  // 16개 경사 대형 백색 철골 마스트 & 케이블 스테이
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bx = Math.cos(a) * 102, bz = Math.sin(a) * 102 * 0.90;
    const tx = Math.cos(a) * 108, tz = Math.sin(a) * 108 * 0.90;
    A.beam('metal', bx, 8, bz, tx, 52, tz, 0.85, 0xf1f5f9);
    A.beam('metal', tx, 50, tz, Math.cos(a) * 58, 30, Math.sin(a) * 58 * 0.90, 0.32, 0xcbd5e1);
  }
  A.ringShell('glow', 0, 26.5, 0, 51.5, 53.5, 51.5, 53.5, 1.1, 8, 0.90, Math.PI / 8, 0xbae6fd);
}

function buildCheongwadae(A) {
  // 청와대 본관 — 북악산 사면 -8m 스커트 + 백색 화강암 대계단·10열주 + 15만장 코발트 청기와 곡선 팔작지붕
  A.box('stone', 0, -8, 0, 86, 10.6, 34, 0, 0xd8d3c7);
  // 남측 의전 대계단 & 화강석 난간
  A.box('stone', 0, -2, 18.5, 22, 4.4, 5.5, 0, 0xe4dfd4);
  A.box('stone', 0, -2, 22.0, 20, 3.4, 3.5, 0, 0xebe6dc);
  // 중앙 2층 본관 + 리세스 청동 유리창 + 10개 백색 화강석 원주 열주
  A.box('stone', 0, 2.6, -1.5, 44, 10.4, 19, 0, 0xede8de);
  A.box('glass', 0, 3.8, 8.2, 34, 7.6, 1.2, 0, 0x465c74, 2.8, 3.6);
  for (let i = -4.5; i <= 4.5; i += 1) {
    A.frustum('stone', i * 4.4, 2.6, 10.4, 0.56, 0.56, 0.50, 0.50, 10.2, 8, 0, 0xf6f2ea, 0, 0, false, false);
  }
  // 돌출 중앙 현관 캐노피 (독립 청기와 지붕)
  A.box('stone', 0, 2.6, 13.4, 13.5, 4.6, 4.5, 0, 0xeae5db);
  A.box('dark', 0, 3.0, 14.8, 7.8, 3.8, 2.2, 0, 0x1a2028);
  A.koreanRoof(0, 7.6, 13.8, 16.5, 8.2, 2.8, 0, 0x1b4f91, 0x245844, 0x6b9bd2);
  // 본관 처마 야간 경관조명 + 메인 코발트 청기와 곡선 팔작지붕
  A.box('glow', 0, 12.7, 10.9, 42, 0.28, 0.28, 0, 0xffd896);
  A.koreanRoof(0, 13.2, 0, 54, 28, 8.6, 0, 0x1b4f91, 0x245844, 0x6b9bd2);
  // 좌·우 연결 복도(하이픈) + 대칭 별관 날개 (충무실 · 세종실) 열주 & 코발트 청기와 지붕
  for (const side of [-1, 1]) {
    A.box('stone', side * 23, 2.6, 1.2, 9.5, 6.2, 10.5, 0, 0xe8e3d9);
    A.box('stone', side * 35, 2.6, 3.2, 24, 7.4, 16, side * 0.14, 0xebe6dc);
    A.box('glass', side * 35, 3.8, 10.8, 16, 4.6, 1.0, side * 0.14, 0x4b627a, 2.6, 3.2);
    for (let k = -2; k <= 2; k++) {
      const lx = side * 35 + k * 4.4 * Math.cos(side * 0.14);
      const lz = 11.4 - k * 4.4 * Math.sin(side * 0.14);
      A.frustum('stone', lx, 2.6, lz, 0.42, 0.42, 0.38, 0.38, 7.2, 8, 0, 0xf4f0e6, 0, 0, false, false);
    }
    // 열주 상단(9.8m)을 날개 처마 아래 띠장으로 연결하고 띠 밑에 조명을 붙인다.
    A.box('stone', side * 35, 9.75, 3.2, 24.4, 0.55, 17.4, side * 0.14, 0xebe6dc, 0, 0, true);
    A.box('glow', side * 35, 9.56, 11.4, 22, 0.20, 0.22, side * 0.14, 0xffd896);
    A.koreanRoof(side * 35, 10.2, 3.2, 29, 20.5, 5.8, side * 0.14, 0x1b4f91, 0x245844, 0x6b9bd2);
  }
}

// ── A01 한양도성 문루 공용 빌더 (숭례문 · 흥인지문) ─────────────────────────
// 석축 기단 + 단일 보행 통과 홍예문 + 여장 + 2층 문루(주홍 열주·세로 현판) + 2단 우진각 곡선 지붕
// + (선택) 반원 옹성 + 복원 성곽 날개 + 야간 투광/처마/홍예 경관조명. stone/heritage/dark/accent/glow 5버킷만 사용.
// 치수는 문화재청 공개 도면 수준의 근사치이며 실측 3D 스캔이 아님(플래그: approxDims).
const HANYANG_GATE_SPECS = {
  sungnyemun: {
    ry: 0, // 남향: 로컬 +Z(정면) = 남쪽(세계 +Z)
    baseW: 31, baseD: 13, baseTop: 7.0, passW: 5.4, passH: 6.0,
    stoneHex: 0xcfc7b8,
    l1: { y: 7.2, w: 19.0, d: 7.6, h: 3.8, cols: 6 },
    roof1: { y: 11.3, w: 27.0, d: 15.0, h: 3.4 },
    l2: { y: 14.0, w: 17.0, d: 6.0, h: 2.9, cols: 6 },
    roof2: { y: 17.1, w: 25.0, d: 12.5, h: 4.6 },
    wings: [{ dir: -1, len: 10 }, { dir: 1, len: 14 }],
    ongseong: null,
  },
  heunginjimun: {
    ry: Math.PI / 2, // 동향: 로컬 +Z(정면) = 동쪽(세계 +X), 옹성은 정면(동측)에 반원
    baseW: 28, baseD: 12, baseTop: 5.8, passW: 5.2, passH: 5.6,
    stoneHex: 0xc9c1b2,
    l1: { y: 6.0, w: 18.0, d: 7.2, h: 3.6, cols: 6 },
    roof1: { y: 10.0, w: 25.5, d: 14.0, h: 3.2 },
    l2: { y: 12.6, w: 16.0, d: 5.8, h: 2.8, cols: 6 },
    roof2: { y: 15.6, w: 23.5, d: 12.0, h: 4.4 },
    wings: [],
    // 로컬 각도 a: lx=cos(a)r, lz=sin(a)r — a≈0 측(세계 북쪽)에 보행 개구부
    ongseong: { r: 13, thick: 3.2, h: 5.4, a0: 0.62, a1: Math.PI, segs: 12 },
  },
};

function buildHanyangGate(A, o) {
  const ry = o.ry;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const box = (b, lx, y, lz, w, h, d, hex) => {
    const [x, z] = P(lx, lz);
    A.box(b, x, y, z, w, h, d, ry, hex);
  };
  const col = (lx, y, lz, r, h) => {
    const [x, z] = P(lx, lz);
    A.frustum('heritage', x, y, z, r, r, r * 0.9, r * 0.9, h, 8, 0, 0xa12e22, 0, 0, false, false);
  };
  const W = o.baseW, D = o.baseD, top = o.baseTop, pw = o.passW;
  const hw = W * 0.5, hd = D * 0.5;

  // 1) 석축 기단 (-1.5m 지반 스커트) + 단일 홍예문 (보행 통과 -pw/2..+pw/2)
  A.archPortalWall(0, -1.5, 0, W, top + 1.5, D, ry, [{ x0: -pw * 0.5, x1: pw * 0.5, h: o.passH + 1.5 }], o.stoneHex, 0x15110e);
  // 지대석 (좌·우 육축만, 통로 바닥 단차 0)
  for (const s of [-1, 1]) {
    const cx = s * (pw * 0.5 + (hw - pw * 0.5) * 0.5 + 0.2);
    box('stone', cx, -0.6, 0, hw - pw * 0.5 + 0.4, 0.95, D + 0.7, 0xb9b1a2);
  }
  // 홍예 천장 야간 조명 (통로 중앙 상단)
  box('glow', 0, o.passH - 0.55, 0, 0.22, 0.18, D - 1.2, 0xffd9a0);

  // 2) 여장 (전·후면 성가퀴 요철)
  for (const s of [-1, 1]) {
    box('stone', 0, top, s * (hd - 0.45), W - 0.4, 0.7, 0.9, 0xdcd5c9);
    for (let x = -hw + 1.6; x <= hw - 1.6; x += 3.4) {
      box('stone', x, top + 0.7, s * (hd - 0.45), 2.1, 0.6, 0.8, 0xe4ddd0);
    }
  }

  // 3) 복원 성곽 날개 (석축 측면에서 이어지는 낮은 성벽 + 여장)
  for (const wg of o.wings) {
    const cx = wg.dir * (hw + wg.len * 0.5 - 0.2);
    box('stone', cx, -2.0, -0.8, wg.len, top + 0.4, 6.0, 0xc5bdae);
    box('stone', cx, top - 1.6, 1.85, wg.len, 0.65, 0.7, 0xdcd5c9);
    for (let k = 0.9; k < wg.len - 0.5; k += 2.8) {
      box('stone', wg.dir * (hw + k), top - 0.95, 1.85, 1.6, 0.55, 0.65, 0xe4ddd0);
    }
  }

  // 4) 반원 옹성 (정면 바깥, 북측 보행 개구부)
  if (o.ongseong) {
    const og = o.ongseong;
    const [ox, oz] = P(0, hd);
    A.splitArcWall('stone', ox, -2.5, oz, og.r, og.r, og.r - 0.25, og.r - 0.25, og.h + 2.5, og.a0, og.a1, og.segs, og.thick, ry, o.stoneHex);
    A.splitArcWall('stone', ox, og.h, oz, og.r - 0.25, og.r - 0.25, og.r - 0.25, og.r - 0.25, 0.75, og.a0, og.a1, og.segs, 0.85, ry, 0xdcd5c9);
  }

  // 5) 1층 문루 — 어두운 목조 판문 코어 + 창방 + 주홍 원형 열주
  const L1 = o.l1;
  // 석축 상단에서 열주 밑면까지 이어지는 문루 바닥.
  box('stone', 0, top, 0, L1.w + 0.9, L1.y - top, L1.d + 1.6, o.stoneHex);
  box('dark', 0, L1.y, 0, L1.w, L1.h, L1.d, 0x261a16);
  box('heritage', 0, L1.y, 0, L1.w + 0.6, 0.45, L1.d + 0.4, 0x8f2d22);
  const sp1 = L1.w / (L1.cols - 1);
  for (let i = 0; i < L1.cols; i++) {
    const lx = -L1.w * 0.5 + i * sp1;
    col(lx, L1.y, L1.d * 0.5 + 0.35, 0.40, L1.h);
    col(lx, L1.y, -L1.d * 0.5 - 0.35, 0.40, L1.h);
  }
  box('glow', 0, L1.y + L1.h - 0.25, L1.d * 0.5 + 0.95, L1.w + 2, 0.22, 0.22, 0xffd28a);
  box('glow', 0, L1.y + L1.h - 0.25, -L1.d * 0.5 - 0.95, L1.w + 2, 0.22, 0.22, 0xffd28a);
  A.koreanRoof(0, o.roof1.y, 0, o.roof1.w, o.roof1.d, o.roof1.h, ry, 0x343a41, 0x255a45, 0x4f5761);

  // 6) 2층 문루 + 세로 현판 + 상층 우진각 지붕
  const L2 = o.l2;
  box('dark', 0, L2.y, 0, L2.w, L2.h, L2.d, 0x261a16);
  const sp2 = L2.w / (L2.cols - 1);
  for (let i = 0; i < L2.cols; i++) {
    const lx = -L2.w * 0.5 + i * sp2;
    col(lx, L2.y, L2.d * 0.5 + 0.3, 0.34, L2.h);
    col(lx, L2.y, -L2.d * 0.5 - 0.3, 0.34, L2.h);
  }
  box('heritage', 0, L2.y + 0.25, L2.d * 0.5 + 0.55, 1.75, 2.45, 0.2, 0x5a3a22); // 현판 테두리
  box('accent', 0, L2.y + 0.4, L2.d * 0.5 + 0.68, 1.3, 2.1, 0.12, 0x1f1b18);     // 현판 바탕(먹색)
  box('glow', 0, L2.y + L2.h - 0.2, L2.d * 0.5 + 0.8, L2.w + 1.5, 0.2, 0.2, 0xffd28a);
  box('glow', 0, L2.y + L2.h - 0.2, -L2.d * 0.5 - 0.8, L2.w + 1.5, 0.2, 0.2, 0xffd28a);
  A.koreanRoof(0, o.roof2.y, 0, o.roof2.w, o.roof2.d, o.roof2.h, ry, 0x30353c, 0x255a45, 0x4f5761);
}

// ── A02 독립문 (서대문구 현저동 · 1897 화강석 개선문) ───────────────────────
// 화강석 기단 + 단일 보행 통과 홍예문(이맛돌) + 모서리 우석 + 돌림띠 코니스 + 상부 아틱(현판·태극 문양) + 난간
// + 영은문 주초 2기 + 독립공원 박석 광장 + 야간 투광/홍예 조명. stone/accent/dark/glow 4버킷만 사용(+4 calls).
// 치수(높이 14.28m · 폭 11.48m 공개 제원)는 근사치이며 실측 3D 스캔이 아님(approxDims).
// 중심·방위·영은문 주초 위치는 OSM 청크 c_-4_-2 건물 외곽(#330 독립문 16.1×7.7m 기단 포함, #331·#332 주초 원형 Ø1.8m)에서 산출.
const DOKRIPMUN_SPEC = {
  ry: 0.691, // OSM 외곽 단변 방위: 로컬 +Z(정면) = 남동(영은문 주초 방향), 로컬 +X = 동북동
  W: 11.5, D: 6.1, passW: 3.6, passH: 7.2,
  plinthW: 16.0, plinthD: 7.6, // OSM 외곽과 정합하는 저층 화강석 기단 (통로 구간 제외)
  bodyTop: 10.4, corniceH: 0.6, atticH: 2.6, copingH: 0.68, // 10.4 + 0.6 + 2.6 + 0.68 = 14.28m
  stoneHex: 0xd6d0c4,
  pillars: [{ lx: -3.0, lz: 11.4 }, { lx: 4.2, lz: 11.3 }], // 영은문 주초 (OSM #331·#332 중심)
  pillarR: 0.9, pillarH: 2.8, // 높이는 근사치
};

function buildDokripmun(A) {
  const o = DOKRIPMUN_SPEC;
  const W = o.W, D = o.D, hw = W * 0.5, hd = D * 0.5, pw = o.passW, ry = o.ry;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const box = (b, lx, y, lz, w, h, d, hex) => {
    const [x, z] = P(lx, lz);
    A.box(b, x, y, z, w, h, d, ry, hex);
  };
  // 수직 파사드 원판 부채꼴 (태극 문양): 로컬 lz 평면, s=+1 전면(+Z) / -1 후면(-Z) 법선
  const vDisc = (bucket, lcx, cy, lz, r, t0, t1, segs, hex, s) => {
    const g = A.b[bucket];
    const [cr, cg, cb] = A.rgb(hex, 1.0);
    const V = (lx, y) => { const [x, z] = P(lx, lz); return [x, y, z]; };
    for (let i = 0; i < segs; i++) {
      const a0 = t0 + (t1 - t0) * (i / segs), a1 = t0 + (t1 - t0) * ((i + 1) / segs);
      g.pushTri(
        ...V(s * lcx, cy),
        ...V(s * (lcx + Math.cos(a0) * r), cy + Math.sin(a0) * r),
        ...V(s * (lcx + Math.cos(a1) * r), cy + Math.sin(a1) * r),
        cr, cg, cb,
      );
    }
  };

  // 1) 기단 둘레 장대석. 광장과 홍예 통로의 보행면은 기존 DEM을 따른다.
  const phw = o.plinthW * 0.5;
  for (const s of [-1, 1]) {
    const cx = s * (pw * 0.5 + (phw - pw * 0.5) * 0.5);
    box('stone', cx, -0.8, 0, phw - pw * 0.5, 1.15, o.plinthD, 0xc4beb2); // 통로 바닥 단차 0
  }

  // 2) 본체: 단일 반원 홍예문 석축 (-1.0m 스커트) + 이맛돌
  A.archPortalWall(0, -1.0, 0, W, o.bodyTop + 1.0, D, ry, [{ x0: -pw * 0.5, x1: pw * 0.5, h: o.passH + 1.0 }], o.stoneHex, 0x1c1915);
  // 홍예 둘레 아치석 테(전·후면 돌출 띠) + 홍예 천장 야간 조명
  for (const s of [-1, 1]) {
    box('stone', -pw * 0.5 - 0.35, 0.45, s * (hd + 0.06), 0.7, o.passH - pw * 0.5 - 0.45, 0.14, 0xe2dcd1);
    box('stone', pw * 0.5 + 0.35, 0.45, s * (hd + 0.06), 0.7, o.passH - pw * 0.5 - 0.45, 0.14, 0xe2dcd1);
  }
  box('glow', 0, o.passH - 0.35, 0, 0.2, 0.16, D - 1.0, 0xffdcaa);

  // 3) 모서리 우석(퀸) — 교대로 돌출된 화강석 블록 (전·후·측면)
  for (let y = 0.45, k = 0; y < o.bodyTop - 0.5; y += 0.95, k++) {
    const len = k % 2 ? 1.0 : 1.5;
    for (const sx of [-1, 1]) {
      box('stone', sx * (hw - len * 0.5 + 0.08), y, 0, len, 0.82, D + 0.16, 0xe0dacf);
      box('stone', sx * (hw + 0.04), y, 0, 0.16, 0.82, D - 2 * len + 0.2, 0xe0dacf);
    }
  }

  // 4) 돌림띠 코니스 (2단) + 치형 장식
  const cY = o.bodyTop;
  box('stone', 0, cY, 0, W + 0.5, o.corniceH * 0.45, D + 0.5, 0xe6e0d5);
  box('stone', 0, cY + o.corniceH * 0.45, 0, W + 0.9, o.corniceH * 0.55, D + 0.9, 0xece6db);
  for (const s of [-1, 1]) {
    for (let x = -hw + 0.4; x <= hw - 0.3; x += 0.7) {
      box('stone', x, cY - 0.32, s * (hd + 0.1), 0.32, 0.3, 0.2, 0xd2ccc0);
    }
  }

  // 5) 상부 아틱 + 현판(전면 한글 · 후면 한자, 문자 미표현) + 좌우 태극 문양
  const aY = cY + o.corniceH, aH = o.atticH;
  box('stone', 0, aY, 0, W - 0.3, aH, D - 0.3, 0xd9d3c7);
  const pz = hd - 0.15;
  for (const s of [-1, 1]) {
    box('stone', 0, aY + 0.45, s * (pz + 0.06), 4.6, 1.6, 0.12, 0xe8e2d7);   // 현판 테두리
    box('accent', 0, aY + 0.6, s * (pz + 0.12), 4.1, 1.3, 0.06, 0x8c877e);  // 현판 바탕(음각 석재 톤)
    for (const side of [-1, 1]) {
      const lcx = side * 3.75, cyy = aY + 1.25, lz = s * (pz + 0.04);
      vDisc('accent', lcx, cyy, lz, 0.78, 0, Math.PI * 2, 16, 0xf2efe8, s);     // 흰 바탕
      vDisc('accent', lcx, cyy, lz + s * 0.02, 0.6, 0, Math.PI, 10, 0xb8322c, s);                         // 양(적)
      vDisc('accent', lcx, cyy, lz + s * 0.02, 0.6, Math.PI, Math.PI * 2, 10, 0x1f4a8f, s);               // 음(청)
      vDisc('accent', lcx - 0.3, cyy, lz + s * 0.04, 0.3, Math.PI, Math.PI * 2, 6, 0xb8322c, s);          // 태극 곡선
      vDisc('accent', lcx + 0.3, cyy, lz + s * 0.04, 0.3, 0, Math.PI, 6, 0x1f4a8f, s);
    }
  }

  // 6) 정상 갓돌 + 석조 난간 (동자주)
  const tY = aY + aH;
  box('stone', 0, tY, 0, W + 0.2, o.copingH * 0.5, D + 0.2, 0xe6e0d5);
  for (const s of [-1, 1]) {
    for (let x = -hw + 0.6; x <= hw - 0.5; x += 1.25) {
      box('stone', x, tY + o.copingH * 0.5, s * (hd - 0.2), 0.28, o.copingH * 0.5, 0.28, 0xdcd6ca);
    }
  }

  // 7) 영은문 주초 2기 (화강석 사각 기둥 + 주두)
  for (const p of o.pillars) {
    const [px, pz] = P(p.lx, p.lz), r = o.pillarR;
    A.frustum('stone', px, -0.5, pz, r + 0.25, r + 0.25, r + 0.25, r + 0.25, 0.75, 10, ry, 0xc9c3b7);
    A.frustum('stone', px, 0.25, pz, r * 0.82, r * 0.82, r * 0.78, r * 0.78, o.pillarH - 0.45, 10, ry, 0xd1cbbf, 0, 0, false, false);
    A.frustum('stone', px, o.pillarH - 0.2, pz, r * 0.95, r * 0.95, r * 0.95, r * 0.95, 0.35, 10, ry, 0xe0dacf);
  }

}

// ── A03 고척스카이돔 ────────────────────────────────────────────────
// 외곽: OSM way #258637347 (ODbL, building=stadium, height=62) 34점을 면적 중심(37.498196, 126.867048) 기준 로컬 m로 변환
// 지붕 정점: OSM way #842076947 (building=roof, maxheight=67.5) 면적 중심 = 외곽 중심 대비 (−1.0, +15.9)m → 남측 편심 비대칭 돔
// 층별 높이(저층 유리 11m · 루버 벽 36m · 처마 37.6m)는 외관 비례 근사치(approxDims) — 실측은 총고 67.5m만
const GOCHEOK_SPEC = {
  apex: [-1.0, 15.9], wallK: 0.978, skirt: -9, glassTop: 11, wallTop: 36, eaveY: 37.6, top: 67.5, expo: 2.0,
};

function buildGocheokDome(A) {
  const o = GOCHEOK_SPEC, P0 = GOCHEOK_DOME_OUTLINE;
  const P = k => LandmarkAssembler.orientPoly(P0, k);
  const [ax, az] = o.apex;
  const wall = P(o.wallK);
  // 1) 화강석 기단 + 보행 단차 (DEM 요철 대비 -9m 스커트, 상면 +1.0m)
  A.polyPrism('stone', P(GOCHEOK_DOME_PLINTH_SCALE), o.skirt, 1.0 - o.skirt, 0xb9bdc1);
  // 2) 저층 로비 유리 커튼월 + 상부 은회색 외벽
  A.polyPrism('glass', wall, 1.0, o.glassTop - 1.0, 0x9fb6c8, false);
  A.polyPrism('accent', wall, o.glassTop, o.wallTop - o.glassTop, 0xc6ccd3, false);
  // 3) 야간 LED 띠 (저층 상단 · 처마 하단)
  const led = P(o.wallK + 0.0005);
  A.polyPrism('glow', led, o.glassTop + 0.35, 0.45, 0x7fd4ff, false);
  A.polyPrism('glow', led, o.wallTop - 1.0, 0.8, 0xbfe6ff, false);
  // 4) 외벽 수직 루버 핀 (~3m 간격, 벽면과 접하는 1.4m 깊이 · metal 버킷 병합)
  for (let i = 0; i < wall.length; i++) {
    const a = wall[i], b = wall[(i + 1) % wall.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], len = Math.hypot(ex, ez);
    const cnt = Math.max(1, Math.round(len / 3.0)), ry = Math.atan2(-ez / len, ex / len);
    for (let k = 0; k < cnt; k++) {
      const t = (k + 0.5) / cnt;
      A.box('metal', a[0] + ex * t, o.glassTop + 1.2, a[1] + ez * t, 0.32, o.wallTop - o.glassTop - 2.6, 1.4, ry, 0xdfe4ea);
    }
  }
  // 5) 처마 페시아 + 은빛 비대칭 타원 돔 지붕 (편심 정점 → 총고 67.5m)
  const H = o.top - o.eaveY;
  const roofRings = 10;
  A.polyPrism('metal', wall, o.wallTop, o.eaveY - o.wallTop, 0xaab3bd, false);
  A.polyDome('metal', wall, o.eaveY, H, ax, az, roofRings, 0xc3cbd4, 0xeef2f6, o.expo);
  // 6) 지붕 방사형 구조 리브 (외곽 2정점마다 1개 · 정점 수렴)
  let outer = A.domeRing(wall, ax, az, 1, o.eaveY, H, o.expo);
  for (let k = 1; k <= 8; k++) {
    const inner = A.domeRing(wall, ax, az, 1 - k / roofRings, o.eaveY, H, o.expo);
    for (let i = 0; i < wall.length; i += 2) {
      const a = outer[i], b = inner[i];
      A.beam('metal', a[0], a[1] + 0.2, a[2], b[0], b[1] + 0.2, b[2], 0.55, 0x8e99a6);
    }
    outer = inner;
  }
  // 7) 지붕 크라운 야간 LED 링. 0.4~0.5 구간의 실제 메시 표면에서 보간한다.
  {
    const g = A.b.glow, [r, gr, bl] = A.rgb(0xd8f0ff, 1.0);
    const r1 = A.domeRing(wall, ax, az, 0.40, o.eaveY + 0.03, H, o.expo);
    const r05 = A.domeRing(wall, ax, az, 0.50, o.eaveY + 0.03, H, o.expo);
    const r0 = r1.map((p, i) => p.map((v, axis) => v + (r05[i][axis] - v) * 0.3));
    for (let i = 0; i < wall.length; i++) {
      const j = (i + 1) % wall.length;
      g.pushQuad(...r0[i], ...r0[j], ...r1[j], ...r1[i], r, gr, bl);
    }
  }
}

// ── A04 올림픽공원 세계평화의문 (송파구 방이동 · 김중업 설계 1988 · 구조물 높이 24.111m) ──────────
// 외곽: 청크 c_24_10 건물 #17(V-World/OSM 기반 27점, h14) = 62.0 × 37.5m 띠형 매스. 양끝 오목 날개 끝단 + 양면 중앙
// 8m 통로 홈(OSM footway tunnel=building_passage #1218809815·#1218809816과 정합). 면적 중심(37.518302, 127.115351),
// 장축 방위 ry=−1.2235(로컬 +X = 남남동 날개, 로컬 +Z = 서남서 몽촌토성역 진입축, 평화의광장 OSM #473971980 축과 0.4° 이내).
// 4층 노출콘크리트 본체 + 중앙 보행 통과 홍예형 통로(사신도 천장) + 양날개 외향 상승 경사 지붕(날개 밑면 단청 사신도
// 주작·현무) + 서측 진입 광장 평화의 성화대. 본체 높이·날개 곡률·성화대 위치·단청 배색은 외관 비례 근사치(approxDims).
const PEACE_GATE_SPEC = {
  ry: -1.2235,
  halfL: 31.0, halfD: 18.7, tipIn: 22.0, // 본체 외곽: 날개 끝 오목 곡선 x = tipIn + (halfL − tipIn)(lz/halfD)²
  passHW: 4.2, passD: 11.1,               // 중앙 통로 반폭 · 덮인 통로 반길이(|lz| > passD는 양면 진입 홈)
  skirt: -4.8, bodyTop: 10.5,             // 서측 DEM −3.5m 경사를 덮는 화강석 기단 스커트
  passCeil: 11.4,
  wing: { xIn: 4.7, tipIn: 23.0, tipOut: 32.5, hd: 21.2, yIn: 14.2, yTip: 23.2, curl: 0.9, thIn: 1.25, thTip: 0.42 }, // 날개 끝 23.2 + 반곡 0.9 ≈ 24.1m
  flame: { lz: 30.0, y0: -3.55 },         // 성화대: 진입축 서측 30m, 기준 DEM(19.05) 대비 HDEM 15.50 → −3.55m
};

function peaceGateBlockPts(s, inset = 0) {
  const o = PEACE_GATE_SPEC, hd = o.halfD - inset, x0 = o.passHW + inset;
  const pts = [[s * x0, -hd]];
  for (let k = 0; k <= 8; k++) {
    const lz = -hd + (2 * hd * k) / 8;
    pts.push([s * (o.tipIn + (o.halfL - o.tipIn) * (lz / o.halfD) ** 2 - inset), lz]);
  }
  pts.push([s * x0, hd]);
  return pts;
}

function buildPeaceGate(A) {
  const o = PEACE_GATE_SPEC, ry = o.ry, W = o.wing;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const V = (lx, y, lz) => { const [x, z] = P(lx, lz); return [x, y, z]; };
  const D = (lx, lz) => { const [x, z] = P(lx, lz); return [x, 0, z]; };
  const UP = [0, 1, 0], DOWN = [0, -1, 0];
  const box = (b, lx, y, lz, w, h, d, hex) => { const [x, z] = P(lx, lz); A.box(b, x, y, z, w, h, d, ry, hex); };
  // 법선이 ref 방향을 향하도록 감기 순서를 자동 보정하는 사각면
  const quad = (bucket, a, b, c, d, ref, hex, shade = 1) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const [r, g, bl] = A.rgb(hex, shade);
    const uM = Math.hypot(ux, uy, uz) / UV_METRIC;
    const vM = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
    if (nx * ref[0] + ny * ref[1] + nz * ref[2] >= 0) A.b[bucket].pushQuad(...a, ...b, ...c, ...d, r, g, bl, uM, vM);
    else A.b[bucket].pushQuad(...d, ...c, ...b, ...a, r, g, bl, uM, vM);
  };
  // 로컬 다각형 직립 압출 (팬 중심 fx,fz · 선택적 상·하단 캡)
  const prism = (bucket, pts, fx, fz, y0, h, hex, capTop = true, capBot = false) => {
    const R = LandmarkAssembler.orientPoly(pts);
    const g = A.b[bucket], n = R.length, y1 = y0 + h;
    const c = P(fx, fz);
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n];
      const pa = P(a[0], a[1]), pb = P(b[0], b[1]);
      const sh = 0.86 + 0.14 * Math.abs(Math.cos(Math.atan2(pb[1] - pa[1], pb[0] - pa[0])));
      const [r, gg, bl] = A.rgb(hex, sh);
      g.pushQuad(pa[0], y0, pa[1], pb[0], y0, pb[1], pb[0], y1, pb[1], pa[0], y1, pa[1], r, gg, bl,
        Math.hypot(b[0] - a[0], b[1] - a[1]) / UV_METRIC, h / UV_METRIC);
      if (capTop) {
        const [rT, gT, bT] = A.rgb(hex, 1.04);
        g.pushTri(c[0], y1, c[1], pa[0], y1, pa[1], pb[0], y1, pb[1], rT, gT, bT,
          0, 0, (a[0] - fx) / UV_METRIC, (a[1] - fz) / UV_METRIC, (b[0] - fx) / UV_METRIC, (b[1] - fz) / UV_METRIC);
      }
      if (capBot) {
        const [rB, gB, bB] = A.rgb(hex, 0.72);
        g.pushTri(c[0], y0, c[1], pb[0], y0, pb[1], pa[0], y0, pa[1], rB, gB, bB,
          0, 0, (b[0] - fx) / UV_METRIC, (b[1] - fz) / UV_METRIC, (a[0] - fx) / UV_METRIC, (a[1] - fz) / UV_METRIC);
      }
    }
  };
  const tipX = lz => o.tipIn + (o.halfL - o.tipIn) * (lz / o.halfD) ** 2;

  // 날개 곡면 파라미터: u 0(통로 측)→1(날개 끝), v −1(동측 면)→+1(서측 면)
  const wTip = v => W.tipIn + (W.tipOut - W.tipIn) * v * v;
  const wX = (u, v) => W.xIn + (wTip(v) - W.xIn) * u;
  const wTop = (u, v) => W.yIn + (W.yTip - W.yIn) * Math.pow(u, 1.15) + W.curl * Math.pow(Math.abs(v), 3) * (0.35 + 0.65 * u);
  const wTh = (u, v) => (W.thIn + (W.thTip - W.thIn) * u) * (1 - 0.45 * v ** 4);
  const wBottomAt = (lx, lz) => {
    const v = Math.max(-1, Math.min(1, lz / W.hd));
    const u = Math.max(0, Math.min(1, (Math.abs(lx) - W.xIn) / (wTip(v) - W.xIn)));
    return wTop(u, v) - wTh(u, v);
  };

  // 1) 본체 2동 (양 날개 아래 4층 매스, 오목 날개 끝 외곽)
  for (const s of [-1, 1]) {
    const fx = s * 13;
    prism('stone', peaceGateBlockPts(s, -0.35), fx, 0, o.skirt, 0.6 - o.skirt, 0xbdb5a7);            // 화강석 기단
    prism('dark', peaceGateBlockPts(s, 1.3), fx, 0, 0.6, 3.7, 0x1d2329, false);                     // 1층 후퇴 유리 로비
    prism('stone', peaceGateBlockPts(s, 0), fx, 0, 4.3, o.bodyTop - 4.3, 0xe2dccf, true, true);     // 2~4층 노출콘크리트 (캔틸레버 하부 소핏)
    prism('accent', peaceGateBlockPts(s, -0.18), fx, 0, 4.3, 0.28, 0xcfc8ba, false);                 // 층 돌림띠
    prism('accent', peaceGateBlockPts(s, -0.18), fx, 0, 7.4, 0.28, 0xcfc8ba, false);
    prism('stone', peaceGateBlockPts(s, -0.4), fx, 0, o.bodyTop, 0.65, 0xeee9df, true, true);       // 상부 코니스
    // 1층 열주 (전·후면 + 오목 끝단)
    for (const f of [-1, 1]) {
      for (let lx = 6.8; lx <= 28.5; lx += 3.6) box('stone', s * lx, 0.6, f * (o.halfD - 0.5), 0.9, 3.7, 0.9, 0xe8e3d8);
    }
    for (const lz of [-13, -6.5, 0, 6.5, 13]) box('stone', s * (tipX(lz) - 0.5), 0.6, lz, 0.9, 3.7, 0.9, 0xe8e3d8);
    // 통로 내벽 화강석 징두리
    box('accent', s * (o.passHW - 0.06), -0.6, 0, 0.12, 3.0, o.passD * 2, 0x9c9488);
    // 통로 문설주 파일론 (지면 → 날개 밑면) + 기초 업라이트
    for (const f of [-1, 1]) {
      const lz = f * (o.halfD - 0.9);
      const topY = wBottomAt(s * 5.25, lz) + 0.05;
      box('stone', s * 5.25, o.skirt, lz, 2.1, topY - o.skirt, 1.8, 0xe9e4d9);
      box('glow', s * 5.25, 0.6, f * (o.halfD + 0.2), 1.4, 0.16, 0.24, 0xffe2b0);
      box('glow', s * 17.5, o.bodyTop - 0.28, f * (o.halfD + 0.06), 22, 0.18, 0.12, 0xffdcaa); // 코니스 하부 라인 조명
    }
    // 본체 지붕 → 날개 밑면 경사 받침 기둥 (3열 × 4행)
    for (const lx of [10, 15.5, 20.5]) {
      for (const lz of [-13.5, -5, 5, 13.5]) {
        const [x, z] = P(s * lx, lz);
        const y0 = o.bodyTop + 0.65, y1 = wBottomAt(lx, lz) + 0.04;
        A.frustum('stone', x, y0, z, 0.55, 0.55, 0.4, 0.4, y1 - y0, 4, ry + Math.PI / 4, 0xe4dfd4, 0, 0, false, false);
      }
    }
  }

  // 2) 중앙 보행 통과 통로: 천장 슬래브 + 사신도(동 청룡 · 서 백호) 천장화 + 상부 크라운 + 양면 현판
  box('stone', 0, o.passCeil, 0, o.passHW * 2 + 0.2, 1.6, o.passD * 2, 0xe6e1d6);
  {
    const NX = 4, NZ = 10, hw = o.passHW, y = o.passCeil - 0.02;
    for (let ix = 0; ix < NX; ix++) {
      for (let iz = 0; iz < NZ; iz++) {
        const x0 = -hw + (2 * hw * ix) / NX, x1 = -hw + (2 * hw * (ix + 1)) / NX;
        const z0 = -o.passD + (2 * o.passD * iz) / NZ, z1 = -o.passD + (2 * o.passD * (iz + 1)) / NZ;
        const border = ix === 0 || ix === NX - 1 || iz === 0 || iz === NZ - 1;
        const east = iz < NZ / 2, k = (ix + iz) % 3;
        const hex = border ? ((ix + iz) % 2 ? 0x2c6e58 : 0xa3312a)
          : east ? (k === 0 ? 0x2f8a6a : k === 1 ? 0x2a5f8f : 0xd9a33a)   // 청룡: 청록·군청·금
            : (k === 0 ? 0xe8e4da : k === 1 ? 0x4a4f5a : 0xcfc6b2);       // 백호: 백·먹·담황
        quad('heritage', V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), DOWN, hex, 1.3);
      }
    }
  }
  box('glow', -2.6, o.passCeil - 0.16, 0, 0.25, 0.14, o.passD * 2 - 1.2, 0xffe6bd);
  box('glow', 2.6, o.passCeil - 0.16, 0, 0.25, 0.14, o.passD * 2 - 1.2, 0xffe6bd);
  box('stone', 0, o.passCeil + 1.6, 0, W.xIn * 2, 1.4, o.passD * 2 + 1.0, 0xece7dc);
  for (const f of [-1, 1]) {
    box('heritage', 0, o.passCeil + 0.15, f * (o.passD + 0.07), 5.6, 1.3, 0.14, 0x6b4a2a);   // 현판 테
    box('accent', 0, o.passCeil + 0.3, f * (o.passD + 0.15), 5.0, 1.0, 0.08, 0x1d2a44);      // 현판 바탕(문자 미표현)
  }

  // 3) 양날개 경사 지붕 (외향 상승 + 처마 반곡, 상면 진회색 · 밑면 단청 사신도 · 백색 처마 페시아)
  const NU = 10, NV = 12;
  const paint = (s, iu, iv) => {
    if (iv === 0 || iv === NV - 1 || iu === NU - 1) return (iu + iv) % 2 ? 0x2c6e58 : 0x2b5a96; // 뇌록·군청 테두리
    if (iv === 1 || iv === NV - 2 || iu === NU - 2) return 0xa3312a;                           // 주홍 띠
    if (iu === 0) return 0xe6dfcf;                                                              // 내측 백색 띠
    const k = (iu + Math.round(Math.abs(iv - (NV - 1) / 2))) % 3;
    return s > 0
      ? (k === 0 ? 0xd9a33a : k === 1 ? 0xc0412c : 0xe0703a)   // 남측 날개 주작: 금·주홍·등황 깃털
      : (k === 0 ? 0x2f7d74 : k === 1 ? 0x1f2a44 : 0x37476b);  // 북측 날개 현무: 청록·흑남·남청 귀갑
  };
  for (const s of [-1, 1]) {
    const T = (iu, iv) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v), v * W.hd); };
    const B = (iu, iv, dy = 0) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v) - wTh(u, v) - dy, v * W.hd); };
    for (let iu = 0; iu < NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        quad('stone', T(iu, iv), T(iu + 1, iv), T(iu + 1, iv + 1), T(iu, iv + 1), UP, 0x5a6068, 0.94 + 0.08 * (iu / NU));
        quad('heritage', B(iu, iv), B(iu + 1, iv), B(iu + 1, iv + 1), B(iu, iv + 1), DOWN, paint(s, iu, iv), 1.4); // 그늘진 처마 밑 단청 가독성 보정
      }
      // 전·후면 처마 페시아 + 야간 처마 라인 조명
      quad('accent', T(iu, 0), T(iu + 1, 0), B(iu + 1, 0), B(iu, 0), D(0, -1), 0xebe6dc);
      quad('accent', T(iu, NV), T(iu + 1, NV), B(iu + 1, NV), B(iu, NV), D(0, 1), 0xebe6dc);
      A.beam('glow', ...B(iu, 0, 0.08), ...B(iu + 1, 0, 0.08), 0.07, 0xffd9a0);
      A.beam('glow', ...B(iu, NV, 0.08), ...B(iu + 1, NV, 0.08), 0.07, 0xffd9a0);
    }
    for (let iv = 0; iv < NV; iv++) {
      quad('accent', T(NU, iv), T(NU, iv + 1), B(NU, iv + 1), B(NU, iv), D(s, 0), 0xebe6dc);   // 날개 끝 페시아
      quad('stone', T(0, iv), T(0, iv + 1), B(0, iv + 1), B(0, iv), D(-s, 0), 0xd8d2c6);       // 통로 측 단면
      A.beam('glow', ...B(NU, iv, 0.08), ...B(NU, iv + 1, 0.08), 0.07, 0xffd9a0);
    }
  }

  // 4) 평화의 성화대 (서측 진입축 · 화강석 2단 기단 + 석주 + 청동 성화반 + 야간 발광 불꽃)
  {
    const f = o.flame, y0 = f.y0;
    box('stone', 0, y0 - 0.9, f.lz, 6.2, 1.25, 6.2, 0xc4bdb0);
    box('stone', 0, y0 + 0.35, f.lz, 4.6, 0.5, 4.6, 0xd2ccc0);
    box('accent', 0, y0 + 0.9, f.lz + 2.34, 1.5, 0.75, 0.08, 0x7a6440);                      // 서울 평화 선언 동판(문자 미표현)
    const [x, z] = P(0, f.lz);
    A.frustum('stone', x, y0 + 0.85, z, 0.95, 0.95, 0.72, 0.72, 3.1, 8, ry, 0xe0dacf);
    A.frustum('accent', x, y0 + 3.95, z, 0.72, 0.72, 1.65, 1.65, 0.85, 14, ry, 0x8a6a3c, 0, 0, false, true); // 청동 성화반
    A.frustum('dark', x, y0 + 4.6, z, 1.5, 1.5, 1.5, 1.5, 0.1, 14, ry, 0x1a1512);             // 성화반 내부
    A.frustum('heritage', x, y0 + 4.7, z, 1.05, 1.05, 0.12, 0.12, 2.1, 9, ry, 0xff8a24, 0, 0, false, false);   // 외염(등황, 난색 발광 버킷)
    A.frustum('glow', x, y0 + 4.7, z, 0.62, 0.62, 0.04, 0.04, 3.0, 7, ry + 0.4, 0xffd36a, 0, 0, false, false);    // 백열 내염 코어
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      A.frustum('heritage', x + Math.cos(a) * 0.55, y0 + 4.7, z + Math.sin(a) * 0.55, 0.36, 0.36, 0.03, 0.03, 1.5 + 0.35 * k, 6, ry, 0xffa030, 0, 0, false, false);
    }
    for (const [lx, lz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) {
      box('glow', lx, y0 + 0.85, f.lz + lz, 0.3, 0.12, 0.3, 0xffe2b0);                      // 기단 업라이트
    }
  }
}

// ── A10 공원 진입 상징 조형 공용 헬퍼 ─────────────────────────────────────
// 원하는 법선 n 방향으로 정점 순서를 자동 정렬하는 사각형 (pushTri 권선 = 법선)
function orientedQuad(g, a, b, c, d, n, r, gr, bl, u = 0, v = 0) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) g.pushQuad(...a, ...b, ...c, ...d, r, gr, bl, u, v);
  else g.pushQuad(...b, ...a, ...d, ...c, r, gr, bl, u, v);
}
// 불규칙 로컬 지반 격자(xs × zs, 행 = z) 쌍선형 보간
function gridGround(xs, zs, H) {
  const seek = (arr, v) => {
    let i = 0;
    while (i < arr.length - 2 && v > arr[i + 1]) i++;
    return [i, Math.max(0, Math.min(1, (v - arr[i]) / (arr[i + 1] - arr[i])))];
  };
  return (x, z) => {
    const [i, fx] = seek(xs, x), [j, fz] = seek(zs, z);
    const a = H[j][i] + (H[j][i + 1] - H[j][i]) * fx;
    const b = H[j + 1][i] + (H[j + 1][i + 1] - H[j + 1][i]) * fx;
    return a + (b - a) * fz;
  };
}

// ── A10-1 서울어린이대공원 정문 아치 (광진구 능동 · 능동로 면) ──────────────────
// 위치·방위: OSM way #416764452 (ODbL, name=정문, 16.2×30.8m) 면적 중심 37.549394, 127.076324 — 큐 좌표(37.54994, 127.07855)는
// 공원 내부(꿈마루 부근)로 OSM 정문과 약 205m 떨어져 있어 실측 외곽을 우선. 장축(로컬 X) = 능동로 평행, 로컬 +Z = 능동로(서남서) 정면.
// 형태(쌍 포물선 강관 아치 24.4m 스팬·크라운 13m, 현수 막구조 캐노피, 개찰구·매표 키오스크, 원색 원판 장식)는 공원 진입 상징을
// 표현한 절차적 추정 조형(approxDims) — 실측 입면·높이 자료가 없어 상호·문자·로고는 표현하지 않음.
// 지반: HDEM 로컬 격자(장축 -18~+18m · 깊이 -12~+12m) 샘플 — 북측(+X)이 최대 +2.0m 높은 경사라 포장·기단은 지반 추종, 아치는 수평 기준.
const CGP_GATE_SPEC = {
  ry: -2.0243,
  hw: 15.4, hd: 8.1,
  footX: 12.2, crown: 13.0, ribZ: 1.6,
  gx: [-18, -15.4, -7.7, 0, 7.7, 15.4, 18],
  gz: [-12, -8.1, 0, 8.1, 12],
  gH: [
    [-0.97, -0.78, -0.53, -0.10, 0.47, 1.80, 1.93],
    [-1.24, -1.06, -0.58, -0.17, 0.46, 1.23, 1.08],
    [-1.32, -1.13, -0.64, 0.00, 1.04, 1.43, 0.73],
    [-1.13, -0.98, -0.41, 0.33, 1.10, 0.21, -0.36],
    [-0.97, -0.85, -0.29, 0.49, 1.45, 0.11, -0.33],
  ],
  pedestal: { w: 2.4, d: 3.8, top: 2.3 },
  planter: { x0: 13.6, x1: 15.4, d: 10.0, h: 0.95 },
  kiosk: { x: 8.6, z: -4.8, w: 2.2, d: 1.7, h: 2.7 },
  turnstileZ: -4.8, turnstileX: [2.2, 3.7, 5.2, 6.6],
};

function buildCgpGate(A) {
  const o = CGP_GATE_SPEC, ry = o.ry;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const ground = gridGround(o.gx, o.gz, o.gH);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const V = (lx, y, lz) => { const [x, z] = P(lx, lz); return [x, y, z]; };
  const box = (b, lx, y, lz, w, h, d, hex) => { const [x, z] = P(lx, lz); A.box(b, x, y, z, w, h, d, ry, hex); };
  const minGround = (lx, lz, w, d) => Math.min(
    ground(lx - w / 2, lz - d / 2), ground(lx + w / 2, lz - d / 2), ground(lx + w / 2, lz + d / 2), ground(lx - w / 2, lz + d / 2));
  const fwd = [sn, 0, cs]; // 로컬 +Z(능동로 정면) 세계 법선
  // 로컬 XY 평면(lz 고정) 원판 — f=+1 정면 / -1 후면 법선
  const vDisc = (bucket, lx, cy, lz, r, hex, f) => {
    const g = A.b[bucket], [cr, cg, cb] = A.rgb(hex, 1.0), n = [fwd[0] * f, 0, fwd[2] * f];
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
      const p0 = V(lx, cy, lz), p1 = V(lx + Math.cos(a0) * r, cy + Math.sin(a0) * r, lz), p2 = V(lx + Math.cos(a1) * r, cy + Math.sin(a1) * r, lz);
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      if ((uy * vz - uz * vy) * n[0] + (ux * vy - uy * vx) * n[2] >= 0) g.pushTri(...p0, ...p1, ...p2, cr, cg, cb);
      else g.pushTri(...p0, ...p2, ...p1, cr, cg, cb);
    }
  };

  // 1) 지반 추종 화강석 판석 포장 (8×4 판, 미세 톤 교차) — 아래 1m 스커트로 경사 틈 차단
  {
    const g = A.b.stone, NX = 8, NZ = 4;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const x0 = -o.hw + (2 * o.hw) * i / NX, x1 = -o.hw + (2 * o.hw) * (i + 1) / NX;
      const z0 = -o.hd + (2 * o.hd) * j / NZ, z1 = -o.hd + (2 * o.hd) * (j + 1) / NZ;
      const [r, gr, bl] = A.rgb((i + j) % 2 ? 0xbdb7ad : 0xc9c3b9, 1.0);
      orientedQuad(g, V(x0, ground(x0, z0) + 0.06, z0), V(x1, ground(x1, z0) + 0.06, z0),
        V(x1, ground(x1, z1) + 0.06, z1), V(x0, ground(x0, z1) + 0.06, z1), [0, 1, 0], r, gr, bl, 0.64, 0.68);
    }
    // 정면(+Z) 장대석 경계석 띠
    for (let i = 0; i < NX; i++) {
      const x0 = -o.hw + (2 * o.hw) * i / NX, x1 = -o.hw + (2 * o.hw) * (i + 1) / NX, xm = (x0 + x1) / 2;
      box('stone', xm, ground(xm, o.hd) - 0.9, o.hd - 0.2, x1 - x0, 1.05, 0.4, 0xa9a397);
    }
  }

  // 2) 아치 기초 받침대 (화강석 + 원색 띠 4단)
  const pd = o.pedestal;
  const bands = [0xe2483d, 0xf2b632, 0x3aa655, 0x2f7fc1];
  for (const s of [-1, 1]) {
    const lx = s * o.footX, gMin = minGround(lx, 0, pd.w, pd.d) - 1.0;
    box('stone', lx, gMin, 0, pd.w, pd.top - gMin, pd.d, 0xd6d0c4);
    box('stone', lx, pd.top, 0, pd.w + 0.3, 0.22, pd.d + 0.3, 0xe6e0d5);
    bands.forEach((hex, k) => box('accent', lx, pd.top - 0.32 - k * 0.2, 0, pd.w + 0.06, 0.12, pd.d + 0.06, hex));
  }

  // 3) 쌍 포물선 강관 아치 (y = crown·(1 − (x/footX)²), 받침대 상단 아래로 0.4m 매입) + 하부 LED 띠 + 사다리 연결재
  const k = o.crown / (o.footX * o.footX);
  const archY = x => o.crown - k * x * x;
  const SEG = 24, x0a = -Math.sqrt((o.crown - pd.top + 0.4) / k);
  const pts = [];
  for (let i = 0; i <= SEG; i++) { const x = x0a + (-2 * x0a) * (i / SEG); pts.push([x, archY(x)]); }
  for (const zr of [-o.ribZ, o.ribZ]) {
    for (let i = 0; i < SEG; i++) {
      const [xa, ya] = pts[i], [xb, yb] = pts[i + 1];
      const t = Math.abs((xa + xb) / 2) / -x0a, th = 0.32 + 0.16 * t; // 크라운 0.32 → 기초 0.48 테이퍼
      A.beam('metal', ...V(xa, ya, zr), ...V(xb, yb, zr), th, 0xeef1f4);
      A.beam('glow', ...V(xa, ya - th * 0.95, zr), ...V(xb, yb - th * 0.95, zr), 0.05, 0xfff1d6);
    }
  }
  for (let i = 2; i < SEG - 1; i += 2) {
    const [x, y] = pts[i];
    A.beam('metal', ...V(x, y, -o.ribZ), ...V(x, y, o.ribZ), 0.12, 0xdfe3e8);
  }

  // 4) 크라운 이름판 상자 (리브 사이, 원색 테두리 · 문자 미표현) + 야간 상하 발광 테
  // (리브 하단과 0.1m 이상 이격: 폭 7.0m 모서리 x=±3.5에서 리브 하단 11.6m > 이름판 상단 11.5m)
  const pY = archY(0) - 2.7;
  box('accent', 0, pY, 0, 7.0, 1.2, o.ribZ * 2 - 0.5, 0x1f6fb8);
  box('accent', 0, pY + 0.15, 0, 6.4, 0.9, o.ribZ * 2 - 0.42, 0xf6f3ea);
  box('glow', 0, pY - 0.07, 0, 7.1, 0.08, o.ribZ * 2 - 0.45, 0xffe2a8);
  box('glow', 0, pY + 1.17, 0, 7.1, 0.08, o.ribZ * 2 - 0.45, 0xffe2a8);
  for (const s of [-1, 1]) A.beam('metal', ...V(s * 3.0, pY + 1.2, 0), ...V(s * 3.0, archY(s * 3.0) - 0.3, 0), 0.05, 0xc8ced6);
  // 이름판 전·후면 원색 원판 4개 (어린이 공원 상징 장식, 문자·로고 대신)
  const pz = o.ribZ - 0.21 + 0.03;
  for (const f of [-1, 1]) [-2.25, -0.75, 0.75, 2.25].forEach((xx, i) => vDisc('accent', xx, pY + 0.6, f * pz, 0.3, bands[i], f));

  // 5) 현수 막구조 캐노피 (안장형 백색 막, 리브에서 행어 케이블로 매달림) + 하부 다운라이트
  const canH = (u, v) => 6.5 + 0.9 * (1 - 4 * u * u) - 0.35 * (4 * v * v);
  const CW = 14, CD = 9.2; // x=±7 에서 리브(8.7m)와 2.2m 이격
  A.curvedShell('accent', 0, 0, 0, CW, CD, 0.16, 10, 6, ry, canH, 0xf4f2ec);
  for (const xx of [-6, -3, 0, 3, 6]) {
    for (const s of [-1, 1]) {
      const yC = canH(xx / CW, s * 0.5) - 0.02;
      A.beam('metal', ...V(xx, archY(xx) - 0.3, s * o.ribZ), ...V(xx, yC, s * CD / 2), 0.035, 0x9aa3ad);
    }
  }
  for (const xx of [-5, -1.7, 1.7, 5]) for (const zz of [-2.4, 2.4]) {
    box('glow', xx, canH(xx / CW, zz / CD) - 0.3, zz, 0.42, 0.1, 0.42, 0xfff0d0);
  }

  // 6) 개찰구(중앙 4.4m 유모차·휠체어 개방) + 매표 키오스크 2동 (유리 + 원색 지붕판)
  for (const s of [-1, 1]) {
    for (const tx of o.turnstileX) {
      const lx = s * tx, gy = ground(lx, o.turnstileZ);
      box('metal', lx, gy, o.turnstileZ, 0.32, 1.0, 1.1, 0xb7bec6);
      box('glow', lx, gy + 1.0, o.turnstileZ + 0.4, 0.2, 0.05, 0.2, 0x9cf0a8);
    }
    const kk = o.kiosk, lx = s * kk.x, gB = minGround(lx, kk.z, kk.w, kk.d), gT = ground(lx, kk.z);
    box('stone', lx, gB - 0.6, kk.z, kk.w + 0.2, gT + 0.35 - (gB - 0.6), kk.d + 0.2, 0xcbc5bb);
    box('glass', lx, gT + 0.35, kk.z, kk.w, kk.h - 0.35, kk.d, 0x9fc0d4, 1.1, 0.9);
    box('accent', lx, gT + kk.h, kk.z, kk.w + 0.7, 0.22, kk.d + 0.7, s < 0 ? 0xf2b632 : 0x2f7fc1);
    box('glow', lx, gT + kk.h - 0.18, kk.z + kk.d / 2 + 0.36, kk.w + 0.4, 0.08, 0.04, 0xfff0d0);
  }

  // 7) 양단 화강석 화단 (상부 관목 식재 톤) + 정면 가로등 4기
  const pl = o.planter;
  for (const s of [-1, 1]) {
    const lx = s * (pl.x0 + pl.x1) / 2, w = pl.x1 - pl.x0, gB = minGround(lx, 0, w, pl.d) - 0.6, gT = ground(lx, 0);
    box('stone', lx, gB, 0, w, gT + pl.h - gB, pl.d, 0xc4beb2);
    box('dark', lx, gT + pl.h, 0, w - 0.3, 0.12, pl.d - 0.3, 0x3f5f2e);
    for (let i = 0; i < 4; i++) box('dark', lx, gT + pl.h + 0.1, -3.6 + i * 2.4, w - 0.6, 0.55 + (i % 2) * 0.2, 1.6, 0x4a7034);
  }
  for (const s of [-1, 1]) for (const lz of [o.hd - 0.8, -o.hd + 0.8]) {
    const lx = s * (o.hw - 0.7), gy = ground(lx, lz) - 0.3;
    A.frustum('metal', ...((p) => [p[0], gy, p[1]])(P(lx, lz)), 0.11, 0.11, 0.07, 0.07, 6.2, 8, ry, 0x4a5058, 0, 0, true, false);
    box('metal', lx, gy + 6.15, lz, 0.5, 0.16, 0.5, 0x4a5058);
    box('glow', lx, gy + 6.0, lz, 0.4, 0.14, 0.4, 0xffe6b8);
  }
}

// ── A10-2 서울숲 거울연못·보행교 (성동구 성수동1가 · 서울숲 남산길) ─────────────
// 보행교: OSM man_made=bridge #1079985295 (93m × 3.05m, 지반 추종 저상 데크) · #1079985291 (39m × 4.25m, 호수 목 횡단 아치교) 중심선.
// 거울연못: OSM way #154806809 "서울숲호수" (natural=water, 42점) 외곽에 정지 수면(HDEM 호수 바닥 10.6m → 수위 11.3m 추정)과
// 화강석 호안 갓돌을 배치. 수위·데크 높이·아치 라이즈·난간/가로등 간격은 추정치(approxDims). 원점 = 큐 좌표(보행교 중심선 위 0.3m).
// 지반 프로파일은 HDEM 타일을 중심선 따라 사전 샘플(중심 17.96m 기준 상대 m) — 근접 시 heightAt() 중심 동기화와 동일 원천.
const SEOUL_FOREST_SPEC = {
  b1: { a: [-53.6, 26.6], b: [39.1, -19.35], w: 3.05,
    prof: [-1.18, -0.53, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.02, 0, -0.01, -0.07, -0.19, -0.73, -1.55, -1.89, -2.09, -2.31] },
  b2: { a: [70.0, -25.3], b: [104.6, -43.1], w: 4.25, y0: -4.57, y1: -3.40, rise: 1.5, arch: 3.6, segs: 12 },
  waterY: 11.3 - 17.96, rimTop: 0.26, rimW: 0.55, floorY: -7.9,
  // 호수 외곽 earcut 3.0.2 사전 삼각분할 인덱스 40면 (문자코드 − 48 · 런타임 earcut 번들 0B)
  lakeTri: '10YVUTTSRRQPONMMLKKJIGFEEDCCBAA@??>==<;;:998765443221YWVTTRPOMKGECCA??=;6422YXWTPPOKGC??;97622XWWPKHG??9772WWKIIH??7WWI?',
  lake: [[39.6,-125.4],[32.2,-125.6],[22.7,-114.7],[18.0,-97.7],[15.2,-86.8],[31.7,-67.0],[47.4,-61.8],[60.6,-47.2],[66.3,-34.0],[75.8,-18.9],[76.7,-4.7],[78.6,9.4],[81.9,16.0],[91.4,16.0],[98.0,20.3],[105.6,23.1],[115.1,28.3],[124.5,31.1],[133.0,33.5],[143.4,29.2],[146.8,29.2],[149.6,23.6],[140.1,23.6],[131.6,26.0],[125.5,23.6],[120.3,14.1],[124.5,7.1],[124.5,1.9],[124.5,-8.0],[119.8,-18.9],[114.1,-27.8],[107.0,-34.9],[101.8,-45.3],[103.2,-54.7],[99.5,-66.8],[97.7,-76.4],[91.4,-86.9],[85.2,-94.4],[77.2,-97.7],[63.5,-104.3],[55.9,-110.9],[45.1,-123.3]],
};

function pointInLocalPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < xi + (xj - xi) * (z - zi) / (zj - zi)) inside = !inside;
  }
  return inside;
}

// 직선 보행교 데크 + 난간 + 가로등 (yAt(t) = 데크 상면 로컬 높이, under = 하부 노출 여부)
function buildFootbridge(A, br, segs, yAt, under, withLamps = true) {
  const [ax, az] = br.a, [bx, bz] = br.b;
  const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
  const nx = -dz, nz = dx, hw = br.w / 2;
  const at = (t, s, y) => [ax + dx * L * t + nx * s, y, az + dz * L * t + nz * s];
  const wood = A.b.accent, fas = A.b.stone, und = A.b.dark;
  const [fr, fg, fb] = A.rgb(0xb3b0a8, 1.0), [ur, ug, ub] = A.rgb(0x3a3936, 1.0);
  const PL = 4; // 세그먼트당 판재 띠 수
  for (let i = 0; i < segs * PL; i++) {
    const t0 = i / (segs * PL), t1 = (i + 1) / (segs * PL);
    const y0 = yAt(t0), y1 = yAt(t1);
    const [r, gr, bl] = A.rgb(0x8d6a48, i % 2 ? 0.9 : 1.0);
    orientedQuad(wood, at(t0, -hw, y0), at(t1, -hw, y1), at(t1, hw, y1), at(t0, hw, y0), [0, 1, 0], r, gr, bl, br.w / UV_METRIC, (L / (segs * PL)) / UV_METRIC);
    for (const s of [-1, 1]) {
      orientedQuad(fas, at(t0, s * (hw + 0.08), y0 + 0.08), at(t1, s * (hw + 0.08), y1 + 0.08), at(t1, s * (hw + 0.08), y1 - 0.62), at(t0, s * (hw + 0.08), y0 - 0.62),
        [nx * s, 0, nz * s], fr, fg, fb, (L / (segs * PL)) / UV_METRIC, 0.12);
    }
    if (under) orientedQuad(und, at(t0, -hw - 0.08, y0 - 0.62), at(t1, -hw - 0.08, y1 - 0.62), at(t1, hw + 0.08, y1 - 0.62), at(t0, hw + 0.08, y0 - 0.62), [0, -1, 0], ur, ug, ub);
  }
  // 난간: 2.3m 간격 강재 지주 + 목재 손스침 + 중간 레일 + 손스침 하부 LED 띠
  const posts = Math.max(2, Math.round(L / 2.3));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= posts; i++) {
      const t = i / posts, y = yAt(t), p = at(t, s * (hw - 0.04), y);
      A.beam('metal', p[0], y, p[2], p[0], y + 1.1, p[2], 0.045, 0x5b636c);
    }
    for (let i = 0; i < posts; i++) {
      const t0 = i / posts, t1 = (i + 1) / posts, ya = yAt(t0), yb = yAt(t1);
      A.beam('accent', ...at(t0, s * (hw - 0.04), ya + 1.12), ...at(t1, s * (hw - 0.04), yb + 1.12), 0.055, 0x7a5a3c);
      A.beam('metal', ...at(t0, s * (hw - 0.04), ya + 0.55), ...at(t1, s * (hw - 0.04), yb + 0.55), 0.02, 0x6d757e);
      A.beam('glow', ...at(t0, s * (hw - 0.1), ya + 1.04), ...at(t1, s * (hw - 0.1), yb + 1.04), 0.018, 0xfff0d2);
    }
  }
  // 가로등: ~18m 간격 좌우 교대 (주철 톤 기둥 + 등기구 발광)
  const lamps = withLamps ? Math.max(1, Math.round(L / 18)) : -1;
  for (let i = 0; i <= lamps; i++) {
    const t = Math.min(0.97, Math.max(0.03, i / lamps)), s = i % 2 ? 1 : -1, y = yAt(t), p = at(t, s * (hw + 0.25), y);
    A.frustum('metal', p[0], y - 0.3, p[2], 0.09, 0.09, 0.06, 0.06, 4.5, 8, 0, 0x3c4248, 0, 0, true, false);
    const q = at(t, s * (hw - 0.35), y + 4.15);
    A.beam('metal', p[0], y + 4.2, p[2], q[0], q[1], q[2], 0.04, 0x3c4248);
    A.box('glow', q[0], q[1] - 0.22, q[2], 0.34, 0.22, 0.34, Math.atan2(dx, dz), 0xffe2b0);
  }
  return { at, L, dx, dz, nx, nz, hw };
}

function buildSeoulForest(A) {
  const o = SEOUL_FOREST_SPEC;
  // 1) 거울연못 정지 수면 (사전 삼각분할 · glass 버킷 소등 패널 고정 UV → 하늘·수목 반사)
  {
    const g = A.b.glass, T = i => o.lake[o.lakeTri.charCodeAt(i) - 48];
    const [r, gr, bl] = A.rgb(0x48686c, 1.0), [u, v] = WATER_UV, y = o.waterY;
    for (let i = 0; i < o.lakeTri.length; i += 3) {
      let a = T(i), b = T(i + 1), c = T(i + 2);
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; // 상향 법선
      g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, u, v, u, v, u, v);
    }
  }
  // 2) 화강석 호안: 내측 벽(수면 쪽) + 갓돌 상면 + 외측 벽 — 지반이 높은 구간은 지형에 자연 매입
  {
    const g = A.b.stone, P = o.lake, top = o.waterY + o.rimTop, bot = o.floorY;
    const [ir, ig, ib] = A.rgb(0x8f8a80, 1.0), [tr, tg, tb] = A.rgb(0xcfc9bd, 1.0), [or, og, ob] = A.rgb(0xb4aea2, 1.0);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
      let nx = ez / L, nz = -ex / L;
      if (pointInLocalPoly((a[0] + b[0]) / 2 + nx * 0.2, (a[1] + b[1]) / 2 + nz * 0.2, P)) { nx = -nx; nz = -nz; } // 외향
      const w = o.rimW, uS = L / UV_METRIC;
      const a2 = [a[0] + nx * w, a[1] + nz * w], b2 = [b[0] + nx * w, b[1] + nz * w];
      orientedQuad(g, [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [-nx, 0, -nz], ir, ig, ib, uS, 0.3);
      orientedQuad(g, [a[0], top, a[1]], [b[0], top, b[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [0, 1, 0], tr, tg, tb, uS, 0.1);
      orientedQuad(g, [a2[0], bot, a2[1]], [b2[0], bot, b2[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [nx, 0, nz], or, og, ob, uS, 0.3);
    }
  }
  // 3) 보행교 1 (93m 저상 데크, HDEM 중심선 프로파일 + 0.22m)
  const p1 = o.b1.prof, n1 = p1.length - 1;
  const y1 = t => { const f = t * n1, i = Math.min(n1 - 1, Math.floor(f)); return p1[i] + (p1[i + 1] - p1[i]) * (f - i) + 0.22; };
  const B1 = buildFootbridge(A, o.b1, n1, y1, false);
  for (const t of [0, 1]) { // 양단 화강석 교대
    const p = B1.at(t, 0, y1(t));
    A.box('stone', p[0], y1(t) - 1.2, p[2], o.b1.w + 0.9, 1.15, 1.4, Math.atan2(B1.dx, B1.dz), 0xc4beb2);
  }
  // 4) 보행교 2 (39m 호수 목 횡단: 처짐 없는 상향 곡선 데크 + 양측 보우스트링 강관 아치 + 행어 + 교대)
  const c2 = o.b2;
  const y2 = t => c2.y0 + (c2.y1 - c2.y0) * t + c2.rise * Math.sin(Math.PI * t) + 0.22;
  const B2 = buildFootbridge(A, c2, c2.segs, y2, true, false); // 아치 리브·행어가 조명 지지 → 가로등 생략
  const ry2 = Math.atan2(B2.dx, B2.dz);
  for (const s of [-1, 1]) {
    for (let i = 0; i < c2.segs; i++) {
      const t0 = i / c2.segs, t1 = (i + 1) / c2.segs;
      const ya = y2(t0) + c2.arch * Math.sin(Math.PI * t0), yb = y2(t1) + c2.arch * Math.sin(Math.PI * t1);
      A.beam('metal', ...B2.at(t0, s * (B2.hw + 0.3), ya), ...B2.at(t1, s * (B2.hw + 0.3), yb), 0.2, 0xe9edf1);
      A.beam('glow', ...B2.at(t0, s * (B2.hw + 0.3), ya - 0.22), ...B2.at(t1, s * (B2.hw + 0.3), yb - 0.22), 0.03, 0xd8ecff);
      // 하부 강재 거더
      A.beam('metal', ...B2.at(t0, s * (B2.hw - 0.3), y2(t0) - 0.85), ...B2.at(t1, s * (B2.hw - 0.3), y2(t1) - 0.85), 0.24, 0x7d868f);
      if (i > 0) {
        const p = B2.at(t0, s * (B2.hw + 0.3), y2(t0));
        A.beam('metal', p[0], y2(t0) + 0.05, p[2], p[0], ya, p[2], 0.03, 0xb8c0c8);
      }
    }
  }
  for (const t of [0, 1]) {
    const p = B2.at(t, 0, y2(t)), top = y2(t) - 0.62;
    A.box('stone', p[0], o.floorY - 0.3, p[2], c2.w + 1.6, top - o.floorY + 0.3, 2.4, ry2, 0xbdb7ab);
  }
}

// ── A05 서울식물원 온실 (강서구 마곡동 · 식물문화센터 온실 · 2018 개원) ──────────────────────
// 외곽: 청크 c_-26_-1 건물 #7(19점, 반경 45.5~45.8m 원형) 면적 중심(37.569385, 126.835026). 공식 안내 자료 기준
// 지름 100m 원형 · 최고 높이 25m(서울시 기사 28m와 혼재 → 공식 25m 채택) · 일반 돔과 반대인 "오목한 접시" 지붕.
// 기단 원(45.6m) 위 외향 경사 유리벽 → 지름 100m 지붕 테(25m) → 중앙 압축링(약 18m)으로 내려앉는 사발형 ETFE 지붕.
// 방사형 리브 트러스 24개·링보 3단·멀리언 48개는 외관 비례 근사치(approxDims), 중앙 높이·트러스 춤·띠 높이도 추정치.
const BOTANIC_SPEC = {
  segs: 48, ribs: 24,
  R0: 45.6, Rw: 48.6, Rrim: 50.0, oculusR: 7.0, // 기단 유리선 · 벽 상단(처마 안쪽) · 지붕 테(지름 100m) · 중앙 압축링
  skirt: -2.6, plinthTop: 0.45, baseTop: 1.5,  // HDEM 중심 7.91, 외곽 6.5~9.5m → −2.6m 스커트
  rimY: 25.0, fascia: 1.7, dishC: 18.2, dishExp: 1.8, // 지붕 테 상단 25m → 중앙 18.2m 오목 곡면
  wallTiers: 6, truss: 1.7,
};

// 공유 커튼월 아틀라스(createGlassFacadeTextures)의 야간 발광 셀만 골라 온실 패널 UV로 사용 → 추가 텍스처 0
const GLASS_LIT_CELLS = (() => {
  const out = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const seed = ((r * 31 + c * 17 + 9) * 1103515245) >>> 0;
      if ((seed % 100) >= 58 || seed % 7 === 0) continue; // 소등 셀·냉색 셀 제외 → 난색 내부광만
      const x = c * 64, y = r * 64;
      out.push([(x + 9) / 256, 1 - (y + 58) / 256, (x + 55) / 256, 1 - (y + 22) / 256]); // flipY 기준 [u0,v0,u1,v1]
    }
  }
  return out;
})();

function buildBotanicGreenhouse(A) {
  const o = BOTANIC_SPEC, N = o.segs, TAU = Math.PI * 2;
  const UP = [0, 1, 0], DOWN = [0, -1, 0];
  const ang = i => (i / N) * TAU;
  const at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  // 법선이 ref 방향을 향하도록 감기 순서를 보정하는 사각면 (uvRect 지정 시 아틀라스 셀 매핑, 대각선 2톤 ETFE 레이스)
  const quad = (bucket, a, b, c, d, ref, hex, shade = 1, uvRect = null, hex2 = null) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const flip = nx * ref[0] + ny * ref[1] + nz * ref[2] < 0;
    const [r1, g1, b1] = A.rgb(hex, shade);
    const [r2, g2, b2] = hex2 == null ? [r1, g1, b1] : A.rgb(hex2, shade);
    const g = A.b[bucket];
    const [u0, v0, u1, v1] = uvRect || [0, 0, Math.hypot(ux, uy, uz) / UV_METRIC, Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC];
    if (!flip) {
      g.pushTri(...a, ...b, ...c, r1, g1, b1, u0, v0, u1, v0, u1, v1);
      g.pushTri(...a, ...c, ...d, r2, g2, b2, u0, v0, u1, v1, u0, v1);
    } else {
      g.pushTri(...a, ...c, ...b, r1, g1, b1, u0, v0, u1, v1, u1, v0);
      g.pushTri(...a, ...d, ...c, r2, g2, b2, u0, v0, u0, v1, u1, v1);
    }
  };
  const cell = (i, j) => GLASS_LIT_CELLS[(i * 7 + j * 3) % GLASS_LIT_CELLS.length];
  const outward = a => [Math.cos(a), 0, Math.sin(a)];
  const circle = r => Array.from({ length: N }, (_, i) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r]);

  // 1) 화강석 기단 원판(DEM 요철 −2.6m 스커트) + 콘크리트 하부 띠
  A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 1.4)), o.skirt, o.plinthTop - o.skirt, 0xc2c0ba);
  A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 0.1)), o.plinthTop, o.baseTop - o.plinthTop, 0xd9d6cf, false);
  A.polyPrism('glow', LandmarkAssembler.orientPoly(circle(o.R0 + 1.42)), o.plinthTop - 0.2, 0.14, 0xffe2b0, false); // 기단 업라이트 띠

  // 2) 외향 경사 유리벽 (R0 → Rw, 6단 × 48분할 · 셀별 내부 난색광 UV)
  const wallTop = o.rimY - o.fascia;
  const wR = t => o.R0 + (o.Rw - o.R0) * t;
  const wY = t => o.baseTop + (wallTop - o.baseTop) * t;
  for (let j = 0; j < o.wallTiers; j++) {
    const t0 = j / o.wallTiers, t1 = (j + 1) / o.wallTiers;
    for (let i = 0; i < N; i++) {
      const a0 = ang(i), a1 = ang(i + 1);
      quad('glass', at(wR(t0), a0, wY(t0)), at(wR(t0), a1, wY(t0)), at(wR(t1), a1, wY(t1)), at(wR(t1), a0, wY(t1)),
        outward((a0 + a1) * 0.5), 0xf4fbff, 1.04 + 0.08 * t1, cell(i, j)); // 투명 유리(아틀라스 청회색 × 백색 정점색)
    }
  }
  // 백색 강재 멀리언(48) + 트랜섬 링(5단)
  for (let i = 0; i < N; i++) {
    const a = ang(i);
    A.beam('metal', ...at(o.R0 + 0.18, a, o.baseTop), ...at(o.Rw + 0.18, a, wallTop), 0.17, 0xeef0f2);
    for (let j = 1; j < o.wallTiers; j++) {
      const t = j / o.wallTiers;
      A.beam('metal', ...at(wR(t) + 0.16, a, wY(t)), ...at(wR(t) + 0.16, ang(i + 1), wY(t)), 0.09, 0xe6e9ec);
    }
  }

  // 3) 지붕 테: 백색 페시아(지름 100m) + 처마 소핏 + 야간 LED 테
  const fasciaY0 = o.rimY - o.fascia;
  for (let i = 0; i < N; i++) {
    const a0 = ang(i), a1 = ang(i + 1), am = (a0 + a1) * 0.5;
    quad('accent', at(o.Rrim, a0, fasciaY0), at(o.Rrim, a1, fasciaY0), at(o.Rrim, a1, o.rimY), at(o.Rrim, a0, o.rimY), outward(am), 0xf2f2ee);
    quad('accent', at(o.Rw, a0, fasciaY0), at(o.Rw, a1, fasciaY0), at(o.Rrim, a1, fasciaY0), at(o.Rrim, a0, fasciaY0), DOWN, 0xd8dad6, 0.9);
    quad('glow', at(o.Rrim + 0.04, a0, fasciaY0 + 0.12), at(o.Rrim + 0.04, a1, fasciaY0 + 0.12),
      at(o.Rrim + 0.04, a1, fasciaY0 + 0.34), at(o.Rrim + 0.04, a0, fasciaY0 + 0.34), outward(am), 0xdff2ff);
  }

  // 4) 오목 접시형 ETFE 지붕 (테 25m → 중앙 압축링 18.2m, 6링 × 48분할 · 대각 2톤 꽃잎 레이스)
  const dishY = r => o.dishC + (o.rimY - o.dishC) * Math.pow(Math.max(0, (r - o.oculusR) / (o.Rrim - o.oculusR)), o.dishExp);
  const RINGS = 6;
  const rr = k => o.oculusR + (o.Rrim - o.oculusR) * (k / RINGS);
  for (let k = 0; k < RINGS; k++) {
    for (let i = 0; i < N; i++) {
      const a0 = ang(i), a1 = ang(i + 1);
      const petal = (i + k) % 2 === 0;
      quad('glass', at(rr(k), a0, dishY(rr(k))), at(rr(k), a1, dishY(rr(k))), at(rr(k + 1), a1, dishY(rr(k + 1))), at(rr(k + 1), a0, dishY(rr(k + 1))),
        UP, petal ? 0xffffff : 0xe6f1f6, 1.08 + 0.05 * (k / RINGS), cell(i + 11, k + 2), petal ? 0xe6f1f6 : 0xffffff);
    }
  }
  // 중앙 압축링 + 집수 천창(오목 최저점) + 야간 링 조명
  A.ringShell('metal', 0, o.dishC - 0.6, 0, o.oculusR - 0.9, o.oculusR + 0.35, o.oculusR - 0.9, o.oculusR + 0.35, 1.25, N / 2, 1, 0, 0xe4e7ea);
  A.frustum('glass', 0, o.dishC - 0.95, 0, o.oculusR - 0.9, o.oculusR - 0.9, o.oculusR - 0.9, o.oculusR - 0.9, 0.35, N / 2, 0, 0xcfe0e8);
  A.ringShell('glow', 0, o.dishC + 0.66, 0, o.oculusR - 0.6, o.oculusR + 0.1, o.oculusR - 0.6, o.oculusR + 0.1, 0.06, N / 2, 1, 0, 0xffe6bd);

  // 5) 방사형 금속 리브 트러스 24개 (하현재 = 지붕면, 상현재 = 중앙부 최대 1.7m 춤, 와렌 사재) + 링보 3단
  const ST = 8;
  const ribStart = o.oculusR + 0.25, ribEnd = o.Rrim - 0.6;
  const sr = s => ribStart + (ribEnd - ribStart) * (s / ST);
  const chordY = s => dishY(sr(s)) + 0.22 - 0.32 * (s / ST) ** 2;
  const depth = s => o.truss * Math.pow(Math.sin(Math.PI * (s / ST)), 0.8);
  for (let k = 0; k < o.ribs; k++) {
    const a = (k / o.ribs) * TAU;
    for (let s = 0; s < ST; s++) {
      const b0 = at(sr(s), a, chordY(s)), b1 = at(sr(s + 1), a, chordY(s + 1));
      const t0 = at(sr(s), a, chordY(s) + depth(s)), t1 = at(sr(s + 1), a, chordY(s + 1) + depth(s + 1));
      A.beam('metal', ...b0, ...b1, 0.2, 0xe9ecef);
      A.beam('metal', ...t0, ...t1, 0.16, 0xf1f3f5);
      A.beam('metal', ...(s % 2 ? t0 : b0), ...(s % 2 ? b1 : t1), 0.09, 0xdfe3e7);
    }
  }
  for (const s of [2, 4, 6]) {
    for (let k = 0; k < o.ribs; k++) {
      const a0 = (k / o.ribs) * TAU, a1 = ((k + 1) / o.ribs) * TAU;
      A.beam('metal', ...at(sr(s), a0, chordY(s)), ...at(sr(s), a1, chordY(s)), 0.13, 0xe2e6ea);
    }
  }
  // 테 상부 압축 링보 (페시아 위 마감 캡)
  A.ringShell('metal', 0, o.rimY - 0.3, 0, o.Rrim - 1.2, o.Rrim + 0.05, o.Rrim - 1.2, o.Rrim + 0.05, 0.3, N, 1, 0, 0xf4f5f6);
}

// ── A09 덕수궁 대한문 · 석조전 (중구 정동) ───────────────────────────────────
// 공용: 로컬 프레임(ry) 박스 · 직선 계단(z0에서 dir 방향으로 하강, 단마다 지반 스커트)
function localFrame(A, ry) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const V = (lx, y, lz) => { const [x, z] = P(lx, lz); return [x, y, z]; };
  const box = (b, lx, y, lz, w, h, d, hex, bayW = 0, floorH = 0) => { const [x, z] = P(lx, lz); A.box(b, x, y, z, w, h, d, ry, hex, bayW, floorH); };
  const stairs = (lx0, lx1, z0, dir, yTop, yBot, run, hex) => {
    const n = Math.max(1, Math.ceil((yTop - yBot) / 0.24)), h = (yTop - yBot) / n;
    for (let i = 0; i < n; i++) box('stone', (lx0 + lx1) / 2, yBot - 0.8, z0 + dir * (i + 0.5) * run, lx1 - lx0, yTop - (i + 1) * h - yBot + 0.8, run + 0.02, i % 2 ? hex : 0xd2ccc0);
    return n * run;
  };
  const R = pts => pts.map(([lx, lz]) => P(lx, lz)); // 로컬 다각형 → 그룹 좌표(ry 회전)
  return { P, V, box, stairs, R };
}
// 수면 테 화강석 호안: 내측 벽 + 갓돌 + 외측 벽 (A10 서울숲 호수 · A09 석조전 분수 공용)
function poolRim(A, P, bot, top, w, hexIn = 0x8f8a80, hexTop = 0xcfc9bd, hexOut = 0xb4aea2) {
  const g = A.b.stone, [ir, ig, ib] = A.rgb(hexIn, 1.0), [tr, tg, tb] = A.rgb(hexTop, 1.0), [or, og, ob] = A.rgb(hexOut, 1.0);
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
    let nx = ez / L, nz = -ex / L;
    if (pointInLocalPoly((a[0] + b[0]) / 2 + nx * 0.05, (a[1] + b[1]) / 2 + nz * 0.05, P)) { nx = -nx; nz = -nz; } // 외향
    const uS = L / UV_METRIC, a2 = [a[0] + nx * w, a[1] + nz * w], b2 = [b[0] + nx * w, b[1] + nz * w];
    orientedQuad(g, [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [-nx, 0, -nz], ir, ig, ib, uS, 0.3);
    orientedQuad(g, [a[0], top, a[1]], [b[0], top, b[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [0, 1, 0], tr, tg, tb, uS, 0.1);
    orientedQuad(g, [a2[0], bot, a2[1]], [b2[0], bot, b2[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [nx, 0, nz], or, og, ob, uS, 0.3);
  }
}
// 사전 삼각분할(문자코드 − 48) 다각형 수평면 — 상향 법선 자동 정렬
function flatPoly(A, bucket, P, tri, y, hex, uv = null) {
  const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1.0), T = i => P[tri.charCodeAt(i) - 48];
  for (let i = 0; i < tri.length; i += 3) {
    let a = T(i), b = T(i + 1), c = T(i + 2);
    if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b];
    if (uv) g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, uv[0], uv[1], uv[0], uv[1], uv[0], uv[1]);
    else g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, a[0] / UV_METRIC, a[1] / UV_METRIC, b[0] / UV_METRIC, b[1] / UV_METRIC, c[0] / UV_METRIC, c[1] / UV_METRIC);
  }
}

// ── A09-1 대한문 (경운궁 정문 · 동향, 세종대로·서울광장 면) ───────────────────
// 위치·방위: OSM way #377289797 (ODbL, building=gate, historic=city_gate) 면적 중심 37.565032, 126.976549, 장축(로컬 X, +X=북) 18.6m ×
// 깊이 11.5m(지붕 외곽 추정). 정면 3칸 × 측면 2칸 목조 문, 우진각 계열 곡선 지붕, 3개 판문 개방, 홍살·현판(문자 미표현).
// 칸살·기둥 높이·지붕 높이·기단 높이는 공개 사진 비례 추정(approxDims). HDEM은 남측·세종대로 측이 +2~4m 높아(10m 격자) 기단 수평면을
// 추정 기준 2.0m로 두고 앞(동)·뒤(서) 계단으로 지반에 접속.
const DAEHANMUN_SPEC = {
  ry: 1.3766,
  gx: [-10, -5, 0, 5, 10], gz: [-8, -4, 0, 4, 8],
  gH: [[2.4, 0.84, -1.08, -0.76, 0.4], [2.53, 1.21, -0.72, -0.91, 0.23], [2.65, 1.77, 0, -0.61, 0.29], [3.19, 2.86, 1.09, -0.06, 0.47], [3.59, 3.96, 2.19, 0.65, 0.92]],
  D: 2.0, baseW: 16.4, baseD: 9.6,
  colX: [-6.6, -2.4, 2.4, 6.6], colZ: [-3.3, 0, 3.3], colR: 0.3, colH: 4.4,
  roof: { w: 18.6, d: 11.5, h: 4.2 },
};

function buildDaehanmun(A) {
  const o = DAEHANMUN_SPEC, { V, box, stairs } = localFrame(A, o.ry), ground = gridGround(o.gx, o.gz, o.gH);
  const D = o.D, hw = o.baseW / 2, hd = o.baseD / 2, cTop = D + o.colH;
  // 1) 장대석 기단 (지반 최저 −1m 스커트) + 갑석 + 앞·뒤 계단(중앙 3칸 폭)
  const gMin = Math.min(...o.gH.flat()) - 1;
  box('stone', 0, gMin, 0, o.baseW, D - gMin, o.baseD, 0xc6bfb1);
  box('stone', 0, D - 0.18, 0, o.baseW + 0.25, 0.2, o.baseD + 0.25, 0xd8d1c4);
  for (const dir of [1, -1]) stairs(-6.0, 6.0, dir * (hd + 0.12), dir, D, ground(0, dir * (hd + 1.2)), 0.34, 0xc9c2b4);
  // 2) 주초 + 주홍 원기둥 12본 (3칸 × 2칸)
  for (const lx of o.colX) for (const lz of o.colZ) {
    box('stone', lx, D, lz, 0.85, 0.32, 0.85, 0xcfc8bb);
    const [x, , z] = V(lx, 0, lz);
    A.frustum('heritage', x, D + 0.3, z, o.colR, o.colR, o.colR * 0.9, o.colR * 0.9, o.colH - 0.3, 10, 0, 0xa12e22, 0, 0, false, false);
  }
  // 3) 중앙열 판문 3쌍(낮 개방: 안쪽으로 90° 젖힘) + 문 위 인방·홍살 + 앞·뒤 창방 단청
  for (let k = 0; k < 3; k++) {
    const x0 = o.colX[k] + o.colR, x1 = o.colX[k + 1] - o.colR, w = (x1 - x0) / 2;
    for (const [ex, s] of [[x0, 1], [x1, -1]]) box('heritage', ex + s * 0.07, D + 0.05, -w / 2, 0.12, 3.3, w, 0x7e2219);
    box('heritage', (x0 + x1) / 2, D + 3.35, 0, x1 - x0, 0.28, 0.32, 0x6e2a1e);
    for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.3) box('heritage', x, D + 3.63, 0, 0.06, cTop - D - 3.85, 0.06, 0x9b2a20);
  }
  for (const lz of o.colZ) box('heritage', 0, cTop - 0.45, lz, o.colX[3] * 2 + 0.8, 0.45, 0.42, lz ? 0x2f6b55 : 0x8f2d22);
  // 4) 정면 현판 (먹색 바탕 + 금색 테, 문자 미표현) + 지붕(A01 koreanRoof 공유)
  box('heritage', 0, cTop - 0.15, o.colZ[2] + 0.45, 2.7, 1.25, 0.16, 0xb88e42);
  box('accent', 0, cTop - 0.02, o.colZ[2] + 0.55, 2.3, 1.0, 0.1, 0x1f1b18);
  A.koreanRoof(...V(0, cTop + 0.95, 0), o.roof.w, o.roof.d, o.roof.h, o.ry, 0x343a41, 0x255a45, 0x4f5761);
  // 5) 야간: 처마 밑 앞·뒤 조명 띠 + 기단 모서리 투광등 4기
  for (const s of [-1, 1]) box('glow', 0, cTop - 0.25, s * (hd - 0.2), o.baseW - 1.0, 0.18, 0.18, 0xffd28a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('glow', sx * (hw - 0.5), D + 0.02, sz * (hd - 0.5), 0.35, 0.2, 0.35, 0xffe2b0);
}

// ── A09-2 석조전 · 덕수궁미술관(서관) · 분수 정원 ───────────────────────────
// 석조전: OSM relation #19357693 및 3D 부재(#19357694~#19358511, ODbL) 높이 실측 태그를 그대로 사용 — 지층부 0~3m, 1층 바닥 3~3.25,
// 이오니아 거대 열주 3.25~13(44본 중심 = OSM 기둥 부재 외곽 중심), 2층 외부복도 9~9.25, 지붕 단(엔타블러처) 13~15, 정면 페디먼트·후면
// 우진각 지붕 15~17.5. 방위 ry 0.017(열주선 기울기), 원점 = 본체 중심 37.566389, 126.97424. 창 크기·난간·주두 형상은 추정.
// 분수: OSM way #377289796 (natural=water, water=fountain) 외곽 — 중앙 2단 수반 형상은 추정. 미술관: 청크 c_-1_0 #211(석조전+서단통로+
// 미술관 병합 외곽, 높이 3.5m 오기)이 배제되므로 그 서측 41점 외곽으로 서관을 복원 — 높이 12.8m·열주·창은 추정(approxDims).
const SEOKJOJEON_SPEC = {
  ry: 0.017,
  gx: [-56, -40, -24, -8, 8, 24, 32], gz: [-20, -8, 4, 16, 30, 44, 58, 72, 86, 98],
  gH: [[-0.78, -1.49, -1.69, -1.68, -1.68, -1.76, -1.76], [-0.78, -1.55, -1.27, -0.83, -1.11, -1.31, -1.38], [-0.78, -1.61, -0.68, 0.07, -0.34, -0.71, -0.98],
    [-0.79, -1.63, -0.63, -0.24, -0.54, -0.84, -1.14], [-0.79, -1.56, -1.76, -0.28, -0.56, -0.41, -0.07], [-0.84, -1.58, -1.76, -0.29, -0.56, -0.11, 0.34],
    [-0.99, 0.55, 0.2, -0.52, -0.77, -0.94, -1.71], [-1.51, -0.24, -0.5, -1.23, -1.47, -0.5, 0.35], [-1.45, -1, -1.51, -2.36, -2.58, -1.95, -1.21], [-2.25, -1.17, -1.91, -3.03, -3.27, -2.92, -2.39]],
  skirt: -2.8,
  body: [-21.9, 22, -17.4, 13.9], wall: [-21.1, 21.3, -17.4, 10.9], ver: [-24.9, 25.2, -17.5, 14.6],
  porS: [-7.7, 8.4, 12.8, 17.1], porW: [-28, -24.9, -8.7, 2.9], porE: [25.6, 28.1, -8.8, 2.8], roofH: [-6.2, 6.3, -16.2, -0.5],
  cols: [-27.3,-7.2,-24.4,-7.3,-27.3,-4.4,-24.3,-10,-24.4,-12.9,-24.2,-15.9,-27.3,-1.5,-27.3,1.5,-24.3,1.5,-24.3,4.3,-24.3,7.1,-24.3,9.8,-24.2,13,-21.3,13.1,-18.4,13,-15.6,13.1,-12.7,13.1,-9.8,13.1,-7,13.1,-6.8,16,-4.1,16,1.7,16,-1.2,16,4.5,16,7.2,16,7.2,13,10.1,13,12.9,13,15.9,13,18.7,13,21.6,13,24.5,12.9,24.5,9.9,24.5,7.1,24.5,4.4,24.5,1.5,24.4,-7.3,24.4,-10,24.3,-13.1,24.2,-15.9,27.3,-7.2,27.3,-4.4,27.3,-1.5,27.4,1.6],
  pool: [[-8.4,49.2],[-6.1,49.2],[-5.5,47.5],[-4.1,46.4],[-2.4,46],[-0.7,46.3],[0.7,47.5],[1.6,49.1],[3.7,49.1],[3.7,53],[4.5,53],[4.6,58.8],[3.8,58.8],[3.8,61.2],[1.7,61.3],[1.1,63.2],[-0.3,64.6],[-2.2,65],[-4.1,64.6],[-5.6,63.2],[-6,61.3],[-8.3,61.3],[-8.4,58.9],[-9.5,58.9],[-9.6,53.1],[-8.4,53]],
  poolTri: 'I011233455677899:;<=>>?@@ABBCDDEFFGHI1335779;>@BDFHI377;<<>BBDHI7<<BHHI<',
  poolC: [-2.4, 55.6], poolTop: -0.1,
  mus: [[-39.6,-2],[-39.7,0.4],[-41.6,0.3],[-41.7,13.3],[-38.1,13.2],[-38.1,13.7],[-37.2,13.7],[-37.3,19.6],[-36.1,19.7],[-36.2,45.6],[-35,45.8],[-35.1,46.1],[-31.4,46.3],[-31.5,63.2],[-34.4,63.1],[-34.6,64.1],[-36.3,64],[-36.7,89.5],[-38.2,89.6],[-38,95.6],[-39.8,95.7],[-39.8,96.2],[-50.1,96.2],[-50.2,95.5],[-51.1,95.5],[-51,89.7],[-52.5,89.7],[-52.3,64],[-53.9,63.8],[-53.5,45.1],[-51.7,19.5],[-50.2,19.5],[-50.1,13.5],[-49.5,13.4],[-49.4,13.1],[-45.9,13.4],[-45.7,0.2],[-47.8,0],[-47.5,-7.5],[-39.6,-7.6],[-39.2,-5.8]],
  musTri: 'WX00123455677899:;;<=>?@@ABBCDDEFGHIIJKKLMMNOOPQQRSTUVVW03579;=@BDDFGGIKKMOOQSTV03799=>@DGGKOT0239>@GOST23>@@OSS233@S',
  musTop: 12.8, corr: [-39.2, -27, -5.9, -1.7],
};

function buildSeokjojeon(A) {
  const o = SEOKJOJEON_SPEC, { V, box, stairs, R } = localFrame(A, o.ry), ground = gridGround(o.gx, o.gz, o.gH);
  const rbox = (b, [x0, x1, z0, z1], y0, y1, hex, grow = 0, bw = 0, fh = 0) =>
    box(b, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0 + grow * 2, y1 - y0, z1 - z0 + grow * 2, hex, bw, fh);
  const SK = o.skirt;
  // 1) 지층부 0~3m 화강석 러스티케이션(수평 줄눈 띠) + 측면 포티코 기단 + 1층 바닥 3~3.25
  rbox('stone', o.body, SK, 3, 0xcdc6b8);
  for (const y of [0.0, 1.0, 2.0]) rbox('stone', o.body, y, y + 0.06, 0xb5ad9f, 0.03);
  for (const p of [o.porW, o.porE]) rbox('stone', p, SK, 3, 0xcdc6b8);
  for (const p of [o.ver, o.porS, o.porW, o.porE]) rbox('stone', p, 3, 3.25, 0xe2dccf);
  // 2) 1·2층 벽체 3.25~13 + 창(유리) — 열주 간격 2.9m 베이, 사면
  rbox('stone', o.wall, 3.25, 13, 0xe9e3d7);
  const [wx0, wx1, wz0, wz1] = o.wall;
  const win = (lx, lz, w, d) => {
    box('glass', lx, 4.3, lz, w, 3.4, d, 0x9db4c4, Math.max(w, d), 1.7);
    box('stone', lx, 7.75, lz, w + 0.5, 0.3, d + 0.12, 0xf1ebdf); // 1층 창 상부 소첨
    box('glass', lx, 10.0, lz, w * 0.92, 2.4, d, 0x9db4c4, Math.max(w, d), 1.2);
  };
  for (let x = wx0 + 1.6; x < wx1 - 1.0; x += 2.9) for (const z of [wz0, wz1]) win(x, z, 1.35, 0.14);
  for (let z = wz0 + 1.6; z < wz1 - 1.0; z += 2.9) for (const x of [wx0, wx1]) win(x, z, 0.14, 1.35);
  // 3) 이오니아 거대 열주 44본 (주각 · 배흘림 없는 원주 · 소용돌이 주두 · 정판)
  for (let i = 0; i < o.cols.length; i += 2) {
    const lx = o.cols[i], lz = o.cols[i + 1], [x, , z] = V(lx, 0, lz);
    box('stone', lx, 3.25, lz, 1.15, 0.36, 1.15, 0xdcd5c8);
    A.frustum('stone', x, 3.6, z, 0.46, 0.46, 0.4, 0.4, 8.55, 12, 0, 0xf0ebe0, 0, 0, false, false);
    box('stone', lx, 12.15, lz, 1.05, 0.6, 1.05, 0xe6e0d4);
    for (const s of [-1, 1]) { const [vx, , vz] = V(lx + s * 0.5, 0, lz); A.frustum('stone', vx, 12.3, vz, 0.2, 0.2, 0.2, 0.2, 0.42, 8, 0, 0xd6cfc2); }
    box('stone', lx, 12.75, lz, 1.25, 0.25, 1.25, 0xf2ece1); // 정판 상단 = 엔타블러처 하단 13.0
  }
  // 4) 2층 외부복도 9~9.25 + 석조 난간(동자·손스침) — 열주선 따라
  for (const p of [[o.ver[0], o.ver[1], o.wall[3], o.ver[3]], [o.ver[0], o.wall[0], o.ver[2], o.wall[3]], [o.wall[1], o.ver[1], o.ver[2], o.wall[3]], o.porS, o.porW, o.porE])
    rbox('stone', p, 9, 9.25, 0xe2dccf);
  const rail = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.55));
    for (let k = 0; k <= n; k++) box('stone', ax + (bx - ax) * k / n, 9.25, az + (bz - az) * k / n, 0.16, 0.8, 0.16, 0xe4ded2);
    A.beam('stone', ...V(ax, 10.12, az), ...V(bx, 10.12, bz), 0.12, 0xefe9de);
  };
  // 열주선: 남 z 13.0 · 정면 포티코 z 16.0 · 서 x −24.3 / 포티코 −27.3 · 동 x 24.4 / 포티코 27.3
  rail(-24.3, 13.0, -7.0, 13.0); rail(7.2, 13.0, 24.4, 13.0); rail(-6.8, 16.0, 7.2, 16.0); rail(-6.8, 13.0, -6.8, 16.0); rail(7.2, 13.0, 7.2, 16.0);
  rail(-24.3, -16.0, -24.3, -7.3); rail(-24.3, 1.5, -24.3, 13.0); rail(-27.3, -7.2, -27.3, 1.5); rail(-27.3, -7.2, -24.3, -7.2); rail(-27.3, 1.5, -24.3, 1.5);
  rail(24.3, -16.0, 24.4, -7.3); rail(24.5, 1.5, 24.4, 13.0); rail(27.3, -7.2, 27.4, 1.6); rail(24.4, -7.2, 27.3, -7.2); rail(24.5, 1.5, 27.4, 1.6);
  // 5) 엔타블러처 13~15 (아키트레이브 · 프리즈 · 돌출 코니스) + 평지붕 상면
  for (const p of [o.ver, o.porS, o.porW, o.porE]) {
    rbox('stone', p, 13, 13.75, 0xe8e2d6);
    rbox('stone', p, 13.75, 14.35, 0xdad3c6, -0.05);
    rbox('stone', p, 14.35, 15, 0xf0eadf, 0.35);
  }
  // 6) 정면 페디먼트 15~17.5 (박공 삼각 팀파눔 + 경사 코니스 + 금속 박공지붕)
  {
    const [x0, x1, z0, z1] = o.porS, cx = (x0 + x1) / 2, hwp = (x1 - x0) / 2 + 0.35, zf = z1 + 0.35, zb = o.wall[3] - 0.5, H = 2.5, y0 = 15;
    const gS = A.b.stone, gM = A.b.metal, [sr, sg, sb] = A.rgb(0xe9e3d7, 1.0), [mr, mg, mb] = A.rgb(0xa7acb4, 1.0);
    const L = V(cx - hwp, y0, zf), R = V(cx + hwp, y0, zf), T = V(cx, y0 + H, zf);
    const fwd = [Math.sin(o.ry), 0, Math.cos(o.ry)];
    const ux = R[0] - L[0], uy = R[1] - L[1], uz = R[2] - L[2], vx = T[0] - L[0], vy = T[1] - L[1], vz = T[2] - L[2];
    if ((uy * vz - uz * vy) * fwd[0] + (ux * vy - uy * vx) * fwd[2] >= 0) gS.pushTri(...L, ...R, ...T, sr, sg, sb); else gS.pushTri(...L, ...T, ...R, sr, sg, sb);
    for (const s of [-1, 1]) {
      orientedQuad(gM, V(cx + s * hwp, y0, zf), V(cx, y0 + H, zf), V(cx, y0 + H, zb), V(cx + s * hwp, y0, zb), [s * Math.cos(o.ry), 1, -s * Math.sin(o.ry)], mr, mg, mb, 1, 1);
      A.beam('stone', ...V(cx + s * hwp, y0 + 0.1, zf + 0.05), ...V(cx, y0 + H + 0.1, zf + 0.05), 0.2, 0xf2ece1);
    }
  }
  // 7) 후면 우진각 지붕 15~17.5 (OSM roof:shape=hipped, roof:colour #a7acb4)
  {
    const [x0, x1, z0, z1] = o.roofH, g = A.b.metal, [r, gr, bl] = A.rgb(0xa7acb4, 1.0), y0 = 15, y1 = 17.5;
    const cx = (x0 + x1) / 2, hz = ((z1 - z0) - (x1 - x0)) / 2, zm = (z0 + z1) / 2;
    const c00 = V(x0, y0, z0), c10 = V(x1, y0, z0), c11 = V(x1, y0, z1), c01 = V(x0, y0, z1), rA = V(cx, y1, zm - hz), rB = V(cx, y1, zm + hz);
    orientedQuad(g, c01, c11, rB, rB, [0, 1, 0], r, gr, bl); orientedQuad(g, c10, c00, rA, rA, [0, 1, 0], r, gr, bl);
    orientedQuad(g, c00, c01, rB, rA, [0, 1, 0], r * 0.92, gr * 0.92, bl * 0.92, 1, 1); orientedQuad(g, c11, c10, rA, rB, [0, 1, 0], r * 0.92, gr * 0.92, bl * 0.92, 1, 1);
  }
  // 8) 정면 대계단 (포티코 앞 3m → 지반) + 양측 소맷돌
  const sx0 = o.porS[0] + 0.2, sx1 = o.porS[1] - 0.2, sz = o.porS[3], yb = ground(0, 25);
  const run = stairs(sx0 + 0.7, sx1 - 0.7, sz, 1, 3.25, yb, 0.62, 0xddd7cb);
  for (const x of [sx0 + 0.35, sx1 - 0.35]) for (let k = 0; k < 4; k++) box('stone', x, SK, sz + run * (k + 0.5) / 4, 0.7, 3.45 - k * (3.45 - yb) / 4 - SK, run / 4 + 0.02, 0xc9c2b4);
  // 9) 야간 투광: 지층부 상단 정면·측면 상향 조명 띠 + 페디먼트 하부 조명
  box('glow', 0, 3.27, o.ver[3] - 0.25, 49, 0.08, 0.16, 0xffe2b0);
  for (const x of [o.ver[0] + 0.25, o.ver[1] - 0.25]) box('glow', x, 3.27, -1.5, 0.16, 0.08, 31, 0xffe2b0);
  box('glow', 0.35, 14.95, o.porS[3] + 0.5, 15.5, 0.1, 0.12, 0xffd8a0);

  // 10) 분수 정원: 축선 박석 보도 + 4면 잔디 화단(화강석 경계) + 분수(OSM 외곽 수면 + 호안 + 중앙 2단 수반·물줄기)
  const flatOnGround = (bucket, x0, x1, z0, z1, dy, hex, nx = 2, nz = 2) => {
    const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1.0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a0 = x0 + (x1 - x0) * i / nx, a1 = x0 + (x1 - x0) * (i + 1) / nx, b0 = z0 + (z1 - z0) * j / nz, b1 = z0 + (z1 - z0) * (j + 1) / nz;
      orientedQuad(g, V(a0, ground(a0, b0) + dy, b0), V(a1, ground(a1, b0) + dy, b0), V(a1, ground(a1, b1) + dy, b1), V(a0, ground(a0, b1) + dy, b1), [0, 1, 0], r, gr, bl, (a1 - a0) / UV_METRIC, (b1 - b0) / UV_METRIC);
    }
  };
  flatOnGround('stone', -3.6, 1.6, run + sz, 46, 0.06, 0xd3cdbf, 1, 4);
  for (const [x0, x1, z0, z1] of [[-18, -6, 27.5, 43.5], [3.5, 15.5, 27.5, 43.5], [-23, -12.5, 48, 64], [8.5, 19, 48, 64]]) {
    flatOnGround('dark', x0, x1, z0, z1, 0.1, 0x4f7a3a);
    for (const [ax, az, w, d] of [[(x0 + x1) / 2, z0, x1 - x0, 0.3], [(x0 + x1) / 2, z1, x1 - x0, 0.3], [x0, (z0 + z1) / 2, 0.3, z1 - z0], [x1, (z0 + z1) / 2, 0.3, z1 - z0]])
      box('stone', ax, ground(ax, az) - 0.3, az, w, 0.48, d, 0xc8c1b3);
  }
  const top = o.poolTop, [pcx, pcz] = o.poolC;
  const pool = R(o.pool);
  poolRim(A, pool, SK, top, 0.5, 0x8d877c, 0xd4cec2, 0xbab4a8);
  flatPoly(A, 'glass', pool, o.poolTri, top - 0.16, 0x4f6f78, WATER_UV);
  const [fx, , fz] = V(pcx, 0, pcz), b = top - 0.3;
  A.frustum('stone', fx, b, fz, 1.3, 1.3, 1.2, 1.2, 0.55, 14, 0, 0xcfc8bb);
  A.frustum('stone', fx, b + 0.55, fz, 0.55, 0.55, 2.1, 2.1, 0.55, 16, 0, 0xd9d2c5);
  A.frustum('stone', fx, b + 1.1, fz, 0.32, 0.32, 0.26, 0.26, 1.1, 10, 0, 0xd2cbbd);
  A.frustum('stone', fx, b + 2.2, fz, 0.22, 0.22, 0.95, 0.95, 0.35, 12, 0, 0xddd6c9);
  A.frustum('glow', fx, b + 2.55, fz, 0.07, 0.07, 0.03, 0.03, 1.3, 6, 0, 0xe6f6ff);
  for (const [dx, dz] of [[-5.6, -6.6], [5.6, -6.6], [-5.6, 6.6], [5.6, 6.6]]) box('glow', pcx + dx * 0.95, top - 0.12, pcz + dz * 0.95, 0.3, 0.1, 0.3, 0xcfe8ff);

  // 11) 덕수궁미술관(서관) — #211 서측 외곽 복원: 기단 · 벽체 · 코니스 · 평지붕 + 동측 열주 6본 · 2층 창
  const mus = R(o.mus), M = LandmarkAssembler.orientPoly(mus);
  A.polyPrism('stone', M, SK, 1.2 - SK, 0xc2bbad, false);
  A.polyPrism('stone', M, 1.2, 10.8, 0xdcd5c8, false);
  A.polyPrism('stone', M, 12.0, o.musTop - 12.0, 0xebe5d9, false);
  flatPoly(A, 'stone', mus, o.musTri, o.musTop, 0xbfb8aa);
  for (const [z0, z1] of [[21, 44], [66, 88]]) for (let z = z0; z <= z1; z += 3.2) for (const y of [3.6, 7.8]) box('glass', -36.1, y, z, 0.14, 2.3, 1.2, 0x9db4c4, 1.2, 1.15);
  for (let k = 0; k < 6; k++) {
    const lz = 47.6 + k * 3.0, [x, , z] = V(-31.0, 0, lz);
    A.frustum('stone', x, 1.2, z, 0.42, 0.42, 0.37, 0.37, 10.6, 12, 0, 0xf0ebe0, 0, 0, false, false);
  }
  rbox('stone', [-31.7, -30.3, 46.4, 63.2], 11.8, 12.8, 0xf0eadf);
  rbox('stone', o.corr, SK, 4.5, 0xd2cbbd);
}

// ── A08 명동대성당 (중구 명동 · 1898 고딕 리바이벌 적벽돌) ───────────────────
// 외곽: 청크 c_1_0 #138(건축물 기반 29점, 길이 71.9m · 신랑 폭 22m · 수랑/내진 폭 31m, 서울시 공개 제원 길이 69m · 폭 28m와 정합) — 원점 = 큐 좌표,
// 방위 ry −2.6245(OSM 본당 #210335697 장변 · 종탑 #1139745172 평균, 정면 NNW). 높이: 본당 용마루 23m(OSM height) · 첨탑 45m + 십자가 47m(OSM height 47).
// 측랑 처마 10.5m · 고창 벽 17.5m · 종루 18~26m · 장미창 반경 · 버트레스 간격 · 창 크기는 공개 사진 비례 추정(approxDims).
// 스테인드글라스는 heritage 버킷 정점색 + gateTimberMaterial(정점색 × 발광) 공유로 야간 채색 발광(신규 재질 0).
const MYEONGDONG_SPEC = { ry: -2.6245, nave: [-11, 11, 3, 28.6], tran: [-15.5, 15.5, -10.5, 3], choir: [-15.5, 15.5, -35.8, -10.5], tower: [-3.3, 4.1, 28.6, 36] };

function buildMyeongdongCathedral(A) {
  const o = MYEONGDONG_SPEC, ry = o.ry, { V, box } = localFrame(A, ry), BR = 0x8a3d2b, GR = 0x9a948b, SL = 0x3e4247;
  const nX = s => [s * Math.cos(ry), 0, -s * Math.sin(ry)], nZ = s => [s * Math.sin(ry), 0, s * Math.cos(ry)], UP = [0, 1, 0];
  const quad = (b, a, c, d, e, n, hex) => { const [r, g, bl] = A.rgb(hex, 1.0); orientedQuad(A.b[b], a, c, d, e, n, r, g, bl, 1, 1); };
  const rb = (b, [x0, x1, z0, z1], y0, y1, hex) => box(b, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, hex);
  // 박공지붕(alongZ: 용마루 Z축) + 양 박공벽(적벽돌)
  const gable = ([x0, x1, z0, z1], yE, yR, alongZ) => {
    if (alongZ) { const m = (x0 + x1) / 2;
      for (const x of [x0, x1]) quad('dark', V(x, yE, z0), V(x, yE, z1), V(m, yR, z1), V(m, yR, z0), UP, SL);
      for (const z of [z0, z1]) quad('stone', V(x0, yE, z), V(x1, yE, z), V(m, yR, z), V(m, yR, z), nZ(z > 0 ? 1 : -1), BR);
    } else { const m = (z0 + z1) / 2;
      for (const z of [z0, z1]) quad('dark', V(x0, yE, z), V(x1, yE, z), V(x1, yR, m), V(x0, yR, m), UP, SL);
      for (const x of [x0, x1]) quad('stone', V(x, yE, z0), V(x, yE, z1), V(x, yR, m), V(x, yR, m), nX(x > 0 ? 1 : -1), BR);
    }
  };
  // 첨두 랜싯 창(스테인드글라스): 벽면 법선 축(ax 'x'|'z')에 얇게
  const GL = [0x2c4f9e, 0xa8262c, 0xd9a632, 0x2f7d4f];
  const lancet = (lx, lz, y, w, h, ax, k) => { box('heritage', lx, y, lz, ax === 'x' ? 0.12 : w, h, ax === 'x' ? w : 0.12, GL[k % 4]); box('stone', lx, y + h, lz, ax === 'x' ? 0.2 : w * 0.6, w * 0.55, ax === 'x' ? w * 0.6 : 0.2, GR); };
  // 장미창: 색유리 부채꼴 16 + 화강석 방사 트레이서리 + 테 (벽면 수직, 법선 n)
  const rose = (lx, y, lz, R, n, ax) => {
    const at = (a, r) => ax === 'z' ? V(lx + Math.cos(a) * r, y + Math.sin(a) * r, lz) : V(lx, y + Math.sin(a) * r, lz + Math.cos(a) * r);
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2; quad('heritage', at(a0, 0.25), at(a0, R), at(a1, R), at(a1, 0.25), n, GL[i % 3]);
      A.beam('stone', ...at(a0, 0.3), ...at(a0, R), 0.12, 0xb9b3a8);
      A.beam('stone', ...at(a0, R), ...at(a1, R), 0.3, 0xb9b3a8); }
    quad('heritage', at(0, 0.3), at(2.1, 0.3), at(4.2, 0.3), at(4.2, 0.3), n, 0xd9a632);
  };
  // 1) 화강석 기단(−1.5m 스커트) + 정면 계단
  for (const p of [o.nave, o.tran, o.choir, o.tower]) rb('stone', [p[0] - 0.5, p[1] + 0.5, p[2] - 0.5, p[3] + 0.5], -1.5, 0.6, 0xa8a39a);
  for (let i = 0; i < 3; i++) box('stone', 0.4, -1.2, 36.9 + i * 0.4, 9 - i * 0.6, 1.6 - i * 0.2, 0.42, 0xb3aea4);
  // 2) 신랑(고창 17.5m · 용마루 23m) + 측랑(처마 10.5m, 외쪽 지붕) + 회색 벽돌 띠
  const [nx0, nx1, nz0, nz1] = o.nave;
  rb('stone', [-5.6, 5.6, -30, nz1], 0.6, 17.5, BR);
  gable([-5.9, 5.9, -30, nz1], 17.5, 23, true);
  for (const s of [-1, 1]) {
    rb('stone', s < 0 ? [nx0, -5.6, nz0, nz1] : [5.6, nx1, nz0, nz1], 0.6, 10.5, BR);
    quad('dark', V(s * 11.4, 10.5, nz0), V(s * 11.4, 10.5, nz1), V(s * 5.6, 13.8, nz1), V(s * 5.6, 13.8, nz0), UP, SL);
    for (const y of [4.2, 10.0]) box('stone', s * 11.04, y, (nz0 + nz1) / 2, 0.12, 0.35, nz1 - nz0, GR);
    for (let z = nz0 + 2.2, k = 0; z < nz1 - 1; z += 4.3, k++) {
      box('stone', s * 11.5, 0.6, z - 2.15, 1.0, 9.6, 0.9, BR);                       // 버트레스
      A.frustum('stone', ...V(s * 11.5, 10.2, z - 2.15), 0.38, 0.38, 0.02, 0.02, 2.2, 4, ry, GR); // 소첨탑
      lancet(s * 11.02, z, 3.0, 1.5, 5.2, 'x', k);
      lancet(s * 5.62, z, 13.8, 1.1, 2.9, 'x', k + 1);                                   // 고창
    }
  }
  // 3) 수랑(박공 용마루 23m, 양 끝 장미창) + 내진·주보랑(처마 10.5m)
  const [tx0, tx1, tz0, tz1] = o.tran, tzm = (tz0 + tz1) / 2;
  rb('stone', [tx0, tx1, tz0 + 1, tz1 - 1], 0.6, 17.5, BR);
  gable([tx0, tx1, tz0 + 0.7, tz1 - 0.7], 17.5, 23, false);
  for (const s of [-1, 1]) { rose(s * 15.56, 12.2, tzm, 3.4, nX(s), 'x'); lancet(s * 15.56, tzm, 2.2, 2.4, 6.2, 'x', 1); }
  rb('stone', o.choir, 0.6, 10.5, BR);
  rb('dark', [o.choir[0] - 0.3, o.choir[1] + 0.3, o.choir[2] - 0.3, -10.5], 10.5, 11.2, SL);
  for (const s of [-1, 1]) for (let z = -33.5, k = 0; z < -12; z += 4.4, k++) { lancet(s * 15.52, z, 2.6, 1.5, 5.0, 'x', k + 2); box('stone', s * 15.9, 0.6, z - 2.2, 0.8, 9.2, 0.8, BR); }
  for (let x = -12.5, k = 0; x < 13; x += 5, k++) lancet(x, -35.84, 2.6, 1.6, 5.0, 'z', k);
  // 4) 정면(신랑 박공 측면 날개) + 종탑: 정문 · 장미창 · 종루 랜싯 루버 · 팔각 첨탑 · 모서리 소첨탑 · 십자가
  const [wx0, wx1, wz0, wz1] = o.tower, tc = (wx0 + wx1) / 2, tw = wx1 - wx0;
  rb('stone', o.tower, 0.6, 26, BR);
  for (const y of [8.2, 18, 25.4]) box('stone', tc, y, (wz0 + wz1) / 2, tw + 0.3, 0.45, wz1 - wz0 + 0.3, GR);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) {
    const cx = sx < 0 ? wx0 : wx1, cz = sz ? wz1 : wz0 + 0.6;
    box('stone', cx, 0.6, cz, 1.2, 25.4, 1.2, BR);
    A.frustum('stone', ...V(cx, 26, cz), 0.6, 0.6, 0.03, 0.03, 4.2, 4, ry, GR);
  }
  box('dark', tc, 0.6, wz1 + 0.02, 2.8, 4.6, 0.2, 0x3a2418);                              // 정문(목재)
  box('stone', tc, 5.2, wz1 + 0.06, 3.4, 1.2, 0.2, GR);
  rose(tc, 11.6, wz1 + 0.12, 2.2, nZ(1), 'z');
  for (const [lx, lz, ax] of [[tc, wz1 + 0.02, 'z'], [tc, wz0 - 0.02, 'z'], [wx0 - 0.02, (wz0 + wz1) / 2, 'x'], [wx1 + 0.02, (wz0 + wz1) / 2, 'x']]) {
    box('dark', lx, 19.2, lz, ax === 'x' ? 0.14 : 2.2, 5.4, ax === 'x' ? 2.2 : 0.14, 0x1e1a18);
    box('stone', lx, 24.6, lz, ax === 'x' ? 0.24 : 1.3, 0.6, ax === 'x' ? 1.3 : 0.24, GR);
  }
  for (const s of [-1, 1]) lancet(s * 7.6, nz1 + 0.02, 3, 1.6, 5.4, 'z', s + 1);
  A.frustum('metal', ...V(tc, 26, (wz0 + wz1) / 2), tw * 0.5, tw * 0.5, 0.08, 0.08, 19, 8, ry + Math.PI / 8, 0x4c5157);
  box('metal', tc, 45, (wz0 + wz1) / 2, 0.22, 2.0, 0.22, 0xc9a54a);
  box('metal', tc, 46.2, (wz0 + wz1) / 2, 1.1, 0.2, 0.22, 0xc9a54a);
  // 5) 야간: 정면·측면 상향 투광 + 정문 · 종루 조명
  box('glow', tc, 0.62, wz1 + 1.2, tw, 0.12, 0.3, 0xffe2b0);
  for (const s of [-1, 1]) box('glow', s * 12.3, 0.62, (nz0 + nz1) / 2, 0.3, 0.12, nz1 - nz0, 0xffe2b0);
  box('glow', tc, 4.9, wz1 + 0.25, 2.4, 0.15, 0.15, 0xffd28a);
}

// ── A07 목동 현대하이페리온 A·B·C (양천구 목동) ─────────────────────────────
// 타워 [cx, cz, 폭, 깊이, 높이, 지반 dy, ry]: OSM way #254298829(A 256m·69F) · #254298828(B 239m·63F) · #254298830(C 201m·54F) 외곽
// 회전 직사각형 맞춤(ODbL), 원점 = 3동 중심 37.526986, 126.874855. 포디움 높이 · 세트백 비율 · 크라운 격자 · 커튼월 칸살은 사진 비례 추정(approxDims).
const HYPERION_TOWERS = [[52.6, -15.9, 41.6, 43.7, 256, 1.0, -0.196], [-18.3, -32.3, 41.4, 39.8, 239, 1.3, -0.175], [-35.1, 48.7, 36.9, 45.2, 201, 4.1, -0.183]];

function buildHyperion(A) {
  for (const [cx, cz, w, d, h, dy, ry] of HYPERION_TOWERS) {
    const cs = Math.cos(ry), sn = Math.sin(ry), hs = h * 0.88, y1 = dy + hs;
    const at = (lx, lz) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs];
    A.box('stone', cx, dy - 5, cz, w + 5, 23, d + 5, ry, 0xd8d2c6, 4, 4.5);                 // 저층 상가 포디움(지반 −5m 스커트)
    A.box('glass', cx, dy + 18, cz, w, hs - 18, d, ry, 0x8ea8bf, 3.2, 3.5);                 // 커튼월 본체
    A.box('glass', cx, y1, cz, w * 0.84, h * 0.06, d * 0.84, ry, 0x9db6cb, 3.2, 3.5);       // 세트백 상층
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [px, pz] = at(sx * w / 2, sz * d / 2), [kx, kz] = at(sx * w * 0.4, sz * d * 0.4);
      A.box('stone', px, dy + 18, pz, 2.6, hs - 18, 2.6, ry, 0xe6dfd2);                     // 모서리 석재 피어
      A.box('metal', kx, y1, kz, 1.4, h * 0.12, 1.4, ry, 0xb7c0c9);                         // 크라운 격자 기둥
    }
    for (let y = dy + 18 + 34.5; y < y1 - 4; y += 35) A.box('stone', cx, y, cz, w + 0.6, 1.0, d + 0.6, ry, 0xe6dfd2); // 피난층 띠
    for (const [k, hy] of [[1, 0.94], [0.84, 0.99]]) A.box('metal', cx, dy + h * hy, cz, w * k * 0.84 + 1, 1.3, d * k * 0.84 + 1, ry, 0xb7c0c9);
    A.box('glow', cx, y1 - 0.6, cz, w + 0.4, 0.5, d + 0.4, ry, 0xdbeafe);                     // 야간 상층 띠 조명
    A.box('glow', cx, dy + h - 0.4, cz, w * 0.7, 0.4, d * 0.7, ry, 0xffffff);
    A.box('accent', cx, dy + h, cz, 0.6, 3, 0.6, 0, 0xd02a2a);                                // 항공 장애등 마스트
  }
}

function buildSungnyemun(A) { buildHanyangGate(A, HANYANG_GATE_SPECS.sungnyemun); }
function buildHeunginjimun(A) { buildHanyangGate(A, HANYANG_GATE_SPECS.heunginjimun); }

const BUILDERS = {
  'sungnyemun': buildSungnyemun,
  'heunginjimun': buildHeunginjimun,
  'dokripmun': buildDokripmun,
  'cgp-gate': buildCgpGate,
  'daehanmun': buildDaehanmun,
  'seokjojeon': buildSeokjojeon,
  'myeongdong-cathedral': buildMyeongdongCathedral,
  'hyperion': buildHyperion,
  'seoul-forest': buildSeoulForest,
  'peace-gate': buildPeaceGate,
  'botanic-greenhouse': buildBotanicGreenhouse,
  'lotte-tower': buildLotteTower,
  'namsan-tower': buildNamsanTower,
  '63-building': build63Building,
  'ifc-parc1': buildIfc,
  'parc1': buildParc1,
  'gwanghwamun': buildGwanghwamun,
  'ddp': buildDdp,
  'seoul-station': buildSeoulStation,
  'assembly': buildAssembly,
  'city-hall': buildCityHall,
  'sac': buildSac,
  'coex': buildCoex,
  'jamsil-stadium': buildJamsilStadium,
  'sebit': buildSebit,
  'worldcup': buildWorldCup,
  'cheongwadae': buildCheongwadae,
  'gocheok-dome': buildGocheokDome,
};

// 원거리(2.4km~24km) 서울 스카이라인 전용 1-Draw-Call 경량 실루엣 빌더
function buildFarSilhouette(id, mat) {
  const A = new LandmarkAssembler();
  if (id === 'lotte-tower') {
    A.frustum('glass', 0, 0, 0, 32, 32, 12, 12, 472, 8, 0, 0xdcebf7);
    A.frustum('glass', 0, 472, 0, 12, 12, 2.5, 2.5, 83, 8, 0, 0xe8f4ff);
  } else if (id === 'namsan-tower') {
    A.frustum('glass', 0, 0, 0, 6.2, 6.2, 5.2, 5.2, 138, 10, 0, 0xe4e0d8);
    A.frustum('glass', 0, 138, 0, 19.5, 19.5, 18.0, 18.0, 32, 12, 0, 0x628eb8);
    A.frustum('glass', 0, 170, 0, 2.8, 2.8, 0.5, 0.5, 67, 6, 0, 0xdce4ec);
  } else if (id === '63-building') {
    A.frustum('glass', 0, 0, 0, 28, 15, 19, 10, 249, 4, -0.38 + Math.PI * 0.25, 0xf2c95d);
  } else if (id === 'ifc-parc1') {
    A.frustum('glass', -5, 0, 86, 26, 26, 22, 22, 284, 4, 0.55, 0x9ab8d4);
    A.frustum('glass', 49, 0, -56, 24, 24, 21, 21, 185, 4, 0.22, 0xb8cee4);
    A.frustum('glass', 102, 0, 12, 25, 21, 21, 17, 199, 6, 0.22, 0xd8d6ce);
  } else if (id === 'parc1') {
    A.box('glass', -28, 0, 24, 34, 333, 34, -0.35, 0xc2d8ee);
    A.box('glass', 34, 0, -22, 30, 256, 30, -0.35, 0xc81e1e);
  } else if (id === 'hyperion') {
    for (const [cx, cz, w, d, h, dy, ry] of HYPERION_TOWERS) A.box('glass', cx, dy - 5, cz, w, h + 5, d, ry, 0x9db2c6);
  } else if (id === 'coex') {
    A.frustum('glass', 72, 0, 84, 28, 28, 13, 13, 228, 8, 0.32, 0x8eaac4);
  } else if (id === 'jamsil-stadium') {
    A.ringShell('glass', 0, 12, 0, 74, 96, 92, 118, 28, 20, 0.84, 0, 0xf2efe8);
  } else if (id === 'gocheok-dome') {
    const o = GOCHEOK_SPEC;
    const R = LandmarkAssembler.orientPoly(GOCHEOK_DOME_OUTLINE, o.wallK);
    A.polyPrism('glass', R, o.skirt, o.eaveY - o.skirt, 0xc6ccd3, false);
    A.polyDome('glass', R, o.eaveY, o.top - o.eaveY, o.apex[0], o.apex[1], 5, 0xc3cbd4, 0xeef2f6, o.expo);
  } else if (id === 'worldcup') {
    A.ringShell('glass', 0, 8, 0, 52, 110, 54, 114, 30, 8, 0.90, Math.PI / 8, 0xf8fafc);
  } else {
    return null;
  }
  const geo = A.b.glass.toGeometry();
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// ── 동적 충돌 폴리곤 생성 (광화문 3홍예문 보행 통과 포함) ────────────────
function makeRectFootprint(cx, cz, hw, hd, top) {
  const pts = new Float32Array([
    cx - hw, cz - hd,
    cx + hw, cz - hd,
    cx + hw, cz + hd,
    cx - hw, cz + hd,
  ]);
  return { pts, x0: cx - hw, z0: cz - hd, x1: cx + hw, z1: cz + hd, top, _landmark: true };
}

// 로컬 직사각형(lx0..lx1, lz0..lz1)을 ry 회전 후 세계 AABB 충돌 박스로 변환 (ry = k·π/2이면 정확)
function rotRectFootprint(x, z, lx0, lx1, lz0, lz1, ry, top) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [lx, lz] of [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]]) {
    const wx = lx * cs + lz * sn, wz = -lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  }
  return makeRectFootprint(x + (x0 + x1) * 0.5, z + (z0 + z1) * 0.5, (x1 - x0) * 0.5, (z1 - z0) * 0.5, top);
}

// 임의 ry 회전 사각형 → 정확한 폴리곤 pts + 세계 AABB (A02 독립문 39.6° 사선 배치용)
function rotPolyFootprint(x, z, lx0, lx1, lz0, lz1, ry, top) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const pts = new Float32Array(8);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]].forEach(([lx, lz], j) => {
    const wx = pts[j * 2] = x + lx * cs + lz * sn;
    const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  });
  return { pts, x0, x1, z0, z1, top, _landmark: true };
}

// 임의 ry 회전 로컬 다각형 [[lx,lz],...] → 세계 폴리곤 pts + AABB (A04 세계평화의문 오목 날개 끝 본체)
function localPolyFootprint(x, z, local, ry, top) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const pts = new Float32Array(local.length * 2);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  local.forEach(([lx, lz], j) => {
    const wx = pts[j * 2] = x + lx * cs + lz * sn;
    const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  });
  return { pts, x0, x1, z0, z1, top, _landmark: true };
}

// A01 숭례문·흥인지문: 홍예문 통로(-passW/2..+passW/2)를 비우고 좌우 육축·성곽 날개·옹성 호만 충돌 처리
function buildHanyangGateFootprints(x, z, gy, o) {
  const ry = o.ry, hw = o.baseW * 0.5, hd = o.baseD * 0.5, hp = o.passW * 0.5;
  const top = gy + o.baseTop;
  const out = [
    rotRectFootprint(x, z, -hw, -hp, -hd, hd, ry, gy + o.roof2.y + o.roof2.h),
    rotRectFootprint(x, z, hp, hw, -hd, hd, ry, gy + o.roof2.y + o.roof2.h),
  ];
  for (const wg of o.wings) {
    const a = wg.dir * (hw - 0.2), b = wg.dir * (hw + wg.len - 0.2);
    out.push(rotRectFootprint(x, z, Math.min(a, b), Math.max(a, b), -3.8, 2.2, ry, top - 0.4));
  }
  if (o.ongseong) {
    const og = o.ongseong;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (let i = 0; i < og.segs; i++) {
      const a = og.a0 + (og.a1 - og.a0) * (i / og.segs);
      const b = og.a0 + (og.a1 - og.a0) * ((i + 1) / og.segs);
      const pts = new Float32Array(8);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [j, angle, radius] of [
        [0, a, og.r], [1, b, og.r], [2, b, og.r - 0.25 - og.thick], [3, a, og.r - 0.25 - og.thick],
      ]) {
        const lx = Math.cos(angle) * radius, lz = hd + Math.sin(angle) * radius;
        const wx = pts[j * 2] = x + lx * cs + lz * sn;
        const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
        x0 = Math.min(x0, wx); x1 = Math.max(x1, wx);
        z0 = Math.min(z0, wz); z1 = Math.max(z1, wz);
      }
      out.push({ pts, x0, x1, z0, z1, top: gy + og.h + 0.75, _landmark: true });
    }
  }
  return out;
}

function buildLandmarkFootprints(lm, gy) {
  const { id, x, z, h } = lm;
  if (HANYANG_GATE_SPECS[id]) return buildHanyangGateFootprints(x, z, gy, HANYANG_GATE_SPECS[id]);
  if (id === 'dokripmun') {
    // A02: 홍예문 통로(-passW/2..+passW/2)를 비우고 좌우 육축 + 영은문 주초만 충돌 처리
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
    // A04: 중앙 통로(|lx| < passHW − 0.35)와 양면 진입 홈을 비우고 오목 끝단 본체 2동 + 성화대 기단만 충돌 처리
    const o = PEACE_GATE_SPEC, f = o.flame;
    return [
      localPolyFootprint(x, z, peaceGateBlockPts(-1, -0.35), o.ry, gy + o.bodyTop + 0.65),
      localPolyFootprint(x, z, peaceGateBlockPts(1, -0.35), o.ry, gy + o.bodyTop + 0.65),
      rotPolyFootprint(x, z, -3.1, 3.1, f.lz - 3.1, f.lz + 3.1, o.ry, gy + f.y0 + 7.5),
    ];
  }
  if (id === 'daehanmun') {
    // A09: 3칸 판문 통로를 열어 두고 원기둥 12본만 충돌 처리 (기단·계단은 보행)
    const o = DAEHANMUN_SPEC, out = [];
    for (const lx of o.colX) for (const lz of o.colZ) out.push(rotPolyFootprint(x, z, lx - 0.38, lx + 0.38, lz - 0.38, lz + 0.38, o.ry, gy + o.D + o.colH));
    return out;
  }
  if (id === 'myeongdong-cathedral') {
    const o = MYEONGDONG_SPEC, r = ([x0, x1, z0, z1], h) => rotPolyFootprint(x, z, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, o.ry, gy + h);
    return [r(o.nave, 23), r(o.tran, 23), r(o.choir, 23), r(o.tower, 47)];
  }
  if (id === 'seokjojeon') {
    // A09: 석조전 본체(베란다 열주선 포함)·측면/정면 포티코·서관(OSM 기반 41점 다각형)·서단 통로 (정면 계단·분수 정원은 보행)
    const o = SEOKJOJEON_SPEC, t = gy + 17.5, r = ([x0, x1, z0, z1], top) => rotPolyFootprint(x, z, x0, x1, z0, z1, o.ry, top);
    return [r(o.ver, t), r(o.porS, t), r(o.porW, t), r(o.porE, t), r(o.corr, gy + 4.5), localPolyFootprint(x, z, o.mus, o.ry, gy + o.musTop)];
  }
  if (id === 'cgp-gate') {
    // A10: 중앙 아치 통로(받침대 사이 ±10.6m)를 비우고 아치 받침대·매표 키오스크·양단 화단만 회전 폴리곤 충돌 처리
    const o = CGP_GATE_SPEC, pd = o.pedestal, kk = o.kiosk, pl = o.planter, out = [];
    for (const s of [-1, 1]) {
      const fx = s * o.footX, kx = s * kk.x;
      out.push(rotPolyFootprint(x, z, fx - pd.w / 2, fx + pd.w / 2, -pd.d / 2, pd.d / 2, o.ry, gy + pd.top + 0.22));
      out.push(rotPolyFootprint(x, z, kx - kk.w / 2 - 0.1, kx + kk.w / 2 + 0.1, kk.z - kk.d / 2 - 0.1, kk.z + kk.d / 2 + 0.1, o.ry, gy + kk.h + 0.6));
      out.push(rotPolyFootprint(x, z, Math.min(s * pl.x0, s * pl.x1), Math.max(s * pl.x0, s * pl.x1), -pl.d / 2, pl.d / 2, o.ry, gy + pl.h + 0.6));
    }
    return out;
  }
  // A10: 서울숲 보행교·호안은 보행 데크/지형 추종이라 충돌 없음 (기본 28m 박스 차단 방지)
  if (id === 'seoul-forest') return [];
  if (id === 'botanic-greenhouse') {
    // A05: 원형 기단(R0 + 1.4m) 48각 폴리곤 충돌 — 외곽 광장·호수원 보행로는 그대로 개방
    const o = BOTANIC_SPEC, r = o.R0 + 1.4, pts = new Float32Array(o.segs * 2);
    for (let i = 0; i < o.segs; i++) {
      const a = (i / o.segs) * Math.PI * 2;
      pts[i * 2] = x + Math.cos(a) * r;
      pts[i * 2 + 1] = z + Math.sin(a) * r;
    }
    return [{ pts, x0: x - r, x1: x + r, z0: z - r, z1: z + r, top: gy + o.rimY, _landmark: true }];
  }
  if (id === 'gocheok-dome') {
    // A03: OSM 외곽 34점 폴리곤(기단 k=1.03) 그대로 충돌 처리 (타원 AABB 대비 외곽 광장 보행 공간 보존)
    const R = LandmarkAssembler.orientPoly(GOCHEOK_DOME_OUTLINE, GOCHEOK_DOME_PLINTH_SCALE);
    const pts = new Float32Array(R.length * 2);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    R.forEach(([lx, lz], j) => {
      const wx = pts[j * 2] = x + lx, wz = pts[j * 2 + 1] = z + lz;
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
      if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
    });
    return [{ pts, x0, x1, z0, z1, top: gy + h, _landmark: true }];
  }
  if (id === 'gwanghwamun') {
    // 3개 홍예문 통로(-9.8..-5.8, -2.8..+2.8, +5.8..+9.8)를 비워 플레이어 보행 통과 허용
    return [
      makeRectFootprint(x - 16.9, z, 7.1, 5.8, gy + h),
      makeRectFootprint(x - 4.3, z, 1.5, 5.8, gy + h),
      makeRectFootprint(x + 4.3, z, 1.5, 5.8, gy + h),
      makeRectFootprint(x + 16.9, z, 7.1, 5.8, gy + h),
    ];
  }
  if (id === 'ifc-parc1') {
    return [
      makeRectFootprint(x - 5, z + 86, 24, 24, gy + 284),
      makeRectFootprint(x + 11, z - 32, 22, 22, gy + 176),
      makeRectFootprint(x + 49, z - 56, 22, 22, gy + 185),
      makeRectFootprint(x + 102, z + 12, 22, 20, gy + 199),
    ];
  }
  if (id === 'hyperion') return HYPERION_TOWERS.map(([cx, cz, w, d, h, dy, ry]) => rotRectFootprint(x + cx, z + cz, -w / 2 - 2.5, w / 2 + 2.5, -d / 2 - 2.5, d / 2 + 2.5, ry, gy + dy + h));
  if (id === 'parc1') {
    return [
      makeRectFootprint(x - 28, z + 24, 18, 18, gy + 333),
      makeRectFootprint(x + 34, z - 22, 16, 16, gy + 256),
    ];
  }
  if (id === 'coex') {
    return [
      makeRectFootprint(x - 18, z - 20, 44, 34, gy + 28),
      makeRectFootprint(x + 72, z + 84, 22, 22, gy + 228),
    ];
  }
  if (id === 'sebit') {
    return [
      makeRectFootprint(x - 34, z + 28, 22, 22, gy + 24),
      makeRectFootprint(x + 42, z - 22, 18, 18, gy + 19),
      makeRectFootprint(x - 36, z - 34, 14, 14, gy + 15),
    ];
  }
  const radMap = {
    'lotte-tower': [36, 36],
    'namsan-tower': [25, 25],
    '63-building': [26, 17],
    'ddp': [50, 28],
    'seoul-station': [52, 26],
    'assembly': [46, 36],
    'city-hall': [38, 34],
    'sac': [36, 36],
    'jamsil-stadium': [98, 84],
    'worldcup': [98, 88],
    'cheongwadae': [38, 15],
  };
  const [hw, hd] = radMap[id] || [28, 28];
  return [makeRectFootprint(x, z, hw, hd, gy + h)];
}

export function createLandmarkManager({
  scene,
  origin = SEOUL_ORIGIN,
  heightAt,
  hasTerrainAt = null,
  coll = null,
  zeroHitch = null,
  pbrSource = null,
  onToast = null,
} = {}) {
  const curOrigin = origin || SEOUL_ORIGIN;
  const toX = lon => (lon - curOrigin.lon) * curOrigin.kx;
  const toZ = lat => -(lat - curOrigin.lat) * curOrigin.kz;

  const glassTex = createGlassFacadeTextures();
  const mats = createSharedMaterials(glassTex);
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  const allMats = [...Object.values(mats), farMat];

  // Poly Haven CC0 PBR 노멀/거칠기 아틀라스 공유 바인딩 (추가 VRAM 0 · 추가 Draw Call 0 · 무누수 분리)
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
  const srcMats = pbrSource?.mats;
  if (srcMats) {
    bindSharedPbr(mats.stone, 'normalMap', srcMats.wall?.normalMap);
    bindSharedPbr(mats.stone, 'roughnessMap', srcMats.wall?.roughnessMap);
    bindSharedPbr(mats.heritage, 'normalMap', srcMats.shop?.normalMap);
    bindSharedPbr(mats.heritage, 'roughnessMap', srcMats.shop?.roughnessMap);
    bindSharedPbr(mats.accent, 'normalMap', srcMats.wall?.normalMap);
    bindSharedPbr(mats.accent, 'roughnessMap', srcMats.wall?.roughnessMap);
    bindSharedPbr(mats.glass, 'normalMap', srcMats.glass?.normalMap);
    bindSharedPbr(mats.glass, 'roughnessMap', srcMats.glass?.roughnessMap);
    bindSharedPbr(mats.metal, 'normalMap', srcMats.glass?.normalMap);
    bindSharedPbr(mats.metal, 'roughnessMap', srcMats.glass?.roughnessMap);
  }

  const root = new THREE.Group();
  root.name = 'seoul-hero-landmarks';
  scene.add(root);

  // 같은 지오메트리 버킷을 쓰고, 청기와와 역광 누각에만 별도 채움색을 적용한다.
  const blueRoofMaterial = mats.heritage.clone();
  blueRoofMaterial.emissive.setHex(0x193d78);
  const gateTimberMaterial = mats.heritage.clone();
  gateTimberMaterial.emissive.setHex(0xffffff);
  gateTimberMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;');
  };
  allMats.push(blueRoofMaterial, gateTimberMaterial);

  // Zero-GC 프러스텀 컬링 스크래치
  const _projMat = new THREE.Matrix4();
  const _frustum = new THREE.Frustum();
  const _sphere = new THREE.Sphere();

  const entries = [];
  const footprints = [];

  for (const meta of SEOUL_TOP15_META) {
    const builder = BUILDERS[meta.id];
    if (!builder) continue;
    const x = toX(meta.lon);
    const z = toZ(meta.lat);
    const demY = LANDMARK_DEM_Y[meta.id] ?? 24;

    const asm = new LandmarkAssembler();
    builder(asm);
    const heritage = meta.id === 'cheongwadae' ? blueRoofMaterial
      : meta.id === 'gwanghwamun' || meta.id === 'myeongdong-cathedral' ? gateTimberMaterial : mats.heritage;
    const nearGroup = asm.buildGroup({ ...mats, heritage }, `lm-near-${meta.id}`, true);
    if (meta.id === 'peace-gate') {
      for (const mesh of nearGroup.children) mesh.castShadow = mesh.material === mats.stone;
    }
    if (meta.id === 'botanic-greenhouse') {
      for (const mesh of nearGroup.children) mesh.castShadow = mesh.material === mats.accent;
    }
    nearGroup.position.set(x, demY, z);
    nearGroup.visible = false;
    root.add(nearGroup);

    const farMesh = meta.far ? buildFarSilhouette(meta.id, farMat) : null;
    if (farMesh) {
      farMesh.name = `lm-far-${meta.id}`;
      farMesh.position.set(x, demY, z);
      farMesh.visible = false;
      root.add(farMesh);
    }

    const entry = {
      ...meta,
      x,
      z,
      demY,
      y: demY,
      demSynced: !!meta.water,
      nearRadius: meta.near ?? 2300,
      farRadius: 24000,
      boundR: Math.max(meta.r, meta.h * 0.55) + 30,
      nearGroup,
      farMesh,
    };
    entries.push(entry);

    entry.footprints = buildLandmarkFootprints(entry, demY);
    footprints.push(...entry.footprints);
  }

  if (coll && footprints.length) {
    coll.addExtra(footprints);
  }

  // 부팅/지연 로드 시 반투명 Cutaway 셰이더 변형 사전 예열 (런타임 토글 히치 0)
  if (zeroHitch?.prewarmShaders) {
    zeroHitch.prewarmShaders(allMats, [glassTex.map, glassTex.emissiveMap], allMats);
  }

  let cutaway = false;
  let lastTodId = 'noon';

  function setTod(preset) {
    if (!preset) return;
    lastTodId = preset.id || 'noon';
    mats.glass.emissiveIntensity = (preset.glassGlow ?? 0.06) * 1.15;
    mats.stone.emissiveIntensity = lastTodId === 'night' ? 0.14 : lastTodId === 'sunset' ? 0.04 : 0.0;
    mats.metal.emissiveIntensity = lastTodId === 'night' ? 0.09 : lastTodId === 'sunset' ? 0.03 : 0.0;
    mats.heritage.emissiveIntensity = lastTodId === 'night' ? 0.24 : lastTodId === 'sunset' ? 0.12 : 0.0;
    blueRoofMaterial.emissiveIntensity = lastTodId === 'night' ? 0.32 : lastTodId === 'sunset' ? 0.14 : 0;
    gateTimberMaterial.emissiveIntensity = lastTodId === 'night' ? 0.42 : 0.32;
    mats.glow.emissiveIntensity = lastTodId === 'night' ? 1.85 : lastTodId === 'sunset' ? 1.15 : lastTodId === 'morning' ? 0.35 : 0.18;
  }

  function setCutaway(on) {
    const next = !!on;
    if (cutaway === next) return cutaway;
    cutaway = next;
    for (const m of allMats) {
      if (m.transparent !== cutaway) {
        m.transparent = cutaway;
        m.needsUpdate = true;
      }
      m.opacity = cutaway ? 0.34 : 1.0;
      m.depthWrite = !cutaway;
    }
    return cutaway;
  }

  function update(pos, camera = null, elapsed = 0) {
    if (!pos) return;
    let frustum = null;
    if (camera?.isCamera) {
      if (zeroHitch) {
        frustum = zeroHitch.updateFrustum(camera);
      } else {
        camera.updateMatrixWorld();
        _projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum = _frustum.setFromProjectionMatrix(_projMat);
      }
    }

    const px = pos.x, pz = pos.z;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const dx = e.x - px, dz = e.z - pz;
      const distanceSquared = dx * dx + dz * dz;
      const isNear = distanceSquared < e.nearRadius * e.nearRadius;

      if (isNear && !e.water && !e.demSynced && heightAt) {
        if (!hasTerrainAt || hasTerrainAt(e.x, e.z)) {
          const liveY = heightAt(e.x, e.z);
          const deltaY = liveY - e.y;
          for (const fp of e.footprints) fp.top += deltaY;
          e.y = liveY;
          e.nearGroup.position.y = liveY;
          if (e.farMesh) e.farMesh.position.y = liveY;
          e.demSynced = true;
        }
      }
      if (e.water && isNear) {
        e.nearGroup.position.y = e.demY + Math.sin(elapsed * 1.3) * 0.06;
      }

      let inView = true;
      const isFar = !isNear && e.farMesh && distanceSquared < e.farRadius * e.farRadius;
      if (frustum && (isNear || isFar)) {
        _sphere.center.set(e.x, e.y + e.h * 0.5, e.z);
        _sphere.radius = e.boundR;
        inView = frustum.intersectsSphere(_sphere);
      }

      e.nearGroup.visible = isNear && inView;
      if (e.farMesh) {
        e.farMesh.visible = isFar && inView;
      }
    }
  }

  function stats() {
    let nearVis = 0, farVis = 0;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].nearGroup.visible) nearVis++;
      if (entries[i].farMesh?.visible) farVis++;
    }
    return { total: entries.length, nearVis, farVis, cutaway, tod: lastTodId };
  }

  function dispose() {
    scene.remove(root);
    for (const e of entries) {
      for (const child of e.nearGroup.children) child.geometry?.dispose?.();
      if (e.farMesh) e.farMesh.geometry?.dispose?.();
    }
    // 공유 차용한 streamer PBR 텍스처는 소유권이 streamer에 있으므로 슬롯만 분리(dispose 금지)
    for (const detach of borrowedBindings) detach();
    glassTex.map?.dispose?.();
    glassTex.emissiveMap?.dispose?.();
    for (const m of allMats) m.dispose();
    if (coll?.extra) {
      for (const fp of footprints) {
        const index = coll.extra.indexOf(fp);
        if (index !== -1) coll.extra.splice(index, 1);
      }
    }
  }

  return {
    root,
    entries,
    mats,
    setTod,
    setCutaway,
    update,
    stats,
    dispose,
    get(id) { return entries.find(e => e.id === id) || null; },
  };
}
