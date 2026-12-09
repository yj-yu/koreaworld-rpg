// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — peace-gate ([JS-DIET-8] localFrame 재사용)
import { PEACE_GATE_SPEC, UV_METRIC, LandmarkAssembler, peaceGateBlockPts, localFrame } from '../index.js';

export function buildPeaceGate(A) {
  const o = PEACE_GATE_SPEC, ry = o.ry, W = o.wing, { P, V, box } = localFrame(A, ry);
  const D = (lx, lz) => { const [x, z] = P(lx, lz); return [x, 0, z]; };
  const UP = [0, 1, 0], DOWN = [0, -1, 0];
  const quad = (bucket, a, b, c, d, ref, hex, shade = 1) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const [r, g, bl] = A.rgb(hex, shade);
    const uM = Math.hypot(ux, uy, uz) / UV_METRIC, vM = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
    if ((uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] >= 0) A.b[bucket].pushQuad(...a, ...b, ...c, ...d, r, g, bl, uM, vM);
    else A.b[bucket].pushQuad(...d, ...c, ...b, ...a, r, g, bl, uM, vM);
  };
  const prism = (bucket, pts, fx, fz, y0, h, hex, capTop = true, capBot = false) => {
    const R = LandmarkAssembler.orientPoly(pts), g = A.b[bucket], n = R.length, y1 = y0 + h, c = P(fx, fz);
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n], pa = P(a[0], a[1]), pb = P(b[0], b[1]);
      const [r, gg, bl] = A.rgb(hex, 0.86 + 0.14 * Math.abs(Math.cos(Math.atan2(pb[1] - pa[1], pb[0] - pa[0]))));
      g.pushQuad(pa[0], y0, pa[1], pb[0], y0, pb[1], pb[0], y1, pb[1], pa[0], y1, pa[1], r, gg, bl, Math.hypot(b[0] - a[0], b[1] - a[1]) / UV_METRIC, h / UV_METRIC);
      if (capTop) g.pushTri(c[0], y1, c[1], pa[0], y1, pa[1], pb[0], y1, pb[1], ...A.rgb(hex, 1.04), 0, 0, (a[0] - fx) / UV_METRIC, (a[1] - fz) / UV_METRIC, (b[0] - fx) / UV_METRIC, (b[1] - fz) / UV_METRIC);
      if (capBot) g.pushTri(c[0], y0, c[1], pb[0], y0, pb[1], pa[0], y0, pa[1], ...A.rgb(hex, 0.72), 0, 0, (b[0] - fx) / UV_METRIC, (b[1] - fz) / UV_METRIC, (a[0] - fx) / UV_METRIC, (a[1] - fz) / UV_METRIC);
    }
  };
  const tipX = lz => o.tipIn + (o.halfL - o.tipIn) * (lz / o.halfD) ** 2;
  const wTip = v => W.tipIn + (W.tipOut - W.tipIn) * v * v;
  const wX = (u, v) => W.xIn + (wTip(v) - W.xIn) * u;
  const wTop = (u, v) => W.yIn + (W.yTip - W.yIn) * Math.pow(u, 1.15) + W.curl * Math.pow(Math.abs(v), 3) * (0.35 + 0.65 * u);
  const wTh = (u, v) => (W.thIn + (W.thTip - W.thIn) * u) * (1 - 0.45 * v ** 4);
  const wBottomAt = (lx, lz) => { const v = Math.max(-1, Math.min(1, lz / W.hd)), u = Math.max(0, Math.min(1, (Math.abs(lx) - W.xIn) / (wTip(v) - W.xIn))); return wTop(u, v) - wTh(u, v); };
  for (const s of [-1, 1]) {
    const fx = s * 13;
    prism('stone', peaceGateBlockPts(s, -0.35), fx, 0, o.skirt, 0.6 - o.skirt, 0xbdb5a7);
    prism('dark', peaceGateBlockPts(s, 1.3), fx, 0, 0.6, 3.7, 0x1d2329, false);
    prism('stone', peaceGateBlockPts(s, 0), fx, 0, 4.3, o.bodyTop - 4.3, 0xe2dccf, true, true);
    for (const y of [4.3, 7.4]) prism('accent', peaceGateBlockPts(s, -0.18), fx, 0, y, 0.28, 0xcfc8ba, false);
    prism('stone', peaceGateBlockPts(s, -0.4), fx, 0, o.bodyTop, 0.65, 0xeee9df, true, true);
    for (const f of [-1, 1]) for (let lx = 6.8; lx <= 28.5; lx += 3.6) box('stone', s * lx, 0.6, f * (o.halfD - 0.5), 0.9, 3.7, 0.9, 0xe8e3d8);
    for (const lz of [-13, -6.5, 0, 6.5, 13]) box('stone', s * (tipX(lz) - 0.5), 0.6, lz, 0.9, 3.7, 0.9, 0xe8e3d8);
    box('accent', s * (o.passHW - 0.06), -0.6, 0, 0.12, 3, o.passD * 2, 0x9c9488);
    for (const f of [-1, 1]) {
      const lz = f * (o.halfD - 0.9);
      box('stone', s * 5.25, o.skirt, lz, 2.1, wBottomAt(s * 5.25, lz) + 0.05 - o.skirt, 1.8, 0xe9e4d9);
      box('glow', s * 5.25, 0.6, f * (o.halfD + 0.2), 1.4, 0.16, 0.24, 0xffe2b0);
      box('glow', s * 17.5, o.bodyTop - 0.28, f * (o.halfD + 0.06), 22, 0.18, 0.12, 0xffdcaa);
    }
    for (const lx of [10, 15.5, 20.5]) for (const lz of [-13.5, -5, 5, 13.5]) {
      const [x, z] = P(s * lx, lz), y0 = o.bodyTop + 0.65;
      A.frustum('stone', x, y0, z, 0.55, 0.55, 0.4, 0.4, wBottomAt(lx, lz) + 0.04 - y0, 4, ry + Math.PI / 4, 0xe4dfd4, 0, 0, false, false);
    }
  }
  box('stone', 0, o.passCeil, 0, o.passHW * 2 + 0.2, 1.6, o.passD * 2, 0xe6e1d6);
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 10; iz++) {
    const x0 = -o.passHW + (2 * o.passHW * ix) / 4, x1 = -o.passHW + (2 * o.passHW * (ix + 1)) / 4;
    const z0 = -o.passD + (2 * o.passD * iz) / 10, z1 = -o.passD + (2 * o.passD * (iz + 1)) / 10, y = o.passCeil - 0.02;
    const border = ix === 0 || ix === 3 || iz === 0 || iz === 9, k = (ix + iz) % 3;
    const hex = border ? ((ix + iz) % 2 ? 0x2c6e58 : 0xa3312a) : iz < 5 ? [0x2f8a6a, 0x2a5f8f, 0xd9a33a][k] : [0xe8e4da, 0x4a4f5a, 0xcfc6b2][k];
    quad('heritage', V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), DOWN, hex, 1.3);
  }
  for (const sx of [-2.6, 2.6]) box('glow', sx, o.passCeil - 0.16, 0, 0.25, 0.14, o.passD * 2 - 1.2, 0xffe6bd);
  box('stone', 0, o.passCeil + 1.6, 0, W.xIn * 2, 1.4, o.passD * 2 + 1, 0xece7dc);
  for (const f of [-1, 1]) {
    box('heritage', 0, o.passCeil + 0.15, f * (o.passD + 0.07), 5.6, 1.3, 0.14, 0x6b4a2a);
    box('accent', 0, o.passCeil + 0.3, f * (o.passD + 0.15), 5, 1, 0.08, 0x1d2a44);
  }
  const NU = 10, NV = 12;
  const paint = (s, iu, iv) => {
    if (iv === 0 || iv === NV - 1 || iu === NU - 1) return (iu + iv) % 2 ? 0x2c6e58 : 0x2b5a96;
    if (iv === 1 || iv === NV - 2 || iu === NU - 2) return 0xa3312a;
    if (iu === 0) return 0xe6dfcf;
    const k = (iu + Math.round(Math.abs(iv - (NV - 1) / 2))) % 3;
    return (s > 0 ? [0xd9a33a, 0xc0412c, 0xe0703a] : [0x2f7d74, 0x1f2a44, 0x37476b])[k];
  };
  for (const s of [-1, 1]) {
    const T = (iu, iv) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v), v * W.hd); };
    const B = (iu, iv, dy = 0) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v) - wTh(u, v) - dy, v * W.hd); };
    for (let iu = 0; iu < NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        quad('stone', T(iu, iv), T(iu + 1, iv), T(iu + 1, iv + 1), T(iu, iv + 1), UP, 0x5a6068, 0.94 + 0.08 * (iu / NU));
        quad('heritage', B(iu, iv), B(iu + 1, iv), B(iu + 1, iv + 1), B(iu, iv + 1), DOWN, paint(s, iu, iv), 1.4);
      }
      quad('accent', T(iu, 0), T(iu + 1, 0), B(iu + 1, 0), B(iu, 0), D(0, -1), 0xebe6dc);
      quad('accent', T(iu, NV), T(iu + 1, NV), B(iu + 1, NV), B(iu, NV), D(0, 1), 0xebe6dc);
      A.beam('glow', ...B(iu, 0, 0.08), ...B(iu + 1, 0, 0.08), 0.07, 0xffd9a0);
      A.beam('glow', ...B(iu, NV, 0.08), ...B(iu + 1, NV, 0.08), 0.07, 0xffd9a0);
    }
    for (let iv = 0; iv < NV; iv++) {
      quad('accent', T(NU, iv), T(NU, iv + 1), B(NU, iv + 1), B(NU, iv), D(s, 0), 0xebe6dc);
      quad('stone', T(0, iv), T(0, iv + 1), B(0, iv + 1), B(0, iv), D(-s, 0), 0xd8d2c6);
      A.beam('glow', ...B(NU, iv, 0.08), ...B(NU, iv + 1, 0.08), 0.07, 0xffd9a0);
    }
  }
  const f = o.flame, y0 = f.y0, [x, z] = P(0, f.lz);
  box('stone', 0, y0 - 0.9, f.lz, 6.2, 1.25, 6.2, 0xc4bdb0);
  box('stone', 0, y0 + 0.35, f.lz, 4.6, 0.5, 4.6, 0xd2ccc0);
  box('accent', 0, y0 + 0.9, f.lz + 2.34, 1.5, 0.75, 0.08, 0x7a6440);
  A.frustum('stone', x, y0 + 0.85, z, 0.95, 0.95, 0.72, 0.72, 3.1, 8, ry, 0xe0dacf);
  A.frustum('accent', x, y0 + 3.95, z, 0.72, 0.72, 1.65, 1.65, 0.85, 14, ry, 0x8a6a3c, 0, 0, false, true);
  A.frustum('dark', x, y0 + 4.6, z, 1.5, 1.5, 1.5, 1.5, 0.1, 14, ry, 0x1a1512);
  A.frustum('heritage', x, y0 + 4.7, z, 0.28, 0.24, 0.025, 0.02, 1.35, 7, ry, 0xff8a24, 0, 0, false, false);
  A.frustum('heritage', x + 0.13, y0 + 4.7, z, 0.15, 0.14, 0.02, 0.02, 1.6, 6, ry, 0xffa030, 0, 0, false, false);
  A.frustum('glow', x - 0.08, y0 + 4.7, z, 0.13, 0.12, 0.02, 0.02, 1.05, 6, ry + 0.4, 0xffd36a, 0, 0, false, false);
  for (const lz of [-2.2, 2.2]) for (const lx of [-2.2, 2.2]) box('glow', lx, y0 + 0.85, f.lz + lz, 0.3, 0.12, 0.3, 0xffe2b0);
}
