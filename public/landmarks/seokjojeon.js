// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, seokjojeon ([JS-DIET-8] 스펙 테이블,공용 헬퍼 활용)

import { make as shapes } from './shapes.js';

export const make = lib => {
  const { UV_METRIC, SEOKJOJEON_SPEC, localFrame, WATER_UV, LandmarkAssembler } = lib, { orientedQuad, gridGround, poolRim, flatPoly } = shapes(lib);

  function buildSeokjojeon(A) {
    const o = SEOKJOJEON_SPEC, { V, box, stairs, R } = localFrame(A, o.ry), ground = gridGround(o.gx, o.gz, o.gH);
    const rbox = (b, [x0, x1, z0, z1], y0, y1, hex, grow = 0) =>
      A.box(b, ...V((x0 + x1) / 2, y0, (z0 + z1) / 2), x1 - x0 + grow * 2, y1 - y0, z1 - z0 + grow * 2, o.ry, hex, 0, 0, true);
    const SK = o.skirt, east = [o.ver[1], ...o.porE.slice(1)], south = [o.porS[0], o.porS[1], o.ver[3], o.porS[3]];
    // The terrace runs over a visible lower storey with square stone piers.
    // Keep its lining just behind the shafts. Connect both side porticos to it.
    const base = [o.ver[0] + .72, o.ver[1] - .72, o.body[2], o.body[3] - 1];
    rbox('stone', base, SK, 3, 0xc2bbad);
    for (const y of [0, 1, 2]) rbox('stone', base, y, y + .06, 0xb5ad9f, .03);
    const left = [o.porW[0], base[0], ...o.porW.slice(2)];
    for (const p of [o.porS, left, [base[1], ...east.slice(1)]]) rbox('stone', p, SK, 3, 0xcdc6b8);
    rbox('stone', o.ver, SK, .42, 0xcdc6b8);
    for (const p of [o.ver, south, o.porW, east]) rbox('stone', p, 3, 3.25, 0xe2dccf);
    rbox('stone', o.wall, 3.25, 13, 0xe9e3d7);
    const [wx0, wx1, wz0, wz1] = o.wall;
    const win = (lx, lz, w, d) => {
      box('glass', lx, 4.3, lz, w, 3.4, d, 0x9db4c4, Math.max(w, d), 1.7);
      box('stone', lx, 7.75, lz, w + 0.5, 0.3, d + 0.12, 0xf1ebdf);
      box('glass', lx, 10, lz, w * 0.92, 2.4, d, 0x9db4c4, Math.max(w, d), 1.2);
    };
    const bay = (x, y, z, door = false, onMain = false) => {
      const w = door ? 2 : 1.2, h = door ? 3.7 : onMain && y < 5 ? 3.4 : 2.3;
      const trim = (b, dy, width, height, depth, hex) =>
        A.box(b, ...V(x, y + dy, z), width, height, depth, o.ry + (onMain ? 0 : Math.PI / 2), hex, width, height, true);
      trim('metal', 0, w + 0.24, h, 0.14, 0x635549);
      trim('glass', 0.12, w, h - 0.24, 0.24, 0x9db4c4);
      trim('metal', 0, 0.08, h, 0.36, 0x635549);
      trim('metal', h - 0.77, w, 0.08, 0.32, 0x635549);
      trim('stone', h, w + 0.6, 0.24, 0.54, 0xf0eadf);
      if (door) {
        trim('metal', 0, w, 0.34, 0.32, 0x635549);
        trim('glow', h - 0.63, w - 0.12, 0.42, 0.3, 0xffd8a0);
        for (const s of [-0.16, 0.16]) {
          const a = onMain ? s : 0.17, b = onMain ? 0.17 : s;
          A.box('metal', ...V(x + a, y + 0.9, z + b), 0.12, 0.56, 0.12, o.ry, 0xba904e, 0, 0, true);
        }
      } else trim('stone', -0.16, w + 0.48, 0.16, 0.54, 0xe2dccf);
    };
    for (let i = -7; i <= 7; i++) {
      const x = 0.25 + i * 2.8;
      bay(x, i ? 4.3 : 3.25, wz1, !i, true);
      bay(x, 10, wz1, false, true);
    }
    for (let x = wx0 + 1.6; x < wx1 - 1; x += 2.9) win(x, wz0, 1.35, 0.14);
    for (let z = wz0 + 1.6; z < wz1 - 1; z += 2.9) for (const x of [wx0, wx1]) win(x, z, 0.14, 1.35);
    for (let i = 0; i < o.cols.length; i += 2) {
      const lx = o.cols[i], lz = o.cols[i + 1], [x, , z] = V(lx, 0, lz);
      if (Math.abs(lx) < 25 && lz < 15)
        box('stone', lx, .4, lz, 1.24, 2.6, 1.24, 0xd6cfc2);
      box('stone', lx, 3.25, lz, 1.15, 0.36, 1.15, 0xdcd5c8);
      A.frustum('stone', x, 3.6, z, 0.54, 0.54, 0.46, 0.46, 0.2, 8, 0, 0xe6e0d4, 0, 0, false);
      A.frustum('stone', x, 3.8, z, 0.46, 0.46, 0.4, 0.4, 8.35, 12, 0, 0xf0ebe0, 0, 0, false);
      const cap = [lx - 0.525, lx + 0.525, lz - 0.525, lz + 0.525];
      rbox('stone', cap, 12.15, 12.75, 0xe6e0d4);
      for (const s of [-1, 1]) A.frustum('stone', ...V(lx + s * 0.42, 12.3, lz), 0.2, 0.2, 0.2, 0.2, 0.45, 5, 0, 0xd6cfc2, 0, 0, false, true);
      rbox('stone', cap, 12.75, 13, 0xf2ece1, 0.1);
    }
    for (const p of [[o.ver[0], o.ver[1], o.wall[3], o.ver[3]], [o.ver[0], o.wall[0], o.ver[2], o.wall[3]], [o.wall[1], o.ver[1], o.ver[2], o.wall[3]], south, o.porW, east])
      rbox('stone', p, 9, 9.25, 0xe2dccf);
    for (const [ax, az, bx, bz] of o.rails) {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.55));
      for (let k = 0; k <= n; k++) box('stone', ax + (bx - ax) * k / n, 9.25, az + (bz - az) * k / n, 0.16, 0.8, 0.16, 0xe4ded2);
      A.beam('stone', ...V(ax, 10.12, az), ...V(bx, 10.12, bz), 0.12, 0xefe9de);
    }
    for (const p of [o.ver, south, o.porW, east]) {
      rbox('stone', p, 13, 13.75, 0xe8e2d6);
      rbox('stone', p, 13.75, 14.35, 0xdad3c6);
      rbox('stone', p, 14.35, 15, 0xf0eadf, 0.35);
    }
    {
      const [x0, x1, , z1] = o.porS, cx = (x0 + x1) / 2, hwp = (x1 - x0) / 2 + 0.35, zf = z1 + 0.35, zb = o.wall[3] - 0.5, H = 2.5, y0 = 15;
      const gS = A.b.stone, gM = A.b.metal, [sr, sg, sb] = A.rgb(0xe9e3d7, 1), [mr, mg, mb] = A.rgb(0x5a7064, 1);
      gS.pushTri(...V(cx - hwp, y0, zf), ...V(cx + hwp, y0, zf), ...V(cx, y0 + H, zf), sr, sg, sb);
      gS.pushTri(...V(cx + hwp, y0, zb), ...V(cx - hwp, y0, zb), ...V(cx, y0 + H, zb), sr, sg, sb);
      const petal = i => {
        const a = i * Math.PI / 20, r = 0.37 + 0.46 * Math.sqrt(0.5 + 0.5 * Math.sin(a * 5));
        return V(cx + r * Math.cos(a), 16 + r * Math.sin(a), zf);
      };
      for (let i = 0; i < 40; i++)
        gS.pushTri(...V(cx, 16, zf + 0.32), ...petal(i), ...petal(i + 1), sr * 0.7, sg * 0.7, sb * 0.7);
      for (const s of [-1, 1]) {
        orientedQuad(gM, V(cx + s * hwp, y0, zf), V(cx, y0 + H, zf), V(cx, y0 + H, zb), V(cx + s * hwp, y0, zb), [s * Math.cos(o.ry), 1, -s * Math.sin(o.ry)], mr, mg, mb, 1, 1);
        A.beam('stone', ...V(cx + s * hwp, y0 + 0.1, zf + 0.05), ...V(cx, y0 + H + 0.1, zf + 0.05), 0.2, 0xf2ece1);
      }
    }
    // 지붕 (위성사진): 회색 평지붕, 가운데를 앞뒤로 지나는 청록 지붕 두 채, 그 양옆의 굴뚝, 가장자리 난간. 높이는 추정.
    {
      const g = A.b.metal, up = [0, 1, 0];
      const plane = (a, b, c, d, hex, k = 1) => orientedQuad(g, a, b, c, d, up, ...A.rgb(hex, k), 1, 1);
      const flat = ([x0, x1, z0, z1], y, hex) => plane(V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), hex);
      const [vx0, vx1, vz0, vz1] = o.ver;
      flat([vx0 + .5, vx1 - .5, vz0 + .4, vz1 - .5], 15.03, 0xa3a29a);
      const hip = (x0, x1, z0, z1, y0, y1) => {
        const cx = (x0 + x1) / 2, zm = (z0 + z1) / 2, hz = Math.max(0, z1 - z0 - (x1 - x0)) / 2;
        const c00 = V(x0, y0, z0), c10 = V(x1, y0, z0), c11 = V(x1, y0, z1), c01 = V(x0, y0, z1), rA = V(cx, y1, zm - hz), rB = V(cx, y1, zm + hz);
        plane(c01, c11, rB, rB, 0x5a7064); plane(c10, c00, rA, rA, 0x5a7064);
        plane(c00, c01, rB, rA, 0x5a7064, .92); plane(c11, c10, rA, rB, 0x5a7064, .92);
        rbox('stone', [x0, x1, z0, z1], 15, y0 + .02, 0xd6cfc2, .25);
      };
      const [x0, x1, z0, z1] = o.roofH;
      hip(x0, x1, z0, z1, 15.7, 18);
      hip(x0, x1, z1 + .7, 11.6, 15.5, 17.2);
      for (const x of [x0 - 1.3, x1 + 1.3]) for (const z of [-9.4, -4.4, .4, 5]) {
        box('stone', x, 15, z, .95, 2.1, 1.7, 0xe4ded2);
        box('stone', x, 17.1, z, 1.2, .22, 1.95, 0xf0eadf);
      }
      // The parapet: a rail on short piers, open between them, broken by the pediment.
      const rail = (ax, az, bx, bz) => {
        const n = Math.round(Math.hypot(bx - ax, bz - az) / 3.6);
        for (let k = 0; k <= n; k++) box('stone', ax + (bx - ax) * k / n, 15, az + (bz - az) * k / n, .42, .95, .42, 0xe8e2d6);
        for (const y of [15.12, 15.88]) A.beam('stone', ...V(ax, y, az), ...V(bx, y, bz), .13, 0xefe9de);
      };
      const n = vz0 + .2, f = vz1 - .1;
      for (const [x, s] of [[vx0 + .2, o.porS[0]], [vx1 - .2, o.porS[1]]]) { rail(x, n, x, f); rail(x, f, s, f); }
      rail(vx0 + .2, n, vx1 - .2, n);
    }
    const sx0 = o.porS[0] + 0.2, sx1 = o.porS[1] - 0.2, sz = o.porS[3], yb = ground(0, 25);
    const run = stairs(sx0 + 0.7, sx1 - 0.7, sz, 1, 3.25, yb, 0.62, 0xddd7cb);
    for (const x of [sx0 + 0.35, sx1 - 0.35]) for (let k = 0; k < 4; k++) box('stone', x, SK, sz + run * (k + 0.5) / 4, 0.7, 3.45 - k * (3.45 - yb) / 4 - SK, run / 4 + 0.02, 0xc9c2b4);
    box('glow', 0, 3.22, o.ver[3] - 0.25, 49, 0.08, 0.16, 0xffe2b0);
    for (const x of [o.ver[0] + 0.25, o.ver[1] - 0.25]) box('glow', x, 3.22, -1.5, 0.16, 0.08, 31, 0xffe2b0);
    A.box('glow', ...V(0.35, 14.95, o.porS[3] + 0.35), 15.5, 0.1, 0.12, o.ry, 0xffd8a0, 0, 0, true);
    const flatOnGround = (bucket, x0, x1, z0, z1, dy, hex, nx = 2, nz = 2) => {
      const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const a0 = x0 + (x1 - x0) * i / nx, a1 = x0 + (x1 - x0) * (i + 1) / nx, b0 = z0 + (z1 - z0) * j / nz, b1 = z0 + (z1 - z0) * (j + 1) / nz;
        orientedQuad(g, V(a0, ground(a0, b0) + dy, b0), V(a1, ground(a1, b0) + dy, b0), V(a1, ground(a1, b1) + dy, b1), V(a0, ground(a0, b1) + dy, b1), [0, 1, 0], r, gr, bl, (a1 - a0) / UV_METRIC, (b1 - b0) / UV_METRIC);
      }
    };
    flatOnGround('stone', -3.6, 1.6, run + sz, 46, 0.06, 0xd3cdbf, 1, 4);
    for (const [x0, x1, z0, z1] of o.beds) {
      flatOnGround('accent', x0, x1, z0, z1, 0.1, 0x8f8455);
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
    // Set the gallery back behind its six columns. Keep the footprint and roof.
    const front = o.mus.slice();
    for (const i of [12, 13]) front[i] = [-33.5, front[i][1]];
    A.polyPrism('stone', LandmarkAssembler.orientPoly(R(front)), 1.2, 10.8, 0xdcd5c8, false);
    A.polyPrism('stone', M, 12, o.musTop - 12, 0xebe5d9, false);
    flatPoly(A, 'stone', mus, o.musTri, o.musTop, 0xbfb8aa);
    for (const [i, z0, z1] of [[8, 21, 44], [16, 66, 89]]) {
      const [a, b] = o.mus[i], [c, d] = o.mus[i + 1];
      for (let z = z0; z <= z1; z += 3.2) for (const y of [3.6, 7.8]) bay(a + (c - a) * (z - b) / (d - b), y, z);
    }
    for (let k = 0; k < 6; k++) {
      const p = 47.25 + k * 3, [x, , z] = V(-32.2, 0, p);
      box('stone', -32.2, 1.2, p, 1.2, 0.3, 1.2, 0xdcd5c8);
      for (const [y, r, s, h] of [[1.5, 0.54, 0.44, 0.22], [1.72, 0.44, 0.38, 9.28], [11, 0.38, 0.46, 0.32], [11.32, 0.46, 0.61, 0.23]])
        A.frustum('stone', x, y, z, r, r, s, s, h, 16, o.ry, 0xf0ebe0, 0, 0, false, false);
      rbox('stone', [-32.9, -31.5, p - 0.7, p + 0.7], 11.55, 11.8, 0xe2dccf);
      if (k < 5) {
        const door = k > 0 && k < 4;
        bay(-33.5, door ? 1.2 : 3.6, p + 1.5, door);
        bay(-33.5, 7.8, p + 1.5);
        rbox('glow', [-32.6, -32, p + 1.2, p + 1.8], 11.74, 11.82, 0xffd8a0);
      }
    }
    flatPoly(A, 'stone', mus, o.musTri, 1.2, 0xe2dccf);
    rbox('stone', [-35.1, -31.2, 46.1, 63.2], 11.8, 12, 0xdcd5c8);
    rbox('stone', [-31.7, -30.9, 46.1, 63.2], 12.45, 12.75, 0xf0eadf);
    rbox('glow', [-31.57, -31.23, 46.4, 63.1], 12.32, 12.4, 0xffd8a0);
    rbox('stone', o.corr, SK, 4.5, 0xd2cbbd);
  }

  return buildSeokjojeon;
};
