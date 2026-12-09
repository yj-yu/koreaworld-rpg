// [A16] 전쟁기념관 ([JS-DIET-8] 스펙 박스 테이블 이관)
import { WAR_MEMORIAL_SPEC, localFrame, WATER_UV } from '../index.js';

export function buildWarMemorial(A) {
  const o = WAR_MEMORIAL_SPEC, { V, box, boxes, stairs } = localFrame(A, o.ry), SK = o.skirt;
  boxes(o.plinth);
  for (let lz = 8; lz <= 60; lz += 10) box('stone', 0, 0.07, lz, 108, 0.04, 0.42, 0xbab3a6);
  stairs(-24, 24, 2.2, 1, 2.8, 0, 0.56, 0xd4cec2);
  stairs(-26, 26, 65.5, 1, 0.06, -2.15, 0.95, 0xcfc9bc);
  box('stone', 0, SK, 83, 64, -2.18 - SK, 26, 0xcac3b6);
  const gGlass = A.b.glass, [wr, wg, wb] = A.rgb(0x3a5868, 1), [wu, wv] = WATER_UV;
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 19 : -41, x1 = s > 0 ? 41 : -19, cx = s * 30;
    const p0 = V(x0, 0.24, 24), p1 = V(x1, 0.24, 24), p2 = V(x1, 0.24, 52), p3 = V(x0, 0.24, 52);
    gGlass.pushTri(...p0, ...p3, ...p2, wr, wg, wb, wu, wv, wu, wv, wu, wv);
    gGlass.pushTri(...p0, ...p2, ...p1, wr, wg, wb, wu, wv, wu, wv, wu, wv);
    for (const z of [23.4, 52.6]) box('stone', cx, -0.4, z, 23.6, 0.92, 1.2, 0xcbc4b7);
    for (const x of [x0 - 0.6, x1 + 0.6]) box('stone', x, -0.4, 38, 1.2, 0.92, 28, 0xcbc4b7);
    for (const z of [24.15, 51.85]) box('glow', cx, 0.3, z, 20.4, 0.16, 0.24, 0xffd78e);
  }
  for (const s of [-1, 1]) {
    const cx = s * 50;
    box('stone', cx, 2.8, -45, 48, 26.2, 84, 0xd6d0c4);
    for (const y of [11.5, 15.2, 21.5, 28.2]) box('stone', cx, y, -45, 49.4, 0.95, 85.4, 0xe3ddd1);
    box('glass', cx, 5.8, -2.9, 41, 19.2, 0.35, 0x4e6272, 3.6, 4.2);
    box('stone', cx, 14.4, -2.55, 46, 2.1, 0.9, 0xdad4c8);
    for (let i = 0; i <= 7; i++) box('stone', s * (28 + i * 6.2), 2.8, -2.3, 2.05, 25.4, 1.6, 0xddd7cb);
    for (let lz = -80; lz <= -12; lz += 11) box('stone', s * 74.4, 2.8, lz, 1.1, 25.4, 1.4, 0xcfc9bc);
    box('dark', cx, 29, -46, 36, 1.1, 64, 0x383d44);
    box('glow', cx, 28, -1.8, 44, 0.32, 0.28, 0xffe2ad);
    box('glow', cx, 3.1, -1.9, 44, 0.3, 0.28, 0xffd488);
  }
  boxes(o.hall);
  for (let i = 0; i < 8; i++) {
    const lx = -21 + i * 6;
    box('stone', lx, 2.8, -0.6, 2, 0.7, 2.2, 0xe0dad0);
    box('stone', lx, 3.5, -0.6, 1.65, 19.6, 1.75, 0xdad4c8);
    box('stone', lx, 23.1, -0.6, 2.1, 0.6, 2.3, 0xe6e0d4);
    box('glow', lx, 3, 0.55, 1.15, 1.5, 0.24, 0xffd88c);
  }
  box('glow', 0, 23.45, 0.92, 52, 0.34, 0.28, 0xffe4b4);
  box('glow', 0, 29.85, 0.15, 54, 0.32, 0.28, 0xffe6ba);
  for (const s of [-1, 1]) {
    const gx = s * 67.5;
    box('stone', gx, SK, 48, 9.6, 1.6 - SK, 104, 0xc2bbb0);
    box('stone', gx + s * 3.1, 1.6, 48, 3.4, 8.6, 102, 0xd2ccc0);
    box('stone', gx + s * 1.3, 2.2, 46, 0.35, 6.2, 92, 0x626870);
    box('stone', gx, 10.2, 48, 10.4, 1.5, 104, 0xdfd9cd);
    box('stone', gx, 1.6, 98.8, 9.8, 8.6, 2.8, 0xd6d0c4);
    box('stone', gx, 11.7, 98.8, 10.6, 0.8, 3.4, 0xe4ded2);
    box('glow', gx, 1.9, 100.3, 7.6, 0.45, 0.25, 0xffd88c);
    box('glow', gx - s * 4.5, 10.05, 48, 0.28, 0.26, 96, 0xffd990);
    for (let lz = 2; lz <= 92; lz += 8.5) {
      box('stone', gx - s * 3.6, 1.6, lz, 1.15, 8.6, 1.15, 0xdcd6ca);
      box('glow', gx - s * 3, 1.85, lz, 0.55, 0.9, 0.55, 0xffd688);
    }
  }
  const [acx, , acz] = V(0, 0, 48), arcSpan = 0.86;
  for (const baseAng of [0, Math.PI]) {
    const a0 = baseAng - arcSpan, a1 = baseAng + arcSpan;
    A.splitArcWall('stone', acx, -1.8, acz, 62.5, 45.5, 62.5, 45.5, 2.7, a0, a1, 14, 6.8, o.ry, 0xc6bfb2);
    A.splitArcWall('stone', acx, 8.4, acz, 63, 46, 63, 46, 1.8, a0, a1, 14, 7.4, o.ry, 0xe0dad0);
    A.splitArcWall('glow', acx, 8.22, acz, 57.2, 40.6, 57.2, 40.6, 0.24, a0 + 0.04, a1 - 0.04, 12, 0.45, o.ry, 0xffdc96);
    A.splitArcWall('glow', acx, 9.75, acz, 63.25, 46.25, 63.25, 46.25, 0.26, a0 + 0.04, a1 - 0.04, 12, 0.35, o.ry, 0xffe2a8);
    for (let i = 0; i <= 10; i++) {
      const a = a0 + (a1 - a0) * (i / 10);
      for (const rOff of [0, 4.4]) {
        const [px, , pz] = V(Math.cos(a) * (61.2 - rOff), 0, 48 + Math.sin(a) * (44.2 - rOff));
        A.frustum('stone', px, 0.9, pz, 0.62, 0.62, 0.54, 0.54, 7.5, 8, o.ry, 0xdad4c8, 0, 0, false, false);
      }
      const [gx, , gz] = V(Math.cos(a) * 57, 0, 48 + Math.sin(a) * 40.4);
      A.frustum('glow', gx, 1, gz, 0.34, 0.34, 0.34, 0.34, 0.65, 6, 0, 0xffd688);
    }
  }
  const ty = o.towerY, [tx, , tz] = V(0, 0, 84);
  for (const [y0, r0, r1, h, seg, c] of [[SK, 14.2, 13.8, ty + 0.7 - SK, 20, 0xc5beb0], [ty + 0.7, 11, 10.6, 0.75, 20, 0xd2ccc0], [ty + 1.45, 7.6, 7.2, 0.85, 16, 0xdcd6ca]]) {
    A.frustum('stone', tx, y0, tz, r0, r0, r1, r1, h, seg, 0, c);
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const f = k / 5, y0 = ty + 2.3 + k * 3.6, offX = s * (3.6 - f * 1.55 + f * f * 2.4), w = 2.25 - f * 0.6, d = 3.6 - f * 1.1;
      box('stone', offX, y0, 84, w, 3.68, d, k % 2 ? 0xd8d2c6 : 0xcfc9bc);
      box('metal', offX + s * (w * 0.52), y0 + 0.1, 84, 0.42, 3.5, d * 0.84, 0x6f5a38);
    }
    box('metal', s * 5.6, ty + 1.45, 84, 2, 3.2, 3.8, 0x5f4e34);
  }
  A.ringShell('metal', tx, ty + 14.4, tz, 2.6, 3.5, 2.6, 3.5, 1.6, 16, 1, 0, 0x9c7f46);
  A.frustum('metal', tx, ty + 2.3, tz, 0.78, 0.78, 0.24, 0.24, 21, 8, 0, 0x8a7040);
  A.ringShell('glow', tx, ty + 2.32, tz, 5.4, 6.1, 5.4, 6.1, 0.28, 16, 1, 0, 0xffe09c);
  A.ringShell('glow', tx, ty + 14.9, tz, 3.52, 3.74, 3.52, 3.74, 0.48, 16, 1, 0, 0xffe6a8);
  A.frustum('glow', tx, ty + 22.4, tz, 0.36, 0.36, 0.08, 0.08, 1.5, 8, 0, 0xfff0c4);
  for (const s of [-1, 1]) for (const lz of [74, 84, 94]) {
    const [fx, , fz] = V(s * 22, 0, lz);
    A.frustum('stone', fx, ty - 0.5, fz, 0.7, 0.7, 0.55, 0.55, 1.1, 8, 0, 0xd4cec2);
    A.frustum('metal', fx, ty + 0.6, fz, 0.11, 0.11, 0.06, 0.06, 11.5, 6, 0, 0xcfd6de);
  }
}
