// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — seokjojeon (src/landmarks/index.js에서 무변경 이전)
import { pointInLocalPoly, UV_METRIC, orientedQuad, SEOKJOJEON_SPEC, localFrame, gridGround, WATER_UV, LandmarkAssembler } from '../index.js';

// 수면 테 화강석 호안: 내측 벽 + 갓돌 + 외측 벽 (A10 서울숲 호수 · A09 석조전 분수 공용)
export function poolRim(A, P, bot, top, w, hexIn = 0x8f8a80, hexTop = 0xcfc9bd, hexOut = 0xb4aea2) {
  const g = A.b.stone, [ir, ig, ib] = A.rgb(hexIn, 1.0), [tr, tg, tb] = A.rgb(hexTop, 1.0), [or, og, ob] = A.rgb(hexOut, 1.0);
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
    let nx = ez / L, nz = -ex / L;
    if (pointInLocalPoly((a[0] + b[0]) / 2 + nx * 0.05, (a[1] + b[1]) / 2 + nz * 0.05, P)) { nx = -nx; nz = -nz; } // 외향
    const uS = L / UV_METRIC, a2 = [a[0] + nx * w, a[1] + nz * w], b2 = [b[0] + nx * w, b[1] + nz * w];
    orientedQuad(g, [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [-nx, 0, -nz], ir, ig, ib, uS, 0.3);
    orientedQuad(g, [a[0], top, a[1]], [b[0], top, b[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [0, 1, 0], tr, tg, tb, uS, 0.1);
    orientedQuad(g, [a2[0], bot, a2[1]], [b2[0], bot, b2[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [nx, 0, nz], or, og, ob, uS, 0.3);
  }
}

// 사전 삼각분할(문자코드 − 48) 다각형 수평면 — 상향 법선 자동 정렬
export function flatPoly(A, bucket, P, tri, y, hex, uv = null) {
  const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1.0), T = i => P[tri.charCodeAt(i) - 48];
  for (let i = 0; i < tri.length; i += 3) {
    let a = T(i), b = T(i + 1), c = T(i + 2);
    if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b];
    if (uv) g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, uv[0], uv[1], uv[0], uv[1], uv[0], uv[1]);
    else g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, a[0] / UV_METRIC, a[1] / UV_METRIC, b[0] / UV_METRIC, b[1] / UV_METRIC, c[0] / UV_METRIC, c[1] / UV_METRIC);
  }
}

