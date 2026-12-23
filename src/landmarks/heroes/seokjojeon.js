// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, seokjojeon ([JS-DIET-8] 스펙 테이블,공용 헬퍼 활용)
import { UV_METRIC, SEOKJOJEON_SPEC, localFrame, WATER_UV, LandmarkAssembler } from '../index.js';
import { orientedQuad, gridGround, poolRim, flatPoly } from '../shapes.js';
export { poolRim, flatPoly };

export function buildSeokjojeon(A) {
  const o = SEOKJOJEON_SPEC, { V, box, stairs, R } = localFrame(A, o.ry), ground = gridGround(o.gx, o.gz, o.gH);
  const rbox = (b, [x0, x1, z0, z1], y0, y1, hex, grow = 0, bw = 0, fh = 0) =>
    box(b, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0 + grow * 2, y1 - y0, z1 - z0 + grow * 2, hex, bw, fh);
  const SK = o.skirt;
  rbox('stone', o.body, SK, 3, 0xcdc6b8);
  for (const y of [0, 1, 2]) rbox('stone', o.body, y, y + 0.06, 0xb5ad9f, 0.03);
  for (const p of [o.porW, o.porE]) rbox('stone', p, SK, 3, 0xcdc6b8);
  for (const p of [o.ver, o.porS, o.porW, o.porE]) rbox('stone', p, 3, 3.25, 0xe2dccf);
  rbox('stone', o.wall, 3.25, 13, 0xe9e3d7);
  const [wx0, wx1, wz0, wz1] = o.wall;
  const win = (lx, lz, w, d) => {
    box('glass', lx, 4.3, lz, w, 3.4, d, 0x9db4c4, Math.max(w, d), 1.7);
    box('stone', lx, 7.75, lz, w + 0.5, 0.3, d + 0.12, 0xf1ebdf);
    box('glass', lx, 10, lz, w * 0.92, 2.4, d, 0x9db4c4, Math.max(w, d), 1.2);
  };
  for (let x = wx0 + 1.6; x < wx1 - 1; x += 2.9) for (const z of [wz0, wz1]) win(x, z, 1.35, 0.14);
  for (let z = wz0 + 1.6; z < wz1 - 1; z += 2.9) for (const x of [wx0, wx1]) win(x, z, 0.14, 1.35);
  for (let i = 0; i < o.cols.length; i += 2) {
    const lx = o.cols[i], lz = o.cols[i + 1], [x, , z] = V(lx, 0, lz);
    box('stone', lx, 3.25, lz, 1.15, 0.36, 1.15, 0xdcd5c8);
    A.frustum('stone', x, 3.6, z, 0.46, 0.46, 0.4, 0.4, 8.55, 12, 0, 0xf0ebe0, 0, 0, false, false);
    box('stone', lx, 12.15, lz, 1.05, 0.6, 1.05, 0xe6e0d4);
    for (const s of [-1, 1]) { const [vx, , vz] = V(lx + s * 0.5, 0, lz); A.frustum('stone', vx, 12.3, vz, 0.2, 0.2, 0.2, 0.2, 0.42, 8, 0, 0xd6cfc2); }
    box('stone', lx, 12.75, lz, 1.25, 0.25, 1.25, 0xf2ece1);
  }
  for (const p of [[o.ver[0], o.ver[1], o.wall[3], o.ver[3]], [o.ver[0], o.wall[0], o.ver[2], o.wall[3]], [o.wall[1], o.ver[1], o.ver[2], o.wall[3]], o.porS, o.porW, o.porE])
    rbox('stone', p, 9, 9.25, 0xe2dccf);
  for (const [ax, az, bx, bz] of o.rails) {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.55));
    for (let k = 0; k <= n; k++) box('stone', ax + (bx - ax) * k / n, 9.25, az + (bz - az) * k / n, 0.16, 0.8, 0.16, 0xe4ded2);
    A.beam('stone', ...V(ax, 10.12, az), ...V(bx, 10.12, bz), 0.12, 0xefe9de);
  }
  for (const p of [o.ver, o.porS, o.porW, o.porE]) {
    rbox('stone', p, 13, 13.75, 0xe8e2d6);
    rbox('stone', p, 13.75, 14.35, 0xdad3c6, -0.05);
    rbox('stone', p, 14.35, 15, 0xf0eadf, 0.35);
  }
  {
    const [x0, x1, , z1] = o.porS, cx = (x0 + x1) / 2, hwp = (x1 - x0) / 2 + 0.35, zf = z1 + 0.35, zb = o.wall[3] - 0.5, H = 2.5, y0 = 15;
    const gS = A.b.stone, gM = A.b.metal, [sr, sg, sb] = A.rgb(0xe9e3d7, 1), [mr, mg, mb] = A.rgb(0xa7acb4, 1);
    const L = V(cx - hwp, y0, zf), Rp = V(cx + hwp, y0, zf), T = V(cx, y0 + H, zf), fwd = [Math.sin(o.ry), 0, Math.cos(o.ry)];
    const ux = Rp[0] - L[0], uy = Rp[1] - L[1], uz = Rp[2] - L[2], vx = T[0] - L[0], vy = T[1] - L[1], vz = T[2] - L[2];
    if ((uy * vz - uz * vy) * fwd[0] + (ux * vy - uy * vx) * fwd[2] >= 0) gS.pushTri(...L, ...Rp, ...T, sr, sg, sb); else gS.pushTri(...L, ...T, ...Rp, sr, sg, sb);
    for (const s of [-1, 1]) {
      orientedQuad(gM, V(cx + s * hwp, y0, zf), V(cx, y0 + H, zf), V(cx, y0 + H, zb), V(cx + s * hwp, y0, zb), [s * Math.cos(o.ry), 1, -s * Math.sin(o.ry)], mr, mg, mb, 1, 1);
      A.beam('stone', ...V(cx + s * hwp, y0 + 0.1, zf + 0.05), ...V(cx, y0 + H + 0.1, zf + 0.05), 0.2, 0xf2ece1);
    }
  }
  {
    const [x0, x1, z0, z1] = o.roofH, g = A.b.metal, [r, gr, bl] = A.rgb(0xa7acb4, 1);
    const cx = (x0 + x1) / 2, hz = ((z1 - z0) - (x1 - x0)) / 2, zm = (z0 + z1) / 2;
    const c00 = V(x0, 15, z0), c10 = V(x1, 15, z0), c11 = V(x1, 15, z1), c01 = V(x0, 15, z1), rA = V(cx, 17.5, zm - hz), rB = V(cx, 17.5, zm + hz);
    orientedQuad(g, c01, c11, rB, rB, [0, 1, 0], r, gr, bl); orientedQuad(g, c10, c00, rA, rA, [0, 1, 0], r, gr, bl);
    orientedQuad(g, c00, c01, rB, rA, [0, 1, 0], r * 0.92, gr * 0.92, bl * 0.92, 1, 1); orientedQuad(g, c11, c10, rA, rB, [0, 1, 0], r * 0.92, gr * 0.92, bl * 0.92, 1, 1);
  }
  const sx0 = o.porS[0] + 0.2, sx1 = o.porS[1] - 0.2, sz = o.porS[3], yb = ground(0, 25);
  const run = stairs(sx0 + 0.7, sx1 - 0.7, sz, 1, 3.25, yb, 0.62, 0xddd7cb);
  for (const x of [sx0 + 0.35, sx1 - 0.35]) for (let k = 0; k < 4; k++) box('stone', x, SK, sz + run * (k + 0.5) / 4, 0.7, 3.45 - k * (3.45 - yb) / 4 - SK, run / 4 + 0.02, 0xc9c2b4);
  box('glow', 0, 3.27, o.ver[3] - 0.25, 49, 0.08, 0.16, 0xffe2b0);
  for (const x of [o.ver[0] + 0.25, o.ver[1] - 0.25]) box('glow', x, 3.27, -1.5, 0.16, 0.08, 31, 0xffe2b0);
  box('glow', 0.35, 14.95, o.porS[3] + 0.5, 15.5, 0.1, 0.12, 0xffd8a0);
  const flatOnGround = (bucket, x0, x1, z0, z1, dy, hex, nx = 2, nz = 2) => {
    const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a0 = x0 + (x1 - x0) * i / nx, a1 = x0 + (x1 - x0) * (i + 1) / nx, b0 = z0 + (z1 - z0) * j / nz, b1 = z0 + (z1 - z0) * (j + 1) / nz;
      orientedQuad(g, V(a0, ground(a0, b0) + dy, b0), V(a1, ground(a1, b0) + dy, b0), V(a1, ground(a1, b1) + dy, b1), V(a0, ground(a0, b1) + dy, b1), [0, 1, 0], r, gr, bl, (a1 - a0) / UV_METRIC, (b1 - b0) / UV_METRIC);
    }
  };
  flatOnGround('stone', -3.6, 1.6, run + sz, 46, 0.06, 0xd3cdbf, 1, 4);
  for (const [x0, x1, z0, z1] of o.beds) {
    flatOnGround('dark', x0, x1, z0, z1, 0.1, 0x4f7a3a);
    for (const [ax, az, w, d] of [[(x0 + x1) / 2, z0, x1 - x0, 0.3], [(x0 + x1) / 2, z1, x1 - x0, 0.3], [x0, (z0 + z1) / 2, 0.3, z1 - z0], [x1, (z0 + z1) / 2, 0.3, z1 - z0]])
      box('stone', ax, ground(ax, az) - 0.3, az, w, 0.48, d, 0xc8c1b3);
  }
  const top = o.poolTop, [pcx, pcz] = o.poolC, pool = R(o.pool);
  poolRim(A, pool, SK, top, 0.5, 0x8d877c, 0xd4cec2, 0xbab4a8);
  flatPoly(A, 'glass', pool, o.poolTri, top - 0.16, 0x4f6f78, WATER_UV);
  const [fx, , fz] = V(pcx, 0, pcz), b = top - 0.3;
  for (const [bk, dy, r0, r1, h, seg, col] of o.fnt) if (bk !== 'glow') A.frustum(bk, fx, b + dy, fz, r0, r0, r1, r1, h, seg, 0, col);
  // app-ext/fountains.js adds the water of the bowl.
  for (const dz of [-6.6, 6.6]) for (const dx of [-5.6, 5.6]) box('glow', pcx + dx * 0.95, top - 0.12, pcz + dz * 0.95, 0.3, 0.1, 0.3, 0xcfe8ff);
  const mus = R(o.mus), M = LandmarkAssembler.orientPoly(mus);
  A.polyPrism('stone', M, SK, 1.2 - SK, 0xc2bbad, false);
  A.polyPrism('stone', M, 1.2, 10.8, 0xdcd5c8, false);
  A.polyPrism('stone', M, 12, o.musTop - 12, 0xebe5d9, false);
  flatPoly(A, 'stone', mus, o.musTri, o.musTop, 0xbfb8aa);
  for (const [z0, z1] of [[21, 44], [66, 88]]) for (let z = z0; z <= z1; z += 3.2) for (const y of [3.6, 7.8]) box('glass', -36.1, y, z, 0.14, 2.3, 1.2, 0x9db4c4, 1.2, 1.15);
  for (let k = 0; k < 6; k++) { const [x, , z] = V(-31, 0, 47.6 + k * 3); A.frustum('stone', x, 1.2, z, 0.42, 0.42, 0.37, 0.37, 10.6, 12, 0, 0xf0ebe0, 0, 0, false, false); }
  rbox('stone', [-31.7, -30.3, 46.4, 63.2], 11.8, 12.8, 0xf0eadf);
  rbox('stone', o.corr, SK, 4.5, 0xd2cbbd);
}
