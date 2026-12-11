// [A15] 국립중앙박물관 ([JS-DIET-8] 스펙 테이블 이관)
import { NMK_SPEC, localFrame, WATER_UV } from '../index.js';

export function buildNationalMuseum(A) {
  const o = NMK_SPEC, { V, box, boxes, stairs } = localFrame(A, o.ry), SK = o.skirt;
  box('stone', -30, -0.9, 6, 70, 0.98, 76, 0xd8d2c6);
  box('stone', -30, -0.8, 76, 44, 0.88, 66, 0xcfc9bc);
  for (let lz = -26; lz <= 38; lz += 8) box('stone', -30, 0.08, lz, 58, 0.04, 0.45, 0xbab3a6);
  stairs(-56, -4, 42, 1, 0.45, 0, 0.75, 0xd4cec2);
  for (const w of [o.east, o.west]) {
    const cx = (w.x0 + w.x1) * 0.5, cz = (w.z0 + w.z1) * 0.5, W = w.x1 - w.x0, D = w.z1 - w.z0, H = w.h, mainTop = H - 5.5;
    box('stone', cx, SK, cz, W + 4, 2.2 - SK, D + 4, 0xc4bdb0);
    box('stone', cx, 2.05, cz, W + 4.6, 0.28, D + 4.6, 0xdad4c8);
    box('glass', cx, 2.2, cz, W - 4, 8.8, D - 7, 0x8ea9be, 4, 4.4);
    const nPier = Math.max(4, Math.round(W / 12));
    for (let i = 0; i <= nPier; i++) {
      const lx = w.x0 + 2 + (W - 4) * (i / nPier);
      for (const sz of [w.z0 + 1.5, w.z1 - 1.5]) box('stone', lx, 2.2, sz, 2.1, 9, 2.6, 0xd8d2c6);
    }
    for (const sx of [w.x0 + 1.5, w.x1 - 1.5]) for (let k = 0; k < 4; k++) box('stone', sx, 2.2, w.z0 + 6 + (D - 12) * (k / 3), 2.6, 9, 2.2, 0xd4cec2);
    box('stone', cx, 11, cz, W, mainTop - 11, D, 0xd5cfc3);
    for (const y of [11, 19.6, mainTop - 0.8]) box('stone', cx, y, cz, W + 1.4, 0.9, D + 1.4, 0xe2dcd0);
    for (const y of [13.2, 22]) for (const z of [w.z1 + 0.12, w.z0 - 0.12]) box('glass', cx, y, z, W - 8, 3.6, 0.25, 0x93aec3, 3.8, 3.6);
    const nFin = Math.round(W / 6.5);
    for (let i = 1; i < nFin; i++) box('stone', w.x0 + (W * i) / nFin, 11.8, w.z1 + 0.45, 0.65, mainTop - 12.6, 0.9, 0xcac3b6);
    box('glass', cx, mainTop, cz, W - 12, 3.4, D - 12, 0x9db8cc, 4.2, 3.4);
    box('stone', cx, mainTop + 3.4, cz, W - 6, 1.5, D - 6, 0xe0dad0);
    box('dark', cx, mainTop + 4.9, cz, W - 26, 0.6, D - 26, 0x3a3e44);
    const innerX = w.dir > 0 ? w.x0 - 2 : w.x1 + 2;
    for (let s = 0; s < 5; s++) box('stone', innerX - w.dir * (s * 0.75 + 0.4), -0.4, cz, 0.8, 2.2 - s * 0.42 + 0.4, 34, s % 2 ? 0xd0cabd : 0xdad4c8);
    box('glow', cx, 2.35, w.z1 - 0.1, W - 4, 0.36, 0.36, 0xffd58e);
    box('glow', cx, 2.35, w.z0 + 0.1, W - 4, 0.32, 0.32, 0xffd58e);
    box('glow', cx, 10.85, w.z1 + 0.65, W - 6, 0.34, 0.28, 0xffe2ad);
    box('glow', cx, mainTop + 3.15, w.z1 - 2.9, W - 10, 0.32, 0.3, 0xffe5b8);
    for (let i = 0; i <= nPier; i++) box('glow', w.x0 + 2 + (W - 4) * (i / nPier), 2.4, w.z1 - 0.1, 1.1, 1.4, 0.22, 0xffda94);
  }
  boxes(o.sky);
  for (let lz = -18; lz <= 30; lz += 12) {
    box('stone', -30, 29, lz, 68, 0.85, 1.2, 0xcac3b6);
    box('glow', -30, 28.88, lz, 64, 0.26, 0.36, 0xffe0a4);
  }
  box('glow', -30, 33.85, 38.1, 74, 0.32, 0.26, 0xffe4b2);
  for (const px of [-64.5, 4.5]) for (const pz of [-24, 34]) {
    box('stone', px, 2.2, pz, 4.2, 28.5, 4.2, 0xdcd6ca);
    box('glow', px, 2.4, pz + (pz > 0 ? 2.18 : -2.18), 3.2, 1.6, 0.25, 0xffe0a4);
  }
  const mp = o.pond, mcx = (mp.x0 + mp.x1) * 0.5, mcz = (mp.z0 + mp.z1) * 0.5, mw = mp.x1 - mp.x0, md = mp.z1 - mp.z0;
  {
    const g = A.b.glass, [r, gr, bl] = A.rgb(0x3b5866, 1), [u, v] = WATER_UV;
    const p0 = V(mp.x0, mp.y, mp.z0), p1 = V(mp.x1, mp.y, mp.z0), p2 = V(mp.x1, mp.y, mp.z1), p3 = V(mp.x0, mp.y, mp.z1);
    g.pushTri(...p0, ...p3, ...p2, r, gr, bl, u, v, u, v, u, v);
    g.pushTri(...p0, ...p2, ...p1, r, gr, bl, u, v, u, v, u, v);
  }
  for (const z of [mp.z0 - 1.2, mp.z1 + 1.2]) box('stone', mcx, -2.6, z, mw + 4.8, 3.28, 2.4, 0xc8c1b4);
  for (const x of [mp.x0 - 1.2, mp.x1 + 1.2]) box('stone', x, -2.6, mcz, 2.4, 3.28, md, 0xc8c1b4);
  box('stone', mcx, -0.3, mp.z0 - 3.8, mw * 0.72, 0.98, 3.4, 0xd8d1c4);
  for (const z of [mp.z0 + 0.15, mp.z1 - 0.15]) box('glow', mcx, mp.y + 0.08, z, mw - 2, 0.22, 0.32, 0xffd792);
  for (let lx = mp.x0 + 10; lx <= mp.x1 - 10; lx += 16) for (const z of [mp.z0 - 0.8, mp.z1 + 0.8]) box('glow', lx, 0.72, z, 0.6, 0.35, 0.6, 0xffe0a6);
  const cj = o.pav;
  A.run(o.cjBase);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, px = cj.wx + Math.cos(a) * 3.9, pz = cj.wz + Math.sin(a) * 3.9;
    A.frustum('stone', px, 1.37, pz, 0.32, 0.32, 0.28, 0.28, 0.24, 6, 0, 0xd8d1c4);
    A.frustum('heritage', px, 1.61, pz, 0.21, 0.21, 0.19, 0.19, 3.35, 8, 0, 0x9c2d20, 0, 0, false, false);
  }
  A.run(o.cjRoof);
}