export function buildSeokjojeon(A) {
  const o = SEOKJOJEON_SPEC, { V, box, stairs, R } = localFrame(A, o.ry), ground = gridGround(o.gx, o.gz, o.gH);
  const rbox = (b, [x0, x1, z0, z1], y0, y1, hex, grow = 0, bw = 0, fh = 0) =>
    box(b, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0 + grow * 2, y1 - y0, z1 - z0 + grow * 2, hex, bw, fh);
  const SK = o.skirt;
  // 1) 지층부 0~3m 화강석 러스티케이션(수평 줄눈 띠) + 측면 포티코 기단 + 1층 바닥 3~3.25
  rbox('stone', o.body, SK, 3, 0xcdc6b8);
  for (const y of [0.0, 1.0, 2.0]) rbox('stone', o.body, y, y + 0.06, 0xb5ad9f, 0.03);
  for (const p of [o.porW, o.porE]) rbox('stone', p, SK, 3, 0xcdc6b8);
  for (const p of [o.ver, o.porS, o.porW, o.porE]) rbox('stone', p, 3, 3.25, 0xe2dccf);
  // 2) 1·2층 벽체 3.25~13 + 창(유리) — 열주 간격 2.9m 베이, 사면
  rbox('stone', o.wall, 3.25, 13, 0xe9e3d7);
  const [wx0, wx1, wz0, wz1] = o.wall;
  const win = (lx, lz, w, d) => {
    box('glass', lx, 4.3, lz, w, 3.4, d, 0x9db4c4, Math.max(w, d), 1.7);
    box('stone', lx, 7.75, lz, w + 0.5, 0.3, d + 0.12, 0xf1ebdf); // 1층 창 상부 소첨
    box('glass', lx, 10.0, lz, w * 0.92, 2.4, d, 0x9db4c4, Math.max(w, d), 1.2);
  };
  for (let x = wx0 + 1.6; x < wx1 - 1.0; x += 2.9) for (const z of [wz0, wz1]) win(x, z, 1.35, 0.14);
  for (let z = wz0 + 1.6; z < wz1 - 1.0; z += 2.9) for (const x of [wx0, wx1]) win(x, z, 0.14, 1.35);
  // 3) 이오니아 거대 열주 44본 (주각 · 배흘림 없는 원주 · 소용돌이 주두 · 정판)
  for (let i = 0; i < o.cols.length; i += 2) {
    const lx = o.cols[i], lz = o.cols[i + 1], [x, , z] = V(lx, 0, lz);
    box('stone', lx, 3.25, lz, 1.15, 0.36, 1.15, 0xdcd5c8);
    A.frustum('stone', x, 3.6, z, 0.46, 0.46, 0.4, 0.4, 8.55, 12, 0, 0xf0ebe0, 0, 0, false, false);
    box('stone', lx, 12.15, lz, 1.05, 0.6, 1.05, 0xe6e0d4);
    for (const s of [-1, 1]) { const [vx, , vz] = V(lx + s * 0.5, 0, lz); A.frustum('stone', vx, 12.3, vz, 0.2, 0.2, 0.2, 0.2, 0.42, 8, 0, 0xd6cfc2); }
    box('stone', lx, 12.75, lz, 1.25, 0.25, 1.25, 0xf2ece1); // 정판 상단 = 엔타블러처 하단 13.0
  }
  // 4) 2층 외부복도 9~9.25 + 석조 난간(동자·손스침) — 열주선 따라
  for (const p of [[o.ver[0], o.ver[1], o.wall[3], o.ver[3]], [o.ver[0], o.wall[0], o.ver[2], o.wall[3]], [o.wall[1], o.ver[1], o.ver[2], o.wall[3]], o.porS, o.porW, o.porE])
    rbox('stone', p, 9, 9.25, 0xe2dccf);
  const rail = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.55));
    for (let k = 0; k <= n; k++) box('stone', ax + (bx - ax) * k / n, 9.25, az + (bz - az) * k / n, 0.16, 0.8, 0.16, 0xe4ded2);
    A.beam('stone', ...V(ax, 10.12, az), ...V(bx, 10.12, bz), 0.12, 0xefe9de);
  };
  // 열주선: 남 z 13.0 · 정면 포티코 z 16.0 · 서 x −24.3 / 포티코 −27.3 · 동 x 24.4 / 포티코 27.3
  rail(-24.3, 13.0, -7.0, 13.0); rail(7.2, 13.0, 24.4, 13.0); rail(-6.8, 16.0, 7.2, 16.0); rail(-6.8, 13.0, -6.8, 16.0); rail(7.2, 13.0, 7.2, 16.0);
  rail(-24.3, -16.0, -24.3, -7.3); rail(-24.3, 1.5, -24.3, 13.0); rail(-27.3, -7.2, -27.3, 1.5); rail(-27.3, -7.2, -24.3, -7.2); rail(-27.3, 1.5, -24.3, 1.5);
  rail(24.3, -16.0, 24.4, -7.3); rail(24.5, 1.5, 24.4, 13.0); rail(27.3, -7.2, 27.4, 1.6); rail(24.4, -7.2, 27.3, -7.2); rail(24.5, 1.5, 27.4, 1.6);
  // 5) 엔타블러처 13~15 (아키트레이브 · 프리즈 · 돌출 코니스) + 평지붕 상면
  for (const p of [o.ver, o.porS, o.porW, o.porE]) {
    rbox('stone', p, 13, 13.75, 0xe8e2d6);
    rbox('stone', p, 13.75, 14.35, 0xdad3c6, -0.05);
    rbox('stone', p, 14.35, 15, 0xf0eadf, 0.35);
  }
  // 6) 정면 페디먼트 15~17.5 (박공 삼각 팀파눔 + 경사 코니스 + 금속 박공지붕)
  {
    const [x0, x1, z0, z1] = o.porS, cx = (x0 + x1) / 2, hwp = (x1 - x0) / 2 + 0.35, zf = z1 + 0.35, zb = o.wall[3] - 0.5, H = 2.5, y0 = 15;
    const gS = A.b.stone, gM = A.b.metal, [sr, sg, sb] = A.rgb(0xe9e3d7, 1.0), [mr, mg, mb] = A.rgb(0xa7acb4, 1.0);
    const L = V(cx - hwp, y0, zf), R = V(cx + hwp, y0, zf), T = V(cx, y0 + H, zf);
    const fwd = [Math.sin(o.ry), 0, Math.cos(o.ry)];
    const ux = R[0] - L[0], uy = R[1] - L[1], uz = R[2] - L[2], vx = T[0] - L[0], vy = T[1] - L[1], vz = T[2] - L[2];
    if ((uy * vz - uz * vy) * fwd[0] + (ux * vy - uy * vx) * fwd[2] >= 0) gS.pushTri(...L, ...R, ...T, sr, sg, sb); else gS.pushTri(...L, ...T, ...R, sr, sg, sb);
    for (const s of [-1, 1]) {
      orientedQuad(gM, V(cx + s * hwp, y0, zf), V(cx, y0 + H, zf), V(cx, y0 + H, zb), V(cx + s * hwp, y0, zb), [s * Math.cos(o.ry), 1, -s * Math.sin(o.ry)], mr, mg, mb, 1, 1);
      A.beam('stone', ...V(cx + s * hwp, y0 + 0.1, zf + 0.05), ...V(cx, y0 + H + 0.1, zf + 0.05), 0.2, 0xf2ece1);
    }
  }
  // 7) 후면 우진각 지붕 15~17.5 (OSM roof:shape=hipped, roof:colour #a7acb4)
  {
    const [x0, x1, z0, z1] = o.roofH, g = A.b.metal, [r, gr, bl] = A.rgb(0xa7acb4, 1.0), y0 = 15, y1 = 17.5;
    const cx = (x0 + x1) / 2, hz = ((z1 - z0) - (x1 - x0)) / 2, zm = (z0 + z1) / 2;
    const c00 = V(x0, y0, z0), c10 = V(x1, y0, z0), c11 = V(x1, y0, z1), c01 = V(x0, y0, z1), rA = V(cx, y1, zm - hz), rB = V(cx, y1, zm + hz);
    orientedQuad(g, c01, c11, rB, rB, [0, 1, 0], r, gr, bl); orientedQuad(g, c10, c00, rA, rA, [0, 1, 0], r, gr, bl);
    orientedQuad(g, c00, c01, rB, rA, [0, 1, 0], r * 0.92, gr * 0.92, bl * 0.92, 1, 1); orientedQuad(g, c11, c10, rA, rB, [0, 1, 0], r * 0.92, gr * 0.92, bl * 0.92, 1, 1);
  }
  // 8) 정면 대계단 (포티코 앞 3m → 지반) + 양측 소맷돌
  const sx0 = o.porS[0] + 0.2, sx1 = o.porS[1] - 0.2, sz = o.porS[3], yb = ground(0, 25);
  const run = stairs(sx0 + 0.7, sx1 - 0.7, sz, 1, 3.25, yb, 0.62, 0xddd7cb);
  for (const x of [sx0 + 0.35, sx1 - 0.35]) for (let k = 0; k < 4; k++) box('stone', x, SK, sz + run * (k + 0.5) / 4, 0.7, 3.45 - k * (3.45 - yb) / 4 - SK, run / 4 + 0.02, 0xc9c2b4);
  // 9) 야간 투광: 지층부 상단 정면·측면 상향 조명 띠 + 페디먼트 하부 조명
  box('glow', 0, 3.27, o.ver[3] - 0.25, 49, 0.08, 0.16, 0xffe2b0);
  for (const x of [o.ver[0] + 0.25, o.ver[1] - 0.25]) box('glow', x, 3.27, -1.5, 0.16, 0.08, 31, 0xffe2b0);
  box('glow', 0.35, 14.95, o.porS[3] + 0.5, 15.5, 0.1, 0.12, 0xffd8a0);

  // 10) 분수 정원: 축선 박석 보도 + 4면 잔디 화단(화강석 경계) + 분수(OSM 외곽 수면 + 호안 + 중앙 2단 수반·물줄기)
  const flatOnGround = (bucket, x0, x1, z0, z1, dy, hex, nx = 2, nz = 2) => {
    const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1.0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a0 = x0 + (x1 - x0) * i / nx, a1 = x0 + (x1 - x0) * (i + 1) / nx, b0 = z0 + (z1 - z0) * j / nz, b1 = z0 + (z1 - z0) * (j + 1) / nz;
      orientedQuad(g, V(a0, ground(a0, b0) + dy, b0), V(a1, ground(a1, b0) + dy, b0), V(a1, ground(a1, b1) + dy, b1), V(a0, ground(a0, b1) + dy, b1), [0, 1, 0], r, gr, bl, (a1 - a0) / UV_METRIC, (b1 - b0) / UV_METRIC);
    }
  };
  flatOnGround('stone', -3.6, 1.6, run + sz, 46, 0.06, 0xd3cdbf, 1, 4);
  for (const [x0, x1, z0, z1] of [[-18, -6, 27.5, 43.5], [3.5, 15.5, 27.5, 43.5], [-23, -12.5, 48, 64], [8.5, 19, 48, 64]]) {
    flatOnGround('dark', x0, x1, z0, z1, 0.1, 0x4f7a3a);
    for (const [ax, az, w, d] of [[(x0 + x1) / 2, z0, x1 - x0, 0.3], [(x0 + x1) / 2, z1, x1 - x0, 0.3], [x0, (z0 + z1) / 2, 0.3, z1 - z0], [x1, (z0 + z1) / 2, 0.3, z1 - z0]])
      box('stone', ax, ground(ax, az) - 0.3, az, w, 0.48, d, 0xc8c1b3);
  }
  const top = o.poolTop, [pcx, pcz] = o.poolC;
  const pool = R(o.pool);
  poolRim(A, pool, SK, top, 0.5, 0x8d877c, 0xd4cec2, 0xbab4a8);
  flatPoly(A, 'glass', pool, o.poolTri, top - 0.16, 0x4f6f78, WATER_UV);
  const [fx, , fz] = V(pcx, 0, pcz), b = top - 0.3;
  A.frustum('stone', fx, b, fz, 1.3, 1.3, 1.2, 1.2, 0.55, 14, 0, 0xcfc8bb);
  A.frustum('stone', fx, b + 0.55, fz, 0.55, 0.55, 2.1, 2.1, 0.55, 16, 0, 0xd9d2c5);
  A.frustum('stone', fx, b + 1.1, fz, 0.32, 0.32, 0.26, 0.26, 1.1, 10, 0, 0xd2cbbd);
  A.frustum('stone', fx, b + 2.2, fz, 0.22, 0.22, 0.95, 0.95, 0.35, 12, 0, 0xddd6c9);
  A.frustum('glow', fx, b + 2.55, fz, 0.07, 0.07, 0.03, 0.03, 1.3, 6, 0, 0xe6f6ff);
  for (const [dx, dz] of [[-5.6, -6.6], [5.6, -6.6], [-5.6, 6.6], [5.6, 6.6]]) box('glow', pcx + dx * 0.95, top - 0.12, pcz + dz * 0.95, 0.3, 0.1, 0.3, 0xcfe8ff);

  // 11) 덕수궁미술관(서관) — #211 서측 외곽 복원: 기단 · 벽체 · 코니스 · 평지붕 + 동측 열주 6본 · 2층 창
  const mus = R(o.mus), M = LandmarkAssembler.orientPoly(mus);
  A.polyPrism('stone', M, SK, 1.2 - SK, 0xc2bbad, false);
  A.polyPrism('stone', M, 1.2, 10.8, 0xdcd5c8, false);
  A.polyPrism('stone', M, 12.0, o.musTop - 12.0, 0xebe5d9, false);
  flatPoly(A, 'stone', mus, o.musTri, o.musTop, 0xbfb8aa);
  for (const [z0, z1] of [[21, 44], [66, 88]]) for (let z = z0; z <= z1; z += 3.2) for (const y of [3.6, 7.8]) box('glass', -36.1, y, z, 0.14, 2.3, 1.2, 0x9db4c4, 1.2, 1.15);
  for (let k = 0; k < 6; k++) {
    const lz = 47.6 + k * 3.0, [x, , z] = V(-31.0, 0, lz);
    A.frustum('stone', x, 1.2, z, 0.42, 0.42, 0.37, 0.37, 10.6, 12, 0, 0xf0ebe0, 0, 0, false, false);
  }
  rbox('stone', [-31.7, -30.3, 46.4, 63.2], 11.8, 12.8, 0xf0eadf);
  rbox('stone', o.corr, SK, 4.5, 0xd2cbbd);
}
