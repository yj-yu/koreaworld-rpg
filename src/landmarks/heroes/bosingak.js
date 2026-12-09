// [A18] 보신각 ([JS-DIET-8] 공용 col · bell 스펙 테이블 활용)
import { BOSINGAK_SPEC, localFrame } from '../index.js';

export function buildBosingak(A) {
  const o = BOSINGAK_SPEC, { V, box, col, stairs } = localFrame(A, o.ry), D = o.D, SK = o.skirt, hz = o.baseD * 0.5;
  box('stone', 0, SK, 0, o.baseW, D - SK, o.baseD, 0xc5beb0);
  box('stone', 0, D - 0.22, 0, o.baseW + 0.5, 0.25, o.baseD + 0.5, 0xdad3c6);
  box('stone', 0, D * 0.45, 0, o.baseW + 0.18, 0.14, o.baseD + 0.18, 0xb8b0a1);
  const runF = stairs(-5, 5, hz + 0.2, 1, D, -1.15, 0.42, 0xd0c9bc);
  for (const sx of [-5.35, 5.35]) for (let k = 0; k < 4; k++) box('stone', sx, SK, hz + 0.2 + runF * (k + 0.5) / 4, 0.65, D + 0.2 - k * ((D + 1.1) / 4) - SK, runF / 4 + 0.04, 0xc3bbb0);
  stairs(-3.2, 3.2, -(hz + 0.2), -1, D, -0.75, 0.42, 0xcbc4b7);
  for (const sx of [-1, 1]) {
    const railZ = hz - 0.35;
    box('stone', sx * (o.baseW * 0.5 - 0.35), D, 0, 0.36, 0.72, o.baseD - 0.8, 0xd4cdc0);
    box('stone', sx * 7.8, D, railZ, 5.2, 0.12, 0.36, 0xc5beb0);
    box('stone', sx * 7.8, D + 0.56, railZ, 5.2, 0.16, 0.36, 0xd4cdc0);
    for (const lx of [5.38, 10.22]) box('stone', sx * lx, D + 0.12, railZ, 0.36, 0.44, 0.36, 0xcac3b7);
    for (let i = 1; i <= 7; i++) {
      const [x, , z] = V(sx * (5.38 + i * 0.605), 0, railZ);
      A.frustum('stone', x, D + 0.12, z, 0.24, 0.18, 0.11, 0.1, 0.22, 4, o.ry, 0xcac3b7, 0, 0, false);
      A.frustum('stone', x, D + 0.34, z, 0.11, 0.1, 0.24, 0.18, 0.22, 4, o.ry, 0xd0c9bd, 0, 0, false);
    }
  }
  for (const sx of [-6.8, 6.8]) box('stone', sx, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);
  const L1H = 4.1, y1Top = D + L1H;
  for (let ix = 0; ix < o.c1x.length; ix++) for (let iz = 0; iz < o.c1z.length; iz++) {
    const edge = ix === 0 || ix === o.c1x.length - 1 || iz === 0 || iz === o.c1z.length - 1;
    const core = (ix === 2 || ix === 3) && (iz === 1 || iz === 3);
    if (!edge && !core) continue;
    box('stone', o.c1x[ix], D, o.c1z[iz], 0.86, 0.34, 0.86, 0xd3ccc0);
    col(o.c1x[ix], D + 0.32, o.c1z[iz], core ? 0.34 : 0.3, L1H - 0.32, 0xa22e22);
  }
  for (const lz of [o.c1z[0], o.c1z[4]]) box('heritage', 0, y1Top - 0.46, lz, o.c1x[5] * 2 + 0.8, 0.46, 0.44, 0x2b6650);
  for (const lx of [o.c1x[0], o.c1x[5]]) box('heritage', lx, y1Top - 0.46, 0, 0.44, 0.46, o.c1z[4] * 2 + 0.8, 0x2b6650);
  A.koreanRoof(...V(0, y1Top + 0.72, 0), o.roof1.w, o.roof1.d, o.roof1.h, o.ry, 0x333940, 0x255b46, 0x4f5761);
  const y2 = 7.75, L2H = 3.85, y2Top = y2 + L2H, rx = 8.55, rz = 6.25;
  box('heritage', 0, y2 - 0.38, 0, 17.6, 0.42, 13, 0x6b3a24);
  for (const s of [-1, 1]) {
    box('heritage', 0, y2 + 0.04, s * rz, rx * 2, 0.24, 0.22, 0x8f2d22);
    box('heritage', 0, y2 + 0.84, s * rz, rx * 2 + 0.2, 0.16, 0.26, 0x9e3224);
    box('heritage', s * rx, y2 + 0.04, 0, 0.22, 0.24, rz * 2, 0x8f2d22);
    box('heritage', s * rx, y2 + 0.84, 0, 0.26, 0.16, rz * 2 + 0.2, 0x9e3224);
  }
  for (let lx = -8; lx <= 8.01; lx += 1.6) for (const s of [-1, 1]) box('heritage', lx, y2 + 0.24, s * rz, 0.14, 0.62, 0.14, 0xb88b44);
  for (let lz = -5.6; lz <= 5.61; lz += 1.4) for (const s of [-1, 1]) box('heritage', s * rx, y2 + 0.24, lz, 0.14, 0.62, 0.14, 0xb88b44);
  for (let ix = 0; ix < o.c2x.length; ix++) for (let iz = 0; iz < o.c2z.length; iz++) {
    if (ix && ix < o.c2x.length - 1 && iz && iz < o.c2z.length - 1) continue;
    col(o.c2x[ix], y2, o.c2z[iz], 0.26, L2H, 0xa22e22);
  }
  for (const lz of [o.c2z[0], o.c2z[4]]) box('heritage', 0, y2Top - 0.42, lz, o.c2x[5] * 2 + 0.7, 0.42, 0.4, 0x2b6650);
  for (const lx of [o.c2x[0], o.c2x[5]]) box('heritage', lx, y2Top - 0.42, 0, 0.4, 0.42, o.c2z[4] * 2 + 0.7, 0x2b6650);
  box('heritage', 0, y2Top - 0.65, 0, 6.2, 0.52, 0.55, 0x7c251c);
  for (const sx of [-2.4, 2.4]) col(sx, y2, 0, 0.28, L2H - 0.35, 0xa22e22);
  A.run(o.bell);
  A.beam('heritage', ...V(1.65, y2 + 1.25, 0), ...V(4.2, y2 + 1.25, 0), 0.16, 0x7a4a28);
  for (const lx of [2.1, 3.6]) A.beam('heritage', ...V(lx, y2 + 1.3, 0), ...V(lx, y2Top - 0.5, 0), 0.05, 0x3b322b);
  box('heritage', 0, y2Top - 0.25, o.c2z[4] + 0.55, 2.8, 1.25, 0.18, 0xb88e42);
  box('heritage', 0, y2Top - 0.12, o.c2z[4] + 0.65, 2.4, 0.98, 0.1, 0x1d1916);
  A.koreanRoof(...V(0, y2Top + 0.65, 0), o.roof2.w, o.roof2.d, o.roof2.h, o.ry, 0x2f353c, 0x255b46, 0x525a64);
  for (const s of [-1, 1]) {
    box('glow', 0, y1Top - 0.18, s * (o.c1z[4] + 0.85), o.baseW - 0.8, 0.22, 0.22, 0xffd182);
    box('glow', 0, y2Top - 0.16, s * (o.c2z[4] + 0.72), 16.4, 0.2, 0.2, 0xffd88e);
    box('glow', s * (o.c1x[5] + 0.85), y1Top - 0.18, 0, 0.22, 0.22, o.baseD - 0.8, 0xffd182);
    box('glow', s * (o.c2x[5] + 0.72), y2Top - 0.16, 0, 0.2, 0.2, 11.8, 0xffd88e);
  }
  A.ringShell('glow', 0, y2 + 0.06, 0, 1.25, 1.6, 1.25, 1.6, 0.16, 12, 1, 0, 0xffe29e);
  A.ringShell('glow', 0, y2Top - 0.26, 0, 0.8, 1.05, 0.8, 1.05, 0.12, 12, 1, 0, 0xffd88a);
  box('glow', 0, D + 0.02, hz + 0.15, 9.6, 0.12, 0.2, 0xffe0a4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('glow', sx * (o.baseW * 0.5 - 0.7), D + 0.04, sz * (o.baseD * 0.5 - 0.7), 0.45, 0.28, 0.45, 0xffe4b4);
}
