// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — botanic-greenhouse ([JS-DIET-8] 스펙 셀·존 테이블 활용)
import { BOTANIC_SPEC, UV_METRIC, LandmarkAssembler } from '../index.js';
export const GLASS_LIT_CELLS = BOTANIC_SPEC.litCells;

export function buildBotanicGreenhouse(A) {
  const o = BOTANIC_SPEC, N = o.segs, TAU = Math.PI * 2, UP = [0, 1, 0], DOWN = [0, -1, 0];
  const ang = i => (i / N) * TAU, at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const quad = (bucket, a, b, c, d, ref, hex, shade = 1, uvRect = null, hex2 = null) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] < 0;
    const [r1, g1, b1] = A.rgb(hex, shade), [r2, g2, b2] = hex2 == null ? [r1, g1, b1] : A.rgb(hex2, shade), g = A.b[bucket];
    const [u0, v0, u1, v1] = uvRect || [0, 0, Math.hypot(ux, uy, uz) / UV_METRIC, Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC];
    if (!flip) { g.pushTri(...a, ...b, ...c, r1, g1, b1, u0, v0, u1, v0, u1, v1); g.pushTri(...a, ...c, ...d, r2, g2, b2, u0, v0, u1, v1, u0, v1); }
    else { g.pushTri(...a, ...c, ...b, r1, g1, b1, u0, v0, u1, v1, u1, v0); g.pushTri(...a, ...d, ...c, r2, g2, b2, u0, v0, u0, v1, u1, v1); }
  };
  const cell = (i, j) => GLASS_LIT_CELLS[(i * 7 + j * 3) % GLASS_LIT_CELLS.length];
  const outward = a => [Math.cos(a), 0, Math.sin(a)];
  const circle = r => Array.from({ length: N }, (_, i) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r]);
  A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 1.4)), o.skirt, o.plinthTop - o.skirt, 0xc2c0ba, false);
  buildGreenhouseFloor(A, o, quad, at, ang, UP);
  A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 0.1)), o.plinthTop, o.baseTop - o.plinthTop, 0xd9d6cf, false);
  for (let i = 0; i < N; i++) {
    const a0 = ang(i), a1 = ang(i + 1), ri = o.R0 + 0.1, ro = o.R0 + 1.4;
    quad('stone', at(ri, a0, o.plinthTop), at(ri, a1, o.plinthTop), at(ro, a1, o.plinthTop), at(ro, a0, o.plinthTop), UP, 0xc2c0ba);
    quad('stone', at(ri, a0, o.floorTop), at(ri, a1, o.floorTop), at(ri, a1, o.baseTop), at(ri, a0, o.baseTop), [-Math.cos(a0), 0, -Math.sin(a0)], 0xd9d6cf, 0.92);
  }
  A.polyPrism('glow', LandmarkAssembler.orientPoly(circle(o.R0 + 1.42)), o.plinthTop - 0.2, 0.14, 0xffe2b0, false);
  const wallTop = o.rimY - o.fascia, wR = t => o.R0 + (o.Rw - o.R0) * t, wY = t => o.baseTop + (wallTop - o.baseTop) * t;
  for (let j = 0; j < o.wallTiers; j++) {
    const t0 = j / o.wallTiers, t1 = (j + 1) / o.wallTiers;
    for (let i = 0; i < N; i++) {
      const a0 = ang(i), a1 = ang(i + 1);
      quad('glass', at(wR(t0), a0, wY(t0)), at(wR(t0), a1, wY(t0)), at(wR(t1), a1, wY(t1)), at(wR(t1), a0, wY(t1)), outward((a0 + a1) * 0.5), 0xf4fbff, 1.04 + 0.08 * t1, cell(i, j));
    }
  }
  for (let i = 0; i < N; i++) {
    const a = ang(i);
    A.beam('metal', ...at(o.R0 + 0.18, a, o.baseTop), ...at(o.Rw + 0.18, a, wallTop), 0.17, 0xeef0f2);
    for (let j = 1; j < o.wallTiers; j++) { const t = j / o.wallTiers; A.beam('metal', ...at(wR(t) + 0.16, a, wY(t)), ...at(wR(t) + 0.16, ang(i + 1), wY(t)), 0.09, 0xe6e9ec); }
  }
  const fasciaY0 = o.rimY - o.fascia;
  for (let i = 0; i < N; i++) {
    const a0 = ang(i), a1 = ang(i + 1), am = (a0 + a1) * 0.5;
    quad('accent', at(o.Rrim, a0, fasciaY0), at(o.Rrim, a1, fasciaY0), at(o.Rrim, a1, o.rimY), at(o.Rrim, a0, o.rimY), outward(am), 0xf2f2ee);
    quad('accent', at(o.Rw, a0, fasciaY0), at(o.Rw, a1, fasciaY0), at(o.Rrim, a1, fasciaY0), at(o.Rrim, a0, fasciaY0), DOWN, 0xd8dad6, 0.9);
    quad('glow', at(o.Rrim + 0.04, a0, fasciaY0 + 0.12), at(o.Rrim + 0.04, a1, fasciaY0 + 0.12), at(o.Rrim + 0.04, a1, fasciaY0 + 0.34), at(o.Rrim + 0.04, a0, fasciaY0 + 0.34), outward(am), 0xdff2ff);
  }
  const dishY = r => o.dishC + (o.rimY - o.dishC) * Math.pow(Math.max(0, (r - o.oculusR) / (o.Rrim - o.oculusR)), o.dishExp), RINGS = 6;
  const rr = k => o.oculusR + (o.Rrim - o.oculusR) * (k / RINGS);
  for (let k = 0; k < RINGS; k++) for (let i = 0; i < N; i++) {
    const a0 = ang(i), a1 = ang(i + 1), petal = (i + k) % 2 === 0;
    quad('glass', at(rr(k), a0, dishY(rr(k))), at(rr(k), a1, dishY(rr(k))), at(rr(k + 1), a1, dishY(rr(k + 1))), at(rr(k + 1), a0, dishY(rr(k + 1))), UP, petal ? 0xffffff : 0xe6f1f6, 1.08 + 0.05 * (k / RINGS), cell(i + 11, k + 2), petal ? 0xe6f1f6 : 0xffffff);
  }
  A.ringShell('metal', 0, o.dishC - 0.6, 0, o.oculusR - 0.9, o.oculusR + 0.35, o.oculusR - 0.9, o.oculusR + 0.35, 1.25, N / 2, 1, 0, 0xe4e7ea);
  A.frustum('glass', 0, o.dishC - 0.95, 0, o.oculusR - 0.9, o.oculusR - 0.9, o.oculusR - 0.9, o.oculusR - 0.9, 0.35, N / 2, 0, 0xcfe0e8);
  A.ringShell('glow', 0, o.dishC + 0.66, 0, o.oculusR - 0.6, o.oculusR + 0.1, o.oculusR - 0.6, o.oculusR + 0.1, 0.06, N / 2, 1, 0, 0xffe6bd);
  const ST = 8, ribStart = o.oculusR + 0.25, ribEnd = o.Rrim - 0.6;
  const sr = s => ribStart + (ribEnd - ribStart) * (s / ST), chordY = s => dishY(sr(s)) + 0.22 - 0.32 * (s / ST) ** 2, depth = s => o.truss * Math.pow(Math.sin(Math.PI * (s / ST)), 0.8);
  for (let k = 0; k < o.ribs; k++) {
    const a = (k / o.ribs) * TAU;
    for (let s = 0; s < ST; s++) {
      const b0 = at(sr(s), a, chordY(s)), b1 = at(sr(s + 1), a, chordY(s + 1)), t0 = at(sr(s), a, chordY(s) + depth(s)), t1 = at(sr(s + 1), a, chordY(s + 1) + depth(s + 1));
      A.beam('metal', ...b0, ...b1, 0.2, 0xe9ecef); A.beam('metal', ...t0, ...t1, 0.16, 0xf1f3f5);
      A.beam('metal', ...(s % 2 ? t0 : b0), ...(s % 2 ? b1 : t1), 0.09, 0xdfe3e7);
    }
  }
  for (const s of [2, 4, 6]) for (let k = 0; k < o.ribs; k++) A.beam('metal', ...at(sr(s), (k / o.ribs) * TAU, chordY(s)), ...at(sr(s), ((k + 1) / o.ribs) * TAU, chordY(s)), 0.13, 0xe2e6ea);
  A.ringShell('metal', 0, o.rimY - 0.3, 0, o.Rrim - 1.2, o.Rrim + 0.05, o.Rrim - 1.2, o.Rrim + 0.05, 0.3, N, 1, 0, 0xf4f5f6);
}

