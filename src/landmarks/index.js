// T16 서울 핵심 랜드마크 히어로 모델 Top 15 (7종 공유 PBR 재질 버킷 · 테이퍼/돔/처마/트러스 복합 조형 · 2-Tier LOD · Zero-GC · 무누수)
import * as THREE from '../three-ns.js';
import { SEOUL_ORIGIN } from '../districts.js';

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
];

// ── 공유 커튼월 PBR 텍스처 + 야간 오피스 발광 아틀라스 (단 2 텍스처) ──────────
function createGlassFacadeTextures() {
  const S = 256, N = 4, B = S / N;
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
      const seed = ((r * 31 + c * 17 + 9) * 1103515245) >>> 0;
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

      if ((seed % 100) < 58) {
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
    stone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.80, metalness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({
      map: glassTex.map,
      emissiveMap: glassTex.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.08,
      vertexColors: true,
      roughness: 0.16,
      metalness: 0.36,
    }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.72 }),
    heritage: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffe0ad),
      emissiveIntensity: 0.0,
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.14,
    }),
    accent: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.10 }),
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
  box(bucket, cx, y0, cz, w, h, d, ry, hex, bayW = 0, floorH = 0) {
    const g = this.b[bucket];
    const hx = w * 0.5, hz = d * 0.5, y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const p00 = pt(-hx, y0, -hz), p10 = pt(hx, y0, -hz), p11 = pt(hx, y0, hz), p01 = pt(-hx, y0, hz);
    const q00 = pt(-hx, y1, -hz), q10 = pt(hx, y1, -hz), q11 = pt(hx, y1, hz), q01 = pt(-hx, y1, hz);
    const uW = bayW > 0 ? w / (bayW * 4) : 0;
    const uD = bayW > 0 ? d / (bayW * 4) : 0;
    const vH = floorH > 0 ? h / (floorH * 4) : 0;

    const [rF, gF, bF] = this.rgb(hex, 1.0);
    const [rB, gB, bB] = this.rgb(hex, 0.94);
    const [rL, gL, bL] = this.rgb(hex, 0.89);
    const [rR, gR, bR] = this.rgb(hex, 0.92);
    const [rT, gT, bT] = this.rgb(hex, 1.05);

    g.pushQuad(...p01, ...p11, ...q11, ...q01, rF, gF, bF, uW, vH);
    g.pushQuad(...p10, ...p00, ...q00, ...q10, rB, gB, bB, uW, vH);
    g.pushQuad(...p00, ...p01, ...q01, ...q00, rL, gL, bL, uD, vH);
    g.pushQuad(...p11, ...p10, ...q10, ...q11, rR, gR, bR, uD, vH);
    g.pushQuad(...q01, ...q11, ...q10, ...q00, rT, gT, bT, 0, 0);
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
    const vH = floorH > 0 ? h / (floorH * 4) : 0;
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const p0 = bPts[i], p1 = bPts[j], q1 = tPts[j], q0 = tPts[i];
      const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      const uS = bayW > 0 ? segLen / (bayW * 4) : 0;
      const shade = 0.88 + 0.12 * Math.abs(Math.cos((i / segs) * Math.PI * 2));
      const [r, gr, bl] = this.rgb(hex, shade);
      g.pushQuad(...p1, ...p0, ...q0, ...q1, r, gr, bl, uS, vH);
    }
    if (capTop) {
      const [rT, gT, bT] = this.rgb(hex, 1.04);
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        g.pushTri(cx, y1, cz, ...tPts[j], ...tPts[i], rT, gT, bT);
      }
    }
    if (capBot) {
      const [rB, gB, bB] = this.rgb(hex, 0.78);
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        g.pushTri(cx, y0, cz, ...bPts[i], ...bPts[j], rB, gB, bB);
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
    const vH = floorH > 0 ? h / (floorH * 4) : 0;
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
      const uS = bayW > 0 ? segLen / (bayW * 4) : 0;
      const [r, gr, bl] = this.rgb(hex, 0.95);
      const [ri, gi, bi] = this.rgb(hex, 0.85);
      g.pushQuad(...bo1, ...bo0, ...to0, ...to1, r, gr, bl, uS, vH);
      g.pushQuad(...bi0, ...bi1, ...ti1, ...ti0, ri, gi, bi, uS, vH);
      g.pushQuad(...to1, ...to0, ...ti0, ...ti1, r, gr, bl, 0, 0);
      if (i === 0) g.pushQuad(...bi0, ...bo0, ...to0, ...ti0, ri, gi, bi, 0, 0);
      if (i === segs - 1) g.pushQuad(...bo1, ...bi1, ...ti1, ...to1, ri, gi, bi, 0, 0);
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
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const bo0 = pt(rOut0, a0, y0), bo1 = pt(rOut0, a1, y0);
      const to0 = pt(rOut1, a0, y1), to1 = pt(rOut1, a1, y1);
      const bi0 = pt(rIn0, a0, y0), bi1 = pt(rIn0, a1, y0);
      const ti0 = pt(rIn1, a0, y1), ti1 = pt(rIn1, a1, y1);
      g.pushQuad(...bo1, ...bo0, ...to0, ...to1, rO, gO, bO);
      g.pushQuad(...bi0, ...bi1, ...ti1, ...ti0, rI, gI, bI);
      g.pushQuad(...to1, ...to0, ...ti0, ...ti1, rT, gT, bT);
      g.pushQuad(...bi1, ...bi0, ...bo0, ...bo1, rI, gI, bI);
    }
  }
  // 타원 돔 (국회의사당, 구 서울역, 시청 도서관, 더현대 아트리움)
  dome(bucket, cx, y0, cz, rx, ryH, rz, segs, rings, hex) {
    const g = this.b[bucket];
    const [rC, gC, bC] = this.rgb(hex, 1.0);
    for (let j = 0; j < rings; j++) {
      const phi0 = (j / rings) * (Math.PI * 0.5);
      const phi1 = ((j + 1) / rings) * (Math.PI * 0.5);
      const yA = y0 + Math.sin(phi0) * ryH, yB = y0 + Math.sin(phi1) * ryH;
      const cA = Math.cos(phi0), cB = Math.cos(phi1);
      const sh = 0.88 + 0.14 * (j / rings);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const p00 = [cx + Math.cos(a0) * rx * cA, yA, cz + Math.sin(a0) * rz * cA];
        const p10 = [cx + Math.cos(a1) * rx * cA, yA, cz + Math.sin(a1) * rz * cA];
        const p11 = [cx + Math.cos(a1) * rx * cB, yB, cz + Math.sin(a1) * rz * cB];
        const p01 = [cx + Math.cos(a0) * rx * cB, yB, cz + Math.sin(a0) * rz * cB];
        if (j === rings - 1) {
          g.pushTri(...p10, ...p00, cx, y0 + ryH, cz, rC * sh, gC * sh, bC * sh);
        } else {
          g.pushQuad(...p10, ...p00, ...p01, ...p11, rC * sh, gC * sh, bC * sh);
        }
      }
    }
  }
  // 한국 전통 팔작지붕 (광화문, 청와대, 남산 팔각정)
  koreanRoof(cx, y0, cz, w, d, h, ry, tileHex, eaveHex, ridgeHex) {
    const hw = w * 0.5, hd = d * 0.5;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    // 처마 단청 공포 띠
    this.box('heritage', cx, y0 - 0.65, cz, w * 0.84, 0.7, d * 0.84, ry, eaveHex);
    const g = this.b.heritage;
    const [rt, gt, bt] = this.rgb(tileHex, 1.0);
    const [rs, gs, bs] = this.rgb(tileHex, 0.90);
    const [ru, gu, bu] = this.rgb(tileHex, 0.72);
    const rw = Math.max(2, w * 0.42);
    const lift = 0.65; // 추녀 처마 반전 곡률
    const e00 = pt(-hw, y0 + lift, -hd), e10 = pt(hw, y0 + lift, -hd);
    const e11 = pt(hw, y0 + lift, hd), e01 = pt(-hw, y0 + lift, hd);
    const em0 = pt(0, y0, -hd * 0.95), em1 = pt(0, y0, hd * 0.95);
    const rL = pt(-rw * 0.5, y0 + h, 0), rR = pt(rw * 0.5, y0 + h, 0);

    // 전면·후면 처마 반전 사면
    g.pushTri(...e01, ...em1, ...rL, rt, gt, bt);
    g.pushTri(...em1, ...e11, ...rR, rt, gt, bt);
    g.pushTri(...em1, ...rR, ...rL, rt, gt, bt);
    g.pushTri(...e10, ...em0, ...rR, rs, gs, bs);
    g.pushTri(...em0, ...e00, ...rL, rs, gs, bs);
    g.pushTri(...em0, ...rL, ...rR, rs, gs, bs);
    // 좌·우 합각 사면
    g.pushTri(...e00, ...e01, ...rL, rs, gs, bs);
    g.pushTri(...e11, ...e10, ...rR, rs, gs, bs);
    // 지붕 처마 밑면
    g.pushQuad(...e11, ...e01, ...e00, ...e10, ru, gu, bu);
    // 용마루 용두
    this.box('heritage', cx, y0 + h - 0.15, cz, rw + 1.2, 0.65, 0.8, ry, ridgeHex);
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

    g.pushQuad(...a0, ...a1, ...b1, ...b0, r, gr, bl);
    g.pushQuad(...a1, ...a2, ...b2, ...b1, r * 0.9, gr * 0.9, bl * 0.9);
    g.pushQuad(...a2, ...a3, ...b3, ...b2, r * 0.85, gr * 0.85, bl * 0.85);
    g.pushQuad(...a3, ...a0, ...b0, ...b3, r * 0.95, gr * 0.95, bl * 0.95);
  }
  // 파라메트릭 곡면 셸 (DDP · 서울시청 웨이브 · COEX 웨이브 · KTX 역 지붕)
  curvedShell(bucket, cx, y0, cz, lenX, lenZ, thick, segX, segZ, ry, hFn, hex) {
    const g = this.b[bucket];
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const [rT, gT, bT] = this.rgb(hex, 1.02);
    const [rB, gB, bB] = this.rgb(hex, 0.78);
    const [rE, gE, bE] = this.rgb(hex, 0.9);
    for (let ix = 0; ix < segX; ix++) {
      const u0 = ix / segX - 0.5, u1 = (ix + 1) / segX - 0.5;
      for (let iz = 0; iz < segZ; iz++) {
        const v0 = iz / segZ - 0.5, v1 = (iz + 1) / segZ - 0.5;
        const x0 = u0 * lenX, x1 = u1 * lenX, z0 = v0 * lenZ, z1 = v1 * lenZ;
        const y00 = y0 + hFn(u0, v0), y10 = y0 + hFn(u1, v0), y11 = y0 + hFn(u1, v1), y01 = y0 + hFn(u0, v1);
        const t00 = pt(x0, y00, z0), t10 = pt(x1, y10, z0), t11 = pt(x1, y11, z1), t01 = pt(x0, y01, z1);
        const d00 = pt(x0, y00 - thick, z0), d10 = pt(x1, y10 - thick, z0), d11 = pt(x1, y11 - thick, z1), d01 = pt(x0, y01 - thick, z1);
        g.pushQuad(...t01, ...t11, ...t10, ...t00, rT, gT, bT);
        g.pushQuad(...d00, ...d10, ...d11, ...d01, rB, gB, bB);
        if (iz === 0) g.pushQuad(...d00, ...t00, ...t10, ...d10, rE, gE, bE);
        if (iz === segZ - 1) g.pushQuad(...d11, ...t11, ...t01, ...d01, rE, gE, bE);
        if (ix === 0) g.pushQuad(...d01, ...t01, ...t00, ...d00, rE, gE, bE);
        if (ix === segX - 1) g.pushQuad(...d10, ...t10, ...t11, ...d11, rE, gE, bE);
      }
    }
  }
  // 보행 통과형 다중 홍예문 석축 (광화문 · 구 서울역 아치 현관)
  archPortalWall(cx, y0, cz, w, h, d, ry, openings, stoneHex, darkHex) {
    // openings: sorted ascending [{ x0, x1, h }] in local X
    let cursor = -w * 0.5;
    for (const op of openings) {
      if (op.x0 > cursor + 0.05) {
        const pw = op.x0 - cursor;
        this.box('stone', cx + (cursor + op.x0) * 0.5 * Math.cos(ry), y0, cz - (cursor + op.x0) * 0.5 * Math.sin(ry), pw, h, d, ry, stoneHex);
      }
      // 아치 상부 인방 석축 + 좌/우 홍예 아치 곡선 하운치(spandrel)
      const ow = op.x1 - op.x0;
      const ocx = (op.x0 + op.x1) * 0.5;
      const lx = cx + ocx * Math.cos(ry), lz = cz - ocx * Math.sin(ry);
      if (h > op.h + 0.2) {
        this.box('stone', lx, y0 + op.h, lz, ow, h - op.h, d, ry, stoneHex);
      }
      const spW = Math.min(0.85, ow * 0.22);
      const spH = Math.min(1.05, op.h * 0.22);
      this.box('stone', cx + (op.x0 + spW * 0.5) * Math.cos(ry), y0 + op.h - spH, cz - (op.x0 + spW * 0.5) * Math.sin(ry), spW, spH, d, ry, stoneHex);
      this.box('stone', cx + (op.x1 - spW * 0.5) * Math.cos(ry), y0 + op.h - spH, cz - (op.x1 - spW * 0.5) * Math.sin(ry), spW, spH, d, ry, stoneHex);
      this.box('dark', lx, y0 + op.h - 0.35, lz, Math.max(0.5, ow - spW * 1.4), 0.35, d - 0.2, ry, darkHex);
      cursor = op.x1;
    }
    if (w * 0.5 > cursor + 0.05) {
      const pw = w * 0.5 - cursor;
      const ocx = (cursor + w * 0.5) * 0.5;
      this.box('stone', cx + ocx * Math.cos(ry), y0, cz - ocx * Math.sin(ry), pw, h, d, ry, stoneHex);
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
  // 남산 팔각광장 기단 + 팔각정 정자
  A.frustum('stone', 0, -6, 0, 28, 28, 26, 26, 9, 8, 0, 0xc5bfb4, 0, 0, true, false);
  A.frustum('glass', 0, 3, 0, 21, 21, 20, 20, 12, 8, 0, 0x8ea8c2, 3.0, 3.8);
  A.box('stone', 0, 15, 0, 36, 1.6, 36, 0, 0xd4cfc4);
  // 팔각정 (광장 서남측)
  A.frustum('heritage', -24, 3, 18, 8.2, 8.2, 8.2, 8.2, 4.2, 8, 0, 0x8f2d22, 0, 0, false, false);
  A.koreanRoof(-24, 7.2, 18, 18, 18, 4.5, 0, 0x3b4048, 0x2b5040, 0x4b525c);

  // 세장형 콘크리트 타워 샤프트 (16~138m)
  A.frustum('stone', 0, 16, 0, 6.6, 6.6, 5.2, 5.2, 122, 16, 0, 0xe8e5de);
  // 캔틸레버 전망대 포드 (136~174m)
  A.frustum('metal', 0, 136, 0, 5.4, 5.4, 18.8, 18.8, 8, 16, 0, 0xc4ccd4, 0, 0, false, false);
  A.frustum('glass', 0, 144, 0, 19.2, 19.2, 19.8, 19.8, 9, 16, 0, 0x628eb8, 2.8, 3.6);
  A.frustum('glow', 0, 153, 0, 20.1, 20.1, 20.1, 20.1, 2.2, 16, 0, 0x38bdf8);
  A.frustum('glass', 0, 155.2, 0, 19.6, 19.6, 18.5, 18.5, 8.8, 16, 0, 0x729ec8, 2.8, 3.6);
  A.frustum('stone', 0, 164, 0, 18.6, 18.6, 13.5, 13.5, 4.5, 16, 0, 0xe4e0d8);
  A.frustum('glass', 0, 168.5, 0, 13.5, 13.5, 12.2, 12.2, 5.5, 16, 0, 0x8db2d6, 2.5, 3.2);
  // 송신 철탑 마스트 (174~237m)
  A.frustum('metal', 0, 174, 0, 3.4, 3.4, 1.4, 1.4, 38, 8, 0, 0xd8dee6);
  A.frustum('metal', 0, 212, 0, 1.3, 1.3, 0.38, 0.38, 23, 8, 0, 0xe2e8f0);
  A.frustum('glow', 0, 196, 0, 4.4, 4.4, 4.4, 4.4, 1.2, 8, 0, 0x38bdf8);
  A.box('glow', 0, 235.5, 0, 1.2, 2.2, 1.2, 0, 0xff3b30);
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
  // 남향 월대 화강석 단차 (보행자 발밑 0.12m 마감)
  A.box('stone', 0, -4, 16, 46, 4.12, 18, 0, 0xddd7cb);
  A.box('stone', -19, 0.1, 26, 2.4, 1.8, 2.8, 0, 0xe8e2d5); // 좌 해태 기단
  A.box('stone', 19, 0.1, 26, 2.4, 1.8, 2.8, 0, 0xe8e2d5);  // 우 해태 기단
  // 3개 보행 통과형 홍예문 석축 (중앙 어칸 + 좌우 협칸 개방)
  A.archPortalWall(0, -1.5, 0, 48, 9.1, 11.5, 0, [
    { x0: -9.8, x1: -5.8, h: 6.0 },
    { x0: -2.8, x1: 2.8, h: 7.1 },
    { x0: 5.8, x1: 9.8, h: 6.0 },
  ], 0xc9c2b6, 0x1e1a16);
  // 좌·우 궁장 성벽 날개
  A.box('stone', -44, -2, -2, 40, 7.2, 3.2, 0, 0xc2bbb0);
  A.box('stone', 44, -2, -2, 40, 7.2, 3.2, 0, 0xc2bbb0);
  // 성벽 여장
  A.box('stone', 0, 7.6, 4.8, 46, 1.1, 1.0, 0, 0xd8d1c5);
  A.box('stone', 0, 7.6, -4.8, 46, 1.1, 1.0, 0, 0xd8d1c5);
  // 2층 중층 목조 문루 + 팔작 기와지붕
  A.box('heritage', 0, 7.8, 0, 32, 3.8, 8.6, 0, 0x8f2d22);
  A.koreanRoof(0, 11.8, 0, 37, 13.5, 3.4, 0, 0x363b42, 0x255844, 0x4b525c);
  A.box('heritage', 0, 14.5, 0, 24, 3.0, 6.8, 0, 0x8f2d22);
  A.koreanRoof(0, 17.6, 0, 29, 11.0, 4.4, 0, 0x30353c, 0x255844, 0x4b525c);
}

function buildDdp(A) {
  // 자하 하디드 비정형 유선형 알루미늄 3개 매스 (알림터 · 배움터 · 살림터)
  A.box('stone', 0, -5, 0, 116, 6, 62, -0.25, 0x9aa2aa);
  A.curvedShell('metal', -26, 2, -6, 64, 44, 16, 8, 6, -0.25, (u, v) => {
    const r2 = Math.min(1, u * u * 3.4 + v * v * 3.8);
    return (1 - r2) * 20 + Math.sin(u * 4.5) * 2.5;
  }, 0xd2d8df);
  A.curvedShell('metal', 28, 2, 8, 56, 38, 14, 8, 6, -0.25, (u, v) => {
    const r2 = Math.min(1, u * u * 3.5 + v * v * 3.8);
    return (1 - r2) * 17 + Math.cos(v * 4.0) * 2.0;
  }, 0xc8cfd8);
  // 중앙 연결 캔틸레버 스카이브리지 & 리세스 리본 유리창
  A.box('glass', 2, 4, 2, 72, 8, 26, -0.25, 0x6c8ca8, 3.2, 3.8);
  A.box('glow', 0, 15.5, 0, 88, 0.9, 1.4, -0.25, 0xe0f2fe);
}

function buildSeoulStation(A) {
  // 문화역서울284 (구 서울역, 동향 정면)
  A.box('stone', 24, -5, 0, 32, 6, 60, 0, 0xcac3b8);
  A.box('heritage', 24, 1, 0, 22, 13, 56, 0, 0x8f3a30); // 적벽돌 주동
  A.box('stone', 35, 1, 0, 3.2, 13, 18, 0, 0xe0d8cc);   // 중앙 화강석 포티코
  A.box('dark', 35.4, 1.2, 0, 2.8, 7.2, 9.5, 0, 0x1e242c);
  // 중앙 비잔틴 청동 녹청 돔 + 양측 2개 코너 큐폴라
  A.frustum('stone', 24, 14, 0, 8.2, 8.2, 8.2, 8.2, 5.5, 12, 0, 0xd8d0c4);
  A.dome('heritage', 24, 19.5, 0, 8.6, 9.2, 8.6, 14, 6, 0x3b8070);
  A.dome('heritage', 26, 14, -22, 3.4, 4.2, 3.4, 10, 4, 0x3b8070);
  A.dome('heritage', 26, 14, 22, 3.4, 4.2, 3.4, 10, 4, 0x3b8070);
  // 서측 현대식 KTX 아치형 강철·유리 콘코스
  A.box('stone', -24, -5, 0, 62, 7, 52, 0, 0x9aa2ab);
  A.box('glass', -24, 2, 0, 58, 12, 46, 0, 0xa8c6e0, 3.4, 4.0);
  A.curvedShell('accent', -24, 15, 0, 64, 50, 1.6, 6, 8, 0, (_u, v) => Math.cos(v * Math.PI) * 9.5, 0xe2e8f0);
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
  // 상부 엔타블러처 + 팔각 석조 드럼 + 시그니처 청록색 리브 돔 (58m)
  A.box('stone', 0, 29, 0, 94, 4.5, 74, 0, 0xe4e0d6);
  A.frustum('stone', 0, 33.5, 0, 23, 23, 22, 22, 8, 8, 0, 0xdcd8ce);
  A.dome('heritage', 0, 41.5, 0, 21.5, 16.5, 21.5, 16, 7, 0x3b8a78);
}

function buildCityHall(A) {
  // 전면(남측): 서울도서관(구 서울시청, 1926 근대 석조)
  A.box('stone', 0, -5, 20, 62, 6, 24, 0, 0xcac3b6);
  A.box('stone', 0, 1, 20, 60, 14, 22, 0, 0xe2dcd0);
  A.box('dark', 0, 3, 30.8, 12, 8, 1.6, 0, 0x202731);
  A.dome('heritage', 0, 15, 20, 5.2, 7.2, 5.2, 12, 5, 0x3b8070);
  // 배면(북측): 서울시청 신청사 캔틸레버 유리 파도 셸 (68m)
  A.box('stone', 0, -5, -14, 78, 8, 34, 0, 0xbec5cc);
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const y0 = 3 + t * 54;
    const h = 54 / steps + 0.4;
    const zShift = -14 + t * 14; // 남측으로 유선형 캔틸레버 돌출
    const w = 74 - t * 8;
    const d = 32 - t * 6;
    A.box('glass', 0, y0, zShift, w, h, d, 0, 0xc4e2f8, 3.0, 3.8);
  }
  A.curvedShell('metal', 0, 58, -4, 76, 36, 1.8, 6, 4, 0, (u, v) => Math.cos(u * 2.6) * 5.0 - v * 6.0, 0xd0dce6);
  A.box('glow', 0, 56, 10, 66, 1.2, 1.6, 0, 0xbae6fd);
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
  // 북서측: 코엑스 전시장 & 웨이브 캐노피 (-15, -18) — 사잇길(c=5) 보존
  A.box('stone', -18, -5, -20, 92, 9, 70, 0.32, 0xc8ced4);
  A.box('glass', -18, 4, -20, 86, 16, 64, 0.32, 0x9ec0de, 3.4, 4.0);
  A.curvedShell('metal', -18, 22, -20, 96, 72, 1.8, 8, 6, 0.32, (u, v) => Math.sin(u * 6.0) * 3.5 + Math.cos(v * 4.5) * 2.0, 0xdce2e8);
  // 남동측: 트레이드타워 (228m, dx=+72, dz=+84)
  const tx = 72, tz = 84, ry = 0.32;
  A.box('stone', tx, -5, tz, 46, 8, 46, ry, 0xbec6ce);
  A.frustum('glass', tx, 3, tz, 30, 30, 27, 27, 92, 8, ry, 0x7e99b4, 3.2, 4.0, true, false);
  A.frustum('glass', tx, 95, tz, 24, 24, 21, 21, 76, 8, ry, 0x8eaac4, 3.2, 4.0, true, false);
  A.frustum('glass', tx, 171, tz, 17, 17, 13, 13, 55, 8, ry, 0xa2bed8, 3.2, 4.0, true, false);
  A.frustum('glow', tx, 224, tz, 13.5, 13.5, 13.5, 13.5, 2.2, 8, ry, 0xfef3c7);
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
  // 청와대 본관 — 백색 화강암 열주 + 15만장 코발트 청기와 팔작지붕 (남측 진입로 이격)
  A.box('stone', 0, -5, 0, 82, 7.5, 32, 0, 0xd8d3c7);
  // 중앙 2층 본관
  A.box('stone', 0, 2.5, 0, 44, 10.5, 22, 0, 0xebe6dc);
  A.box('dark', 0, 4.0, 10.8, 30, 5.8, 1.0, 0, 0x1e242c);
  A.koreanRoof(0, 13.0, 0, 52, 27, 8.2, 0, 0x1d4e89, 0x24523f, 0x3b6ea5);
  // 좌·우 대칭 별관 날개 (충무실 · 세종실)
  for (const side of [-1, 1]) {
    A.box('stone', side * 34, 2.5, 3, 24, 7.2, 16, side * 0.14, 0xe8e3d9);
    A.koreanRoof(side * 34, 9.7, 3, 28, 20, 5.4, side * 0.14, 0x1d4e89, 0x24523f, 0x3b6ea5);
  }
}

