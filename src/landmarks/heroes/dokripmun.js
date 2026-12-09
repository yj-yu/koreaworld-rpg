// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — dokripmun ([JS-DIET-8] 스펙 문장 테이블 활용)
import { DOKRIPMUN_SPEC, localFrame } from '../index.js';

export function buildDokripmun(A) {
  const o = DOKRIPMUN_SPEC, W = o.W, D = o.D, hw = W * 0.5, hd = D * 0.5, halfPass = o.passW * 0.5, ry = o.ry, sides = [-1, 1], { P, V, box } = localFrame(A, ry);
  const vDisc = (lcx, cy, lz, r, t0, t1, segs, hex, s) => {
    const g = A.b.accent, color = A.rgb(hex);
    for (let i = 0; i < segs; i++) {
      const a0 = t0 + (t1 - t0) * (i / segs), a1 = t0 + (t1 - t0) * ((i + 1) / segs);
      g.pushTri(...V(s * lcx, cy, lz), ...V(s * (lcx + Math.cos(a0) * r), cy + Math.sin(a0) * r, lz), ...V(s * (lcx + Math.cos(a1) * r), cy + Math.sin(a1) * r, lz), ...color);
    }
  };
  const phw = o.plinthW * 0.5;
  for (const s of sides) box('stone', s * (halfPass + (phw - halfPass) * 0.5), -0.8, 0, phw - halfPass, 1.15, o.plinthD, 0xc4beb2);
  A.archPortalWall(0, -1, 0, W, o.bodyTop + 1, D, ry, [{ x0: -halfPass, x1: halfPass, h: o.passH + 1 }], o.stoneHex, 0x1c1915);
  const shieldY = o.passH + 0.18, shieldZ = hd + 0.19, stone = A.b.stone;
  const rim = A.rgb(0xbfb8aa), face = A.rgb(0xd3ccbf), blossom = A.rgb(0xe9e2d4);
  for (let i = 0; i < o.shield.length; i++) {
    const [x0, y0] = o.shield[i], [x1, y1] = o.shield[(i + 1) % o.shield.length];
    const i0 = V(x0 * 0.87, shieldY + y0 * 0.87, shieldZ + 0.035), i1 = V(x1 * 0.87, shieldY + y1 * 0.87, shieldZ + 0.035);
    stone.pushQuad(...V(x0, shieldY + y0, shieldZ - 0.005), ...V(x1, shieldY + y1, shieldZ - 0.005), ...i1, ...i0, ...rim, 1, 1);
    stone.pushTri(...V(0, shieldY, shieldZ + 0.035), ...i0, ...i1, ...face);
  }
  const ptP = i => { const a = (i - 2) * Math.PI / 10 + Math.PI / 2, r = o.petals[i % 4]; return V(Math.cos(a) * r, shieldY + Math.sin(a) * r, shieldZ + 0.042); };
  for (let i = 0; i < 20; i++) stone.pushTri(...V(0, shieldY, shieldZ + 0.07), ...ptP(i), ...ptP(i + 1), ...blossom);
  for (const s of sides) for (const side of sides) box('stone', side * (halfPass + 0.35), 0.45, s * (hd + 0.06), 0.7, o.passH - halfPass - 0.45, 0.14, 0xe2dcd1);
  box('glow', 0, o.passH - 0.35, 0, 0.2, 0.16, D - 1, 0xffdcaa);
  for (let y = 0.45, k = 0; y < o.bodyTop - 0.5; y += 0.95, k++) {
    const len = k % 2 ? 1 : 1.5;
    for (const sx of sides) {
      box('stone', sx * (hw - len * 0.5 + 0.08), y, 0, len, 0.82, D + 0.16, 0xe0dacf);
      box('stone', sx * (hw + 0.04), y, 0, 0.16, 0.82, D - 2 * len + 0.2, 0xe0dacf);
    }
  }
  const cY = o.bodyTop;
  box('stone', 0, cY, 0, W + 0.5, o.corniceH * 0.45, D + 0.5, 0xe6e0d5);
  box('stone', 0, cY + o.corniceH * 0.45, 0, W + 0.9, o.corniceH * 0.55, D + 0.9, 0xece6db);
  for (const s of sides) for (let x = -hw + 0.4; x <= hw - 0.3; x += 0.7) box('stone', x, cY - 0.32, s * (hd + 0.1), 0.32, 0.3, 0.2, 0xd2ccc0);
  const aY = cY + o.corniceH, aH = o.atticH, pz = hd - 0.15;
  box('stone', 0, aY, 0, W - 0.3, aH, D - 0.3, 0xd9d3c7);
  for (const s of sides) {
    box('stone', 0, aY + 0.45, s * (pz + 0.06), 4.6, 1.6, 0.12, 0xe8e2d7);
    box('accent', 0, aY + 0.6, s * (pz + 0.12), 4.1, 1.3, 0.06, 0x8c877e);
    for (const side of sides) {
      const lcx = side * 3.75, cyy = aY + 1.25, lz = s * (pz + 0.04), cZ = lz + s * 0.02;
      vDisc(lcx, cyy, lz, 0.78, 0, Math.PI * 2, 16, 0xf2efe8, s);
      vDisc(lcx, cyy, cZ, 0.6, 0, Math.PI, 10, 0xb8322c, s);
      vDisc(lcx, cyy, cZ, 0.6, Math.PI, Math.PI * 2, 10, 0x1f4a8f, s);
      vDisc(lcx - 0.3, cyy, lz + s * 0.04, 0.3, Math.PI, Math.PI * 2, 6, 0xb8322c, s);
      vDisc(lcx + 0.3, cyy, lz + s * 0.04, 0.3, 0, Math.PI, 6, 0x1f4a8f, s);
    }
  }
  const tY = aY + aH, sillH = 0.12, balusterH = o.copingH - sillH - sillH, balusterSpan = W - 1.4;
  box('stone', 0, tY, 0, W + 0.2, sillH, D + 0.2, 0xe6e0d5);
  for (const s of sides) {
    const lz = s * (hd - 0.2);
    A.box('stone', ...V(0, tY + sillH + balusterH, lz), balusterSpan + 0.4, sillH, 0.34, ry, 0xe6e0d5, 0, 0, true);
    for (let i = 0; i < 16; i++) {
      const [x, z] = P(balusterSpan * (i / 15 - 0.5), lz);
      for (const [y0, y1, r0, r1] of [[0, 0.28, 0.13, 0.16], [0.28, 0.73, 0.16, 0.09], [0.73, 1, 0.09, 0.115]]) {
        A.frustum('stone', x, tY + sillH + y0 * balusterH, z, r0, r0, r1, r1, (y1 - y0) * balusterH, 6, ry, 0xdcd6ca, 0, 0, false);
      }
    }
  }
  for (const p of o.pillars) {
    const [px, pz] = P(p.lx, p.lz), r = o.pillarR;
    A.frustum('stone', px, -0.5, pz, r + 0.25, r + 0.25, r + 0.25, r + 0.25, 0.75, 10, ry, 0xc9c3b7);
    A.frustum('stone', px, 0.25, pz, r * 0.82, r * 0.82, r * 0.78, r * 0.78, o.pillarH - 0.45, 10, ry, 0xd1cbbf, 0, 0, false, false);
    A.frustum('stone', px, o.pillarH - 0.2, pz, r * 0.95, r * 0.95, r * 0.95, r * 0.95, 0.35, 10, ry, 0xe0dacf);
  }
}
