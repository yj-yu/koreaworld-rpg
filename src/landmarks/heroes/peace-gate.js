// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, peace-gate ([JS-DIET-8] localFrame 재사용)
import { PEACE_GATE_SPEC, UV_METRIC, LandmarkAssembler, peaceGateBlockPts, localFrame } from '../index.js';

export function buildPeaceGate(A) {
  const o = PEACE_GATE_SPEC, ry = o.ry, W = o.wing, { P, V } = localFrame(A, ry);
  const box = (m, x, y, z, w, h, d, c) => A.box(m, ...V(x, y, z), w, h, d, ry, c, 0, 0, true);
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
    prism('stone', peaceGateBlockPts(s, 0), fx, 0, 4.3, o.bodyTop - 4.3, 0xe2dccf, false, false);
    for (const y of [4.28, 7.4]) prism('accent', peaceGateBlockPts(s, -0.18), fx, 0, y, 0.28, 0xcfc8ba, true, true);
    prism('stone', peaceGateBlockPts(s, -0.4), fx, 0, o.bodyTop, 0.65, 0xeee9df, true, true);
    for (const f of [-1, 1]) for (let lx = 6.8; lx <= 28.5; lx += 3.6) box('stone', s * lx, 0.6, f * (o.halfD - 0.5), 0.9, 3.7, 0.9, 0xe8e3d8);
    for (const lz of [-13, -6.5, 0, 6.5, 13]) {
      box('stone', s * (tipX(lz) - 0.5), 0.6, lz, 0.9, 3.7, 0.9, 0xe8e3d8);
      box('stone', s * 4.96, 0.6, lz, 1.24, 3.7, .52, 0xe8e3d8);
    }
    box('accent', s * (o.passHW - 0.06), -0.6, 0, 0.12, 3, o.passD * 2, 0x9c9488);
    for (const f of [-1, 1]) {
      const lz = f * (o.halfD - 0.9);
      box('stone', s * 5.25, o.skirt, lz, 2.1, W.yIn - 0.12 - o.skirt, 1.8, 0xe9e4d9);
      box('glow', s * 5.25, 0.6, f * (o.halfD + 0.2), 1.4, 0.16, 0.24, 0xffe2b0);
      box('glow', s * 17.5, o.bodyTop - 0.28, f * (o.halfD + 0.04), 22, 0.18, 0.12, 0xffdcaa);
    }
    for (const lx of [10, 15.5, 20.5]) for (const lz of [-13.5, -5, 5, 13.5]) {
      const [x, z] = P(s * lx, lz), y0 = o.bodyTop + 0.65;
      A.frustum('stone', x, y0, z, 0.55, 0.55, 0.4, 0.4, wBottomAt(lx, lz) + 0.26 - y0, 4, ry + Math.PI / 4, 0xe4dfd4, 0, 0, false, false);
    }
  }
  box('stone', 0, o.passCeil, 0, o.passHW * 2 + 0.2, 1.6, o.passD * 2, 0xe6e1d6);
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 10; iz++) {
    const x0 = -o.passHW + (2 * o.passHW * ix) / 4, x1 = -o.passHW + (2 * o.passHW * (ix + 1)) / 4;
    const z0 = -o.passD + (2 * o.passD * iz) / 10, z1 = -o.passD + (2 * o.passD * (iz + 1)) / 10, y = o.passCeil - 0.02;
    const border = ix === 0 || ix === 3 || iz === 0 || iz === 9, k = (ix + iz) % 3;
    const hex = border ? ((ix + iz) % 2 ? 0x2c6e58 : 0xa3312a) : iz < 5 ? [0x2f8a6a, 0x2a5f8f, 0xd9a33a][k] : [0xe8e4da, 0x4a4f5a, 0xcfc6b2][k];
    quad('heritage', V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), DOWN, hex, 1.3);
    if (!border) A.box('accent', ...V((x0 + x1) / 2, y - .06, (z0 + z1) / 2), .59, .07, .59, ry + Math.PI / 4, 0xe4c587, 0, 0, true);
  }
  for (let i = -4; i <= 4; i++) box('accent', 0, o.passCeil - .09, i * o.passD / 5, 8.44, .08, .11, 0x7a4a30);
  for (const sx of [-2.6, 2.6]) {
    box('accent', sx, o.passCeil - .12, 0, .45, .11, o.passD * 2, 0x594638);
    box('glow', sx, o.passCeil - .16, 0, .25, .14, o.passD * 2 - 1.2, 0xffe6bd);
  }
  box('stone', 0, o.passCeil + 1.6, 0, W.xIn * 2, 1.4, o.passD * 2 + 1, 0xece7dc);
  for (const f of [-1, 1]) {
    box('heritage', 0, o.passCeil + 0.15, f * (o.passD + 0.07), 5.6, 1.3, 0.14, 0x6b4a2a);
    box('accent', 0, o.passCeil + 0.3, f * (o.passD + 0.15), 5, 1, 0.08, 0x1d2a44);
  }
  const NU = 10, NV = 12;
  // 단청의 색과 굽은 띠만 이용한 추상 무늬. 사신도 원화는 옮기지 않는다.
  const paint = (s, i, j) => {
    if (!j || j === NV - 1) return 0x213959;
    const ink = s < 0 ? (j < 6 ? 0xe7e1cf : 0x146b7c) : (j < 6 ? 0x27344d : 0xbc3927);
    return [0x236956, 0xd4a34d, ink, ink, 0x17384e, 0xe9d09d, 0x247464, ink, 0xb03926, 0x203e59][i];
  };
  for (const s of [-1, 1]) {
    const T = (iu, iv) => { const u = iu / NU, v = -1 + (2 * iv) / NV; return V(s * wX(u, v), wTop(u, v), v * W.hd); };
    const B = (i, j) => {
      const t = i / NU, v = -1 + (2 * j) / NV;
      const u = t + .11 * Math.sin(t * Math.PI) * Math.sin(v * 2 * Math.PI);
      return V(s * wX(u, v), wTop(u, v) - wTh(u, v), v * W.hd);
    };
    for (let iu = 0; iu < NU; iu++) {
      for (let iv = 0; iv < NV; iv++) {
        quad('stone', T(iu, iv), T(iu + 1, iv), T(iu + 1, iv + 1), T(iu, iv + 1), UP, 0x5a6068, 0.94 + 0.08 * (iu / NU));
        quad('heritage', B(iu, iv), B(iu + 1, iv), B(iu + 1, iv + 1), B(iu, iv + 1), DOWN, paint(s, iu, iv), 1.4);
      }
      quad('accent', T(iu, 0), T(iu + 1, 0), B(iu + 1, 0), B(iu, 0), D(0, -1), 0xebe6dc);
      quad('accent', T(iu, NV), T(iu + 1, NV), B(iu + 1, NV), B(iu, NV), D(0, 1), 0xebe6dc);
      A.beam('glow', ...B(iu, 0), ...B(iu + 1, 0), 0.07, 0xffd9a0);
      A.beam('glow', ...B(iu, NV), ...B(iu + 1, NV), 0.07, 0xffd9a0);
    }
    for (let iv = 0; iv < NV; iv++) {
      quad('accent', T(NU, iv), T(NU, iv + 1), B(NU, iv + 1), B(NU, iv), D(s, 0), 0xebe6dc);
      quad('stone', T(0, iv), T(0, iv + 1), B(0, iv + 1), B(0, iv), D(-s, 0), 0xd8d2c6);
      A.beam('glow', ...B(NU, iv), ...B(NU, iv + 1), 0.07, 0xffd9a0);
    }
  }
  const f = o.flame, y0 = f.y0, [x, z] = P(0, f.lz);
  box('stone', 0, y0 - 0.9, f.lz, 6.2, 1.25, 6.2, 0xc4bdb0);
  // 올림픽공원 '평화의 성화'. 지름 4.1m, 높이 0.75m, 원형 화강석과 팔각 화구.
  // 기단의 세 언어 새김은 문장을 옮기지 않고 짧은 획으로만 나타낸다.
  const y = y0 + 1.1, ring = (i, r, h = y) => {
    const t = (i + .5) * Math.PI / 12;
    return V(r * Math.cos(t), h, f.lz + r * Math.sin(t));
  };
  const lip = (i, h) => ring(i, i % 3 === 1 ? 1.18 : 1.18 * Math.cos(Math.PI / 8) / Math.cos(Math.PI / 24), h);
  for (let i = 0; i < 24; i++) {
    const a = lip(i);
    quad('stone', ring(i, 2.05), ring(i + 1, 2.05), lip(i + 1), a, UP, 0xe0dbd2);
    if (i % 3 === 1) quad('accent', a, lip(i + 3), lip(i + 3, y - .14), lip(i, y - .14), [x - a[0], 0, z - a[2]], 0x866343);
    const p = (u, h) => ring(i + u, 2.05 * Math.cos(Math.PI / 24) / Math.cos((u - .5) * Math.PI / 12), y - h);
    const slab = (l, r, t, b, c = 0xc8beb1) => quad('stone', p(l, t), p(r, t), p(r, b), p(l, b), [a[0] - x, 0, a[2] - z], c);
    if ([3, 5, 7].includes(i % 12)) {
      slab(0, .12, 0, .75);
      slab(.88, 1, 0, .75);
      for (let j = 0; j < 5; j++) {
        const h = .2 + j * .08;
        slab(.12, .88, j ? h - .055 : 0, h);
        slab(.12, .88, h, h + .025, 0x584337);
      }
      slab(.12, .88, .545, .75);
    } else slab(0, 1, 0, .75);
  }
  A.frustum('dark', x, y - .19, z, 1.18, 1.18, 1.18, 1.18, .05, 8, ry, 0x282023);
  A.frustum('glow', x, y - .14, z, .37, .37, .02, .02, 1.06, 7, ry, 0xffbd49);
  for (let i = 0; i < 6; i++) A.frustum('glow', ...ring(4 * i, .29, y - .14), .2, .18, .02, .02, .48 + i % 4 * .13, 5, ry, 0xff6815);
  for (const lz of [-2.2, 2.2]) for (const lx of [-2.2, 2.2]) box('glow', lx, y - .75, f.lz + lz, .3, .12, .3, 0xffe2b0);
}