const BUILDERS = {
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
  } else if (id === 'coex') {
    A.frustum('glass', 72, 0, 84, 28, 28, 13, 13, 228, 8, 0.32, 0x8eaac4);
  } else if (id === 'jamsil-stadium') {
    A.ringShell('glass', 0, 12, 0, 74, 96, 92, 118, 28, 20, 0.84, 0, 0xf2efe8);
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

function buildLandmarkFootprints(lm, gy) {
  const { id, x, z, h } = lm;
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
  onToast = null,
} = {}) {
  const curOrigin = origin || SEOUL_ORIGIN;
  const toX = lon => (lon - curOrigin.lon) * curOrigin.kx;
  const toZ = lat => -(lat - curOrigin.lat) * curOrigin.kz;

  const glassTex = createGlassFacadeTextures();
  const mats = createSharedMaterials(glassTex);
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  const allMats = [...Object.values(mats), farMat];

  const root = new THREE.Group();
  root.name = 'seoul-hero-landmarks';
  scene.add(root);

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
    const nearGroup = asm.buildGroup(mats, `lm-near-${meta.id}`, true);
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
      nearRadius: 2300,
      farRadius: 24000,
      boundR: Math.max(meta.r, meta.h * 0.55) + 30,
      nearGroup,
      farMesh,
    };
    entries.push(entry);

    const fps = buildLandmarkFootprints(entry, demY);
    for (const fp of fps) footprints.push(fp);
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
    mats.heritage.emissiveIntensity = lastTodId === 'night' ? 0.36 : lastTodId === 'sunset' ? 0.16 : 0.0;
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
    let hasFrustum = false;
    if (camera?.isCamera) {
      camera.updateMatrixWorld();
      _projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _frustum.setFromProjectionMatrix(_projMat);
      hasFrustum = true;
    }

    const px = pos.x, pz = pos.z;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const dx = e.x - px, dz = e.z - pz;
      const d = Math.hypot(dx, dz);
      const isNear = d < e.nearRadius;

      if (isNear && !e.water && !e.demSynced && heightAt) {
        if (!hasTerrainAt || hasTerrainAt(e.x, e.z)) {
          const liveY = heightAt(e.x, e.z);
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
      if (hasFrustum) {
        _sphere.center.set(e.x, e.y + e.h * 0.5, e.z);
        _sphere.radius = e.boundR;
        inView = _frustum.intersectsSphere(_sphere);
      }

      e.nearGroup.visible = isNear && inView;
      if (e.farMesh) {
        e.farMesh.visible = !isNear && d < e.farRadius && inView;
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
    glassTex.map?.dispose?.();
    glassTex.emissiveMap?.dispose?.();
    for (const m of allMats) m.dispose();
    if (coll?.extra) {
      for (let i = coll.extra.length - 1; i >= 0; i--) {
        if (coll.extra[i]._landmark) coll.extra.splice(i, 1);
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
