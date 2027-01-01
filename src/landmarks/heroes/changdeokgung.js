// 창덕궁 인정전 ([JS-DIET-8] 스펙 테이블,공용 col/boxes 활용)
import { INJEONGJEON_SPEC, localFrame } from '../index.js';

export function buildInjeongjeon(A) {
  const o = INJEONGJEON_SPEC, { V, box, boxes, col, stairs } = localFrame(A, o.ry), SK = o.skirt, W1 = 1.35, W2 = 2.75;
  boxes(o.base);
  for (const [yB, hx, hz] of [[W1, 16.35, 13.45], [W2, 13.85, 10.85]]) {
    for (const s of [-1, 1]) {
      box('stone', s * hx, yB, 0, 0.38, 0.82, hz * 2, 0xd6cfc2);
      box('stone', s * ((hx + 5.2) * 0.5), yB, hz, hx - 5.2, 0.82, 0.38, 0xd6cfc2);
      box('stone', 0, yB, -hz, hx * 2, 0.82, 0.38, 0xd6cfc2);
      for (const lz of [-hz, 0, hz]) box('stone', s * hx, yB, lz, 0.58, 1.18, 0.58, 0xe2dbd0);
      box('stone', s * 5.2, yB, hz, 0.62, 1.24, 0.62, 0xe2dbd0);
    }
  }
  const r1 = stairs(-5, 5, 13.9, 1, W1, 0, 0.42, 0xd2cbc0);
  const r2 = stairs(-4.8, 4.8, 11.2, 1, W2, W1, 0.42, 0xd4cdc0);
  A.beam('stone', ...V(0, W1 + 0.06, 13.8), ...V(0, 0.14, 13.9 + r1), 1.35, 0xe2dbd0);
  A.beam('stone', ...V(0, W2 + 0.06, 11.1), ...V(0, W1 + 0.14, 11.2 + r2), 1.3, 0xe2dbd0);
  for (const s of [-1, 1]) {
    box('stone', s * 5.3, SK, 13.9 + r1 * 0.5, 0.68, W1 + 0.15 - SK, r1 + 0.2, 0xc8c1b4);
    box('stone', s * 5.1, W1, 11.2 + r2 * 0.5, 0.64, W2 - W1 + 0.15, r2 + 0.2, 0xccc5b8);
    const [dx, , dz] = V(s * 7.8, 0, 9.6);
    A.frustum('metal', dx, W2, dz, 0.68, 0.68, 0.82, 0.82, 0.72, 10, 0, 0x4f4938);
  }
  box('stone', 0, -0.4, 28, 6.2, 0.48, 22, 0xd8d1c4);
  for (const s of [-1, 1]) for (let lz = 20; lz <= 36; lz += 4) box('stone', s * 4.4, 0, lz, 0.36, 1.05, 0.24, 0xd6cfc2);
  const L1H = 5, y1Top = W2 + L1H;
  for (let ix = 0; ix < o.c1x.length; ix++) for (let iz = 0; iz < o.c1z.length; iz++) {
    if (ix > 0 && ix < o.c1x.length - 1 && iz > 0 && iz < o.c1z.length - 1) continue;
    box('stone', o.c1x[ix], W2, o.c1z[iz], 0.92, 0.36, 0.92, 0xd8d1c4);
    col(o.c1x[ix], W2 + 0.34, o.c1z[iz], 0.34, L1H - 0.34);
  }
  box('heritage', 0, W2 + 0.2, 0, 21.8, L1H - 0.5, 16, 0x76261c);
  for (let k = 0; k < 5; k++) {
    const cx = (o.c1x[k] + o.c1x[k + 1]) * 0.5;
    box('stone', cx, W2 + 0.75, 8.08, 3.4, 3.1, 0.14, 0xefe4cc);
    box('stone', cx, W2 + 0.75, -8.08, 3.4, 3.1, 0.14, 0xe8dcc4);
    for (const dx of [-0.85, 0, 0.85]) box('heritage', cx + dx, W2 + 0.75, 8.17, 0.1, 3.1, 0.08, 0x86281c);
    box('heritage', cx, W2 + 1.85, 8.17, 3.45, 0.12, 0.08, 0x86281c);
  }
  for (const lz of [o.c1z[0], o.c1z[4]]) box('heritage', 0, y1Top - 0.48, lz, 23.8, 0.48, 0.48, 0x2b6650);
  for (const lx of [o.c1x[0], o.c1x[5]]) box('heritage', lx, y1Top - 0.48, 0, 0.48, 0.48, 18, 0x2b6650);
  A.koreanRoof(...V(0, y1Top + 0.8, 0), o.roof1.w, o.roof1.d, o.roof1.h, o.ry, 0x333940, 0x255b46, 0x4f5761);
  const y2 = y1Top + 2.85, L2H = 4.25, y2Top = y2 + L2H;
  for (let ix = 0; ix < o.c2x.length; ix++) for (let iz = 0; iz < o.c2z.length; iz++) {
    if (ix > 0 && ix < o.c2x.length - 1 && iz > 0 && iz < o.c2z.length - 1) continue;
    col(o.c2x[ix], y2, o.c2z[iz], 0.28, L2H);
  }
  box('heritage', 0, y2 + 0.15, 0, 17.8, L2H - 0.45, 12.6, 0x72281e);
  for (let k = 0; k < 5; k++) box('stone', (o.c2x[k] + o.c2x[k + 1]) * 0.5, y2 + 0.9, 6.38, 2.7, 2.2, 0.12, 0xefe4cc);
  box('heritage', 0, y2Top - 0.92, o.c2z[4] + 0.65, 3.3, 1.45, 0.18, 0xc29848);
  box('dark', 0, y2Top - 0.8, o.c2z[4] + 0.75, 2.85, 1.12, 0.1, 0x1a1714);
  A.koreanRoof(...V(0, y2Top + 0.75, 0), o.roof2.w, o.roof2.d, o.roof2.h, o.ry, 0x2e343b, 0x245944, 0x525a64);
  for (let i = -2; i <= 2; i++) box('metal', i * 2.8, y2Top + o.roof2.h + 1.15, 0, 0.62, 0.62, 0.86, 0xc9a24c);
  for (const s of [-1, 1]) {
    box('glow', 0, y1Top - 0.18, s * 9.8, 26.8, 0.24, 0.24, 0xffd282);
    box('glow', 0, y2Top - 0.16, s * 7.6, 22, 0.22, 0.22, 0xffda8e);
    box('glow', s * 13, y1Top - 0.18, 0, 0.24, 0.24, 19.6, 0xffd282);
    box('glow', s * 10.6, y2Top - 0.16, 0, 0.22, 0.22, 15.2, 0xffda8e);
    box('glow', s * 17, W1 - 0.18, 0, 0.24, 0.2, 27.6, 0xffd68a);
    box('glow', s * 14.5, W2 - 0.18, 0, 0.24, 0.2, 22.4, 0xffdc96);
    for (const lz of [22, 32]) box('glow', s * 3.6, 0.15, lz, 0.42, 0.35, 0.42, 0xffe0a4);
  }
  boxes(o.glowTail);
}