export function buildGreenhouseFloor(A, o, quad, at, ang, UP) {
  const N = o.segs, y0 = o.floorTop, R = o.R0 + 0.1, RINGS_PER = { pond: 1, pave: 2, bed: 3 };
  const isPath = i => (i % 12) < 2, hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  for (const [ra, rb, kind] of o.zones) {
    const nr = RINGS_PER[kind];
    for (let k = 0; k < nr; k++) {
      const r0 = ra + (rb - ra) * (k / nr), r1 = ra + (rb - ra) * ((k + 1) / nr);
      for (let i = 0; i < N; i++) {
        const a0 = ang(i), a1 = ang(i + 1);
        if (kind === 'pond') { if (r0 < 0.01) A.b.stone.pushTri(0, y0 + 0.02, 0, ...at(r1, a1, y0 + 0.02), ...at(r1, a0, y0 + 0.02), ...A.rgb(0x3d6468, 1)); continue; }
        if (kind === 'bed' && !isPath(i)) {
          const g = hash(i, Math.round(r0 * 10)), yt = y0 + 0.32, edgeHex = 0x9c968a;
          quad('accent', at(r0, a0, yt), at(r0, a1, yt), at(r1, a1, yt), at(r1, a0, yt), UP, g < 0.33 ? 0x4f7a3c : g < 0.66 ? 0x5d8a44 : 0x6b8f3f, 0.95 + 0.1 * g, null);
          if (k === 0) quad('stone', at(r0, a0, y0), at(r0, a1, y0), at(r0, a1, yt), at(r0, a0, yt), [-Math.cos((a0 + a1) / 2), 0, -Math.sin((a0 + a1) / 2)], edgeHex);
          if (k === nr - 1 && r1 < R - 0.01) quad('stone', at(r1, a0, y0), at(r1, a1, y0), at(r1, a1, yt), at(r1, a0, yt), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], edgeHex);
          if (isPath(i - 1)) quad('stone', at(r0, a0, y0), at(r1, a0, y0), at(r1, a0, yt), at(r0, a0, yt), [Math.sin(a0), 0, -Math.cos(a0)], edgeHex);
          if (isPath(i + 1)) quad('stone', at(r0, a1, y0), at(r1, a1, y0), at(r1, a1, yt), at(r0, a1, yt), [-Math.sin(a1), 0, Math.cos(a1)], edgeHex);
          continue;
        }
        quad('stone', at(r0, a0, y0), at(r0, a1, y0), at(r1, a1, y0), at(r1, a0, y0), UP, ((i + k) & 1) ? 0xb9b2a6 : 0xa9a397, 0.94 + 0.1 * hash(i * 3 + k, Math.round(r0 * 7)));
      }
    }
  }
}
