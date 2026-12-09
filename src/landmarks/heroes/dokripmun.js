// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — dokripmun (src/landmarks/index.js에서 무변경 이전)
import { DOKRIPMUN_SPEC, localFrame } from '../index.js';

export function buildDokripmun(A) {
  const o = DOKRIPMUN_SPEC;
  const W = o.W, D = o.D, hw = W * 0.5, hd = D * 0.5, pw = o.passW, ry = o.ry;
  const sides = [-1, 1];
  const halfPass = pw * 0.5;
  const { P, V, box } = localFrame(A, ry);
  // 수직 파사드 원판 부채꼴 (태극 문양): 로컬 lz 평면, s=+1 전면(+Z) / -1 후면(-Z) 법선
  const vDisc = (lcx, cy, lz, r, t0, t1, segs, hex, s) => {
    const g = A.b.accent;
    const color = A.rgb(hex);
    for (let i = 0; i < segs; i++) {
      const a0 = t0 + (t1 - t0) * (i / segs), a1 = t0 + (t1 - t0) * ((i + 1) / segs);
      g.pushTri(
        ...V(s * lcx, cy, lz),
        ...V(s * (lcx + Math.cos(a0) * r), cy + Math.sin(a0) * r, lz),
        ...V(s * (lcx + Math.cos(a1) * r), cy + Math.sin(a1) * r, lz),
        ...color,
      );
    }
  };

  // 1) 기단 둘레 장대석. 광장과 홍예 통로의 보행면은 기존 DEM을 따른다.
  const phw = o.plinthW * 0.5;
  for (const s of sides) {
    const cx = s * (halfPass + (phw - halfPass) * 0.5);
    box('stone', cx, -0.8, 0, phw - halfPass, 1.15, o.plinthD, 0xc4beb2); // 통로 바닥 단차 0
  }

  // 2) 본체: 단일 반원 홍예문 석축 (-1.0m 스커트) + 이맛돌
  A.archPortalWall(0, -1.0, 0, W, o.bodyTop + 1.0, D, ry, [{ x0: -halfPass, x1: halfPass, h: o.passH + 1.0 }], o.stoneHex, 0x1c1915);
  // 정면 이맛돌의 방패형 오얏꽃 문장. 공개 사진을 바탕으로 한 비례 근사.
  const shieldY = o.passH + 0.18, shieldZ = hd + 0.19;
  const shield = [[0, -0.42], [0.28, -0.25], [0.34, 0.27], [0, 0.40], [-0.34, 0.27], [-0.28, -0.25]];
  const stone = A.b.stone;
  const rim = A.rgb(0xbfb8aa), face = A.rgb(0xd3ccbf), blossom = A.rgb(0xe9e2d4);
  for (let i = 0; i < shield.length; i++) {
    const [x0, y0] = shield[i], [x1, y1] = shield[(i + 1) % shield.length];
    const outer0 = V(x0, shieldY + y0, shieldZ - 0.005);
    const outer1 = V(x1, shieldY + y1, shieldZ - 0.005);
    const inner0 = V(x0 * 0.87, shieldY + y0 * 0.87, shieldZ + 0.035);
    const inner1 = V(x1 * 0.87, shieldY + y1 * 0.87, shieldZ + 0.035);
    stone.pushQuad(...outer0, ...outer1, ...inner1, ...inner0, ...rim, 1, 1);
    stone.pushTri(...V(0, shieldY, shieldZ + 0.035), ...inner0, ...inner1, ...face);
  }
  const petals = [0.09, 0.18, 0.205, 0.18];
  const petalPoint = i => {
    const angle = (i - 2) * Math.PI / 10 + Math.PI / 2;
    const radius = petals[i % petals.length];
    return V(Math.cos(angle) * radius, shieldY + Math.sin(angle) * radius, shieldZ + 0.042);
  };
  for (let i = 0; i < 20; i++) {
    stone.pushTri(...V(0, shieldY, shieldZ + 0.07), ...petalPoint(i), ...petalPoint(i + 1), ...blossom);
  }
  // 홍예 둘레 아치석 테(전·후면 돌출 띠) + 홍예 천장 야간 조명
  for (const s of sides) for (const side of sides) {
    box('stone', side * (halfPass + 0.35), 0.45, s * (hd + 0.06),
      0.7, o.passH - halfPass - 0.45, 0.14, 0xe2dcd1);
  }
  box('glow', 0, o.passH - 0.35, 0, 0.2, 0.16, D - 1.0, 0xffdcaa);

  // 3) 모서리 우석(퀸) — 교대로 돌출된 화강석 블록 (전·후·측면)
  for (let y = 0.45, k = 0; y < o.bodyTop - 0.5; y += 0.95, k++) {
    const len = k % 2 ? 1.0 : 1.5;
    for (const sx of sides) {
      box('stone', sx * (hw - len * 0.5 + 0.08), y, 0, len, 0.82, D + 0.16, 0xe0dacf);
      box('stone', sx * (hw + 0.04), y, 0, 0.16, 0.82, D - 2 * len + 0.2, 0xe0dacf);
    }
  }

  // 4) 돌림띠 코니스 (2단) + 치형 장식
  const cY = o.bodyTop;
  box('stone', 0, cY, 0, W + 0.5, o.corniceH * 0.45, D + 0.5, 0xe6e0d5);
  box('stone', 0, cY + o.corniceH * 0.45, 0, W + 0.9, o.corniceH * 0.55, D + 0.9, 0xece6db);
  for (const s of sides) {
    for (let x = -hw + 0.4; x <= hw - 0.3; x += 0.7) {
      box('stone', x, cY - 0.32, s * (hd + 0.1), 0.32, 0.3, 0.2, 0xd2ccc0);
    }
  }

  // 5) 상부 아틱 + 현판(전면 한글 · 후면 한자, 문자 미표현) + 좌우 태극 문양
  const aY = cY + o.corniceH, aH = o.atticH;
  box('stone', 0, aY, 0, W - 0.3, aH, D - 0.3, 0xd9d3c7);
  const pz = hd - 0.15;
  for (const s of sides) {
    box('stone', 0, aY + 0.45, s * (pz + 0.06), 4.6, 1.6, 0.12, 0xe8e2d7);   // 현판 테두리
    box('accent', 0, aY + 0.6, s * (pz + 0.12), 4.1, 1.3, 0.06, 0x8c877e);  // 현판 바탕(음각 석재 톤)
    for (const side of sides) {
      const lcx = side * 3.75, cyy = aY + 1.25, lz = s * (pz + 0.04);
      vDisc(lcx, cyy, lz, 0.78, 0, Math.PI * 2, 16, 0xf2efe8, s);     // 흰 바탕
      const colorZ = lz + s * 0.02;
      vDisc(lcx, cyy, colorZ, 0.6, 0, Math.PI, 10, 0xb8322c, s);
      vDisc(lcx, cyy, colorZ, 0.6, Math.PI, Math.PI * 2, 10, 0x1f4a8f, s);
      vDisc(lcx - 0.3, cyy, lz + s * 0.04, 0.3, Math.PI, Math.PI * 2, 6, 0xb8322c, s);          // 태극 곡선
      vDisc(lcx + 0.3, cyy, lz + s * 0.04, 0.3, 0, Math.PI, 6, 0x1f4a8f, s);
    }
  }

  // 6) 전·후면 석조 난간. 동자주 윤곽은 공개 사진을 참고한 근사치다.
  const tY = aY + aH;
  const sillH = 0.12, balusterH = o.copingH - sillH - sillH;
  const balusterSpan = W - 1.4;
  box('stone', 0, tY, 0, W + 0.2, sillH, D + 0.2, 0xe6e0d5);
  for (const s of sides) {
    const lz = s * (hd - 0.2);
    A.box('stone', ...V(0, tY + sillH + balusterH, lz),
      balusterSpan + 0.4, sillH, 0.34, ry, 0xe6e0d5, 0, 0, true);
    for (let i = 0; i < 16; i++) {
      const lx = balusterSpan * (i / 15 - 0.5);
      const [x, z] = P(lx, lz);
      const segment = (y0, y1, r0, r1) =>
        A.frustum('stone', x, tY + sillH + y0 * balusterH, z, r0, r0, r1, r1,
          (y1 - y0) * balusterH, 6, ry, 0xdcd6ca, 0, 0, false);
      segment(0, 0.28, 0.13, 0.16);
      segment(0.28, 0.73, 0.16, 0.09);
      segment(0.73, 1, 0.09, 0.115);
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
