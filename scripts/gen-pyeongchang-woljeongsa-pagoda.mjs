// Woljeongsa octagonal nine storey stone pagoda with the seated bodhisattva and Jeokgwangjeon hall.
// Also the shared timber hall, tiled roof and masonry helpers of the Pyeongchang group.
// node scripts/gen-pyeongchang-woljeongsa-pagoda.mjs && node scripts/regional-landmarks/gangwon/finish.mjs pyeongchang-woljeongsa-pagoda
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createHeritageBuilder, exportHeritageGlb, hexToLinear, mulberry32, addBox, addStrut,
} from './lib/heritage-park-kit.mjs';

const { PI, cos, sin, min, max, abs, hypot, round, ceil } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
export const tint = (hex, k) => hexToLinear(hex).map(v => min(1, v * k));

// Builder whose faces are never one flat colour: small seeded variation, dark undersides.
export function painted(seed = 7, emissive = [.72, .5, .24]) {
  const b = createHeritageBuilder({ emissive, seed, matteOpts: { rough: .88, metal: .02 } });
  const rnd = mulberry32(seed), quad = b.pushQuad, tri = b.pushTri;
  const shade = (bk, p, q, r, col) => {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, down = ny / (hypot(nx, ny, nz) || 1);
    const k = bk ? .95 + rnd() * .1 : (.91 + rnd() * .18) * (down < -.35 ? .55 : 1);
    return hexToLinear(col).map(v => min(1, v * k));
  };
  b.pushQuad = (bk, p, q, r, s, col, n) => quad(bk, p, q, r, s, shade(bk, p, q, r, col), n);
  b.pushTri = (bk, p, q, r, col, n) => tri(bk, p, q, r, shade(bk, p, q, r, col), n);
  return b;
}

// Local frame: every kit helper called with the result builds at x, y, z turned by ry.
export function frame(b, x = 0, y = 0, z = 0, ry = 0) {
  const c = cos(ry), s = sin(ry);
  const T = p => [x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c];
  const N = n => n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return {
    pushQuad: (k, p, q, r, t, col, n) => b.pushQuad(k, T(p), T(q), T(r), T(t), col, N(n)),
    pushTri: (k, p, q, r, col, n) => b.pushTri(k, T(p), T(q), T(r), col, N(n)),
    pushIndexedMesh: (k, P, NN, C, I) => b.pushIndexedMesh(k, P.map(T), NN.map(N), C, I),
  };
}
export const block = (b, x, y, z, w, h, d, hex, bk = 0, opts) => addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, hex, bk, opts);
export const bar = addStrut;

// Smooth body of revolution (or of ellipses). rings: [y, rx, rz, dx, dz]
export function lathe(b, cx, cz, rings, hex, sides = 10, { bk = 0, off = 0, smooth = true } = {}) {
  const pt = (r, i) => { const a = off + i / sides * 2 * PI; return [cx + (r[3] || 0) + cos(a) * r[1], r[0], cz + (r[4] || 0) + sin(a) * (r[2] ?? r[1])]; };
  if (!smooth) {
    for (let j = 1; j < rings.length; j++) for (let i = 0; i < sides; i++)
      b.pushQuad(bk, pt(rings[j - 1], i + 1), pt(rings[j - 1], i), pt(rings[j], i), pt(rings[j], i + 1), hex);
    return;
  }
  const P = [], N = [], C = [], I = [], col = hexToLinear(hex);
  rings.forEach((r, j) => {
    const a = rings[max(0, j - 1)], c = rings[min(rings.length - 1, j + 1)], dr = c[1] - a[1], dy = c[0] - a[0], l = hypot(dr, dy) || 1;
    for (let i = 0; i < sides; i++) {
      const t = off + i / sides * 2 * PI, k = .93 + .14 * abs(sin(i * 7.3 + j * 3.1));
      P.push(pt(r, i)); N.push([cos(t) * dy / l, -dr / l, sin(t) * dy / l]); C.push(col.map(v => min(1, v * k)));
      if (j) { const q = (i + 1) % sides, u = (j - 1) * sides, w = j * sides; I.push(u + q, u + i, w + i, u + q, w + i, w + q); }
    }
  });
  b.pushIndexedMesh(bk, P, N, C, I);
}

// Hip and gable (gx < ex) or gable (gz = null) roof. Tile courses run down the slope with raised cover tiles.
export function giwaRoof(b, { ex, ez, gx, gz = null, eave, ridge, lift = .45, pitch = .5, rafters = .55, overhang = 1.5,
  rows: rowN = 3, tiles = ['#3f4548', '#565c5e', '#4a4f50'], wood = '#7c3325', soffit = '#4a7461', gable = '#c9b79a', straw = false }) {
  const hip = gz !== null, sg = hip ? 1 - gz / ez : 0, H = ridge - eave;
  const rise = s => eave + H * (.55 * s + .45 * s * s);
  const y = (x, z, side) => {
    const s = side ? sg * (ex - abs(x)) / (ex - gx) : 1 - abs(z) / ez;
    const c = hip ? (abs(x) / ex) ** 5 * (abs(z) / ez) ** 5 : (abs(x) / ex) ** 4;
    return rise(s) + lift * c + (side ? 0 : .22 * min(1, abs(x) / gx) ** 2 * max(0, (s - sg) / (1 - sg)));
  };
  const zh = x => hip && abs(x) > gx ? gz + (abs(x) - gx) / (ex - gx) * (ez - gz) : 0;
  const slope = (n, half, end, at, rows) => { // at(u, t) -> [x, z]
    for (let i = 0; i < n; i++) {
      const w = [-1 + 2 * i / n, -1 + 2 * (i + .64) / n, -1 + 2 * (i + 1) / n].map(v => v * half);
      const col = tiles[(i * 7 + (i >> 2)) % tiles.length];
      for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) {
        const up = [.075, -.03, .075], a = at(w[k], j / rows, up[k]), c = at(w[k + 1], j / rows, up[k + 1]),
          d = at(w[k + 1], (j + 1) / rows, up[k + 1]), e = at(w[k], (j + 1) / rows, up[k]);
        end ? b.pushQuad(0, c, a, e, d, tint(col, k ? 1.28 : .82)) : b.pushQuad(0, a, c, d, e, tint(col, k ? 1.28 : .82));
      }
    }
  };
  const nx = round(2 * ex / pitch), nz = round(2 * ez / pitch), rows = straw ? 5 : rowN;
  for (const s of [1, -1]) {
    slope(nx, ex, s < 0, (x, t, u) => { const z = lerp(ez, zh(x), t); return [x, y(x, z) + u, s * z]; }, rows);
    if (hip) slope(nz, ez, s > 0, (z, t, u) => {
      const inner = max(gx, gx + (abs(z) - gz) / (ez - gz) * (ex - gx)), x = lerp(ex, inner, t);
      return [s * x, y(x, z, 1) + u, z];
    }, rowN);
    // Eave edge, soffit and rafters
    const edge = (n, half, P) => {
      for (let i = 0; i < n; i++) {
        const u = -half + 2 * half * i / n, v = -half + 2 * half * (i + 1) / n, a = P(u, 0), c = P(v, 0), d = P(v, 1), e = P(u, 1);
        const dn = (p, k) => [p[0], p[1] - k, p[2]];
        b.pushQuad(0, dn(a, .1), dn(c, .1), c, a, tiles[2]); b.pushQuad(0, dn(a, .3), dn(c, .3), dn(c, .1), dn(a, .1), wood);
        b.pushQuad(0, dn(c, .3), dn(a, .3), dn(e, .3), dn(d, .3), tint(soffit, .8));
      }
      if (rafters) for (let i = 0, m = round(2 * half / rafters); i < m; i++) {
        const u = -half + 2 * half * (i + .5) / m; if (hip && abs(u) > half - .25) continue;
        const a = P(u, .04), e = P(u, .96); a[1] -= .37; e[1] -= .37;
        addStrut(b, a, e, .085, '#9c4a2c');
        const o = P(u, 0), dx = Math.sign(round((o[0] - e[0]) * 9)), alongX = abs(o[0] - e[0]) < 1e-6, r = .1;
        const q = alongX ? [[a[0] - r, a[1] - r, a[2] + s * .02], [a[0] + r, a[1] - r, a[2] + s * .02], [a[0] + r, a[1] + r, a[2] + s * .02], [a[0] - r, a[1] + r, a[2] + s * .02]]
          : [[a[0] + dx * .02, a[1] - r, a[2] - r], [a[0] + dx * .02, a[1] - r, a[2] + r], [a[0] + dx * .02, a[1] + r, a[2] + r], [a[0] + dx * .02, a[1] + r, a[2] - r]];
        b.pushQuad(0, ...q, '#4f8f72');
      }
    };
    const oh = min(overhang, ez * .6);
    edge(12, ex, (x, t) => { const z = max(ez - oh * t, hip ? zh(x) : 0), xx = hip ? max(-1, min(1, x / (ex - oh * t))) * (ex - oh * t) : x; return [xx, y(xx, z), s * z]; });
    if (hip) edge(10, ez, (z, t) => { const x = max(ex - oh * t, gx), zz = max(-1, min(1, z / (ez - oh * t))) * (ez - oh * t); return [s * x, y(x, zz, 1), zz]; });
    // Gable wall, bargeboards and verge ridges
    const g = hip ? gz : ez, gxw = gx - (hip ? .35 : .7), m = 5;
    for (let i = 0; i < m; i++) {
      const z0 = g * i / m, z1 = g * (i + 1) / m, base = hip ? y(gx, gz, 1) - .35 : eave - .45;
      for (const q of [1, -1]) {
        const p = [[s * gxw, base, q * z0], [s * gxw, base, q * z1], [s * gxw, y(gx, z1) - .1, q * z1], [s * gxw, y(gx, z0) - .1, q * z0]];
        b.pushQuad(0, ...(s * q > 0 ? p.reverse() : p), gable);
        const A = [s * gx, y(gx, z0), q * z0], B = [s * gx, y(gx, z1), q * z1], f = (P, k) => [P[0] + s * .03, P[1] - k, P[2]];
        b.pushQuad(0, f(A, .55), f(B, .5), f(B, 0), f(A, 0), wood);
        addStrut(b, [A[0] - s * .12, A[1] + .12, A[2]], [B[0] - s * .12, B[1] + .12, B[2]], .15, tiles[0]);
      }
    }
    if (hip) for (const q of [1, -1]) for (let i = 0; i < 3; i++) {
      const at = t => { const x = lerp(gx, ex, t), z = lerp(gz, ez, t); return [s * x, y(x, z) + .14, q * z]; };
      addStrut(b, at(i / 3), at((i + 1) / 3), .16, tiles[0]);
    }
  }
  // Main ridge: a pale mortar course under dark cap tiles, with raised end tiles
  for (let i = 0; i < 8; i++) {
    const x0 = -gx + 2 * gx * i / 8, x1 = x0 + gx / 4, a = y(x0, 0), c = y(x1, 0);
    const at = (x, yy, z) => [x, yy, z];
    for (const [lo, hi, d, col] of [[-.08, .16, .17, '#a9a69b'], [.16, .44, .14, tiles[1]], [.44, .54, .2, tiles[0]]]) {
      for (const s of [1, -1]) { const p = [at(x0, a + lo, s * d), at(x1, c + lo, s * d), at(x1, c + hi, s * d), at(x0, a + hi, s * d)]; b.pushQuad(0, ...(s > 0 ? p : p.reverse()), col); }
      b.pushQuad(0, at(x0, a + hi, d), at(x1, c + hi, d), at(x1, c + hi, -d), at(x0, a + hi, -d), col);
    }
  }
  for (const s of [1, -1]) { const t = y(gx, 0); block(b, s * (gx - .05), t - .1, 0, .3, .74, .46, tiles[0]); block(b, s * (gx + .02), t + .6, 0, .2, .22, .3, tiles[1]); }
  return { y };
}

// Dressed granite platform with visible blocks, cap course and stairs in front
export function podium(b, { hx, hz, h, skirt = 2, stairs = [[0, 3]], stone = '#a8a294', block: bw = 1.5, back = false }) {
  const rows = max(1, round(h / .5));
  for (const [ax, half, off] of [[0, hx, hz], [1, hz, hx]]) for (const s of [1, -1]) {
    const n = max(2, round(2 * half / bw));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n + (r & 1); i++) {
      const sh = r & 1 ? .5 : 0, a = max(-half, -half + 2 * half * (i - sh) / n), c = min(half, -half + 2 * half * (i + 1 - sh) / n);
      const y0 = r ? r * (h - .18) / rows : -skirt, y1 = (r + 1) * (h - .18) / rows - .025, g = .012;
      const P = (u, v) => ax ? [s * off, v, u] : [u, v, s * off], q = [P(a + g, y0), P(c - g, y0), P(c - g, y1), P(a + g, y1)];
      b.pushQuad(0, ...((ax ? s < 0 : s > 0) ? q : q.reverse()), tint(stone, .8 + .25 * abs(sin(i * 5.1 + r * 2.7))));
    }
    const P = (u, v, d) => ax ? [s * (off - d), v, u] : [u, v, s * (off - d)], q = [P(-half, -skirt, .03), P(half, -skirt, .03), P(half, h, .03), P(-half, h, .03)];
    b.pushQuad(0, ...((ax ? s < 0 : s > 0) ? q : q.reverse()), tint(stone, .4));
  }
  block(b, 0, h - .18, 0, 2 * hx + .24, .18, 2 * hz + .24, tint(stone, 1.12), 0, { bottom: true });
  for (const [x, w] of stairs) for (const s of back ? [1, -1] : [1]) {
    const n = max(1, round(h / .17));
    for (let i = 0; i < n; i++) { const top = h * (1 - (i + 1) / (n + 1)); block(b, x, i === n - 1 ? -skirt : -.2, s * (hz + .12 + .32 * (i + .5)), w, top + (i === n - 1 ? skirt : .2), .32, tint(stone, i & 1 ? 1.05 : .93)); }
    for (const q of [1, -1]) { const L = .32 * n; const X = x + q * (w / 2 + .16);
      const A = [X, h + .02, s * (hz + .1)], B = [X, .12, s * (hz + .15 + L)];
      for (const o of [-.15, .15]) { const p = [[X + o, -skirt, A[2]], [X + o, -skirt, B[2]], [X + o, B[1], B[2]], [X + o, A[1], A[2]]]; b.pushQuad(0, ...(o * s < 0 ? p : p.reverse()), stone); }
      b.pushQuad(0, [X - .15, B[1], B[2]], [X + .15, B[1], B[2]], [X + .15, A[1], A[2]], [X - .15, A[1], A[2]], tint(stone, 1.1));
      b.pushQuad(0, [X - .15, -skirt, B[2]], [X + .15, -skirt, B[2]], [X + .15, B[1], B[2]], [X - .15, B[1], B[2]], stone); }
  }
}

// Lattice door or window filling one bay. Face is z = 0 looking to +z, origin at bottom centre.
export function lattice(b, w, h, { leaves = 4, sill = 0, paper = '#cdbd96', frameHex = '#3f6e58', bars = 5, glow = true, panel = .28, step = .24, inset = true } = {}) {
  const lw = w / leaves, q = (x0, x1, y0, y1, z, col, bk = 0) => b.pushQuad(bk, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col);
  if (sill) q(-w / 2, w / 2, 0, sill, .02, '#8a4a34');
  const pb = sill + (h - sill) * panel; q(-w / 2, w / 2, pb, h, .01, paper, glow ? 2 : 0); q(-w / 2, w / 2, sill, pb, .02, tint(frameHex, .8));
  for (let i = 0; i < leaves; i++) {
    const x0 = -w / 2 + i * lw, x1 = x0 + lw, f = .07;
    q(x0 + .012, x0 + f, sill, h, .06, frameHex); q(x1 - f, x1 - .012, sill, h, .06, frameHex);
    q(x0 + f, x1 - f, h - f, h, .06, frameHex); q(x0 + f, x1 - f, sill, sill + f, .06, frameHex); q(x0 + f, x1 - f, pb - f, pb + f / 2, .06, frameHex);
    if (inset) q(x0 + .16, x1 - .16, sill + .17, pb - .16, .035, '#a8553a');
    for (let k = 1; k < bars; k++) { const x = lerp(x0 + f, x1 - f, k / bars); q(x - .014, x + .014, pb, h - f, .045, frameHex); }
    const m = max(3, round((h - pb) / step)); for (let k = 1; k < m; k++) { const y = lerp(pb, h, k / m); q(x0 + f, x1 - f, y - .014, y + .014, .04, frameHex); }
  }
}

// Timber hall on a podium. xs, zs: column lines. Returns the eave height.
export function hall(b, { xs, zs, base = 0, colH = 3.4, r = .22, roof, brackets = 2, step = 1.4, red = '#8b3a28', beam = '#3d6f5b', wall = '#d8c9a8',
  fill = .25, sides = 'wall', open = false, back = 'wall', plaque = null, leaves = 4, door = {}, lite = false }) {
  const X = xs.at(-1), Z = zs.at(-1), top = base + colH;
  const f0 = frame(b, 0, base, 0, 0);
  const onEdge = [];
  for (const x of xs) for (const z of zs) if (abs(x) === X || abs(z) === Z) onEdge.push([x, z]);
  for (const [x, z] of onEdge) {
    lathe(f0, x, z, lite ? [[-.05, r * 1.8], [.2, r * 1.4]] : [[-.05, r * 1.8], [.12, r * 1.65], [.2, r * 1.25]], '#a49d8f', lite ? 6 : 8, { smooth: false });
    lathe(f0, x, z, lite ? [[.15, r * 1.05], [colH, r * .9]] : [[.15, r * 1.02], [colH * .4, r * 1.06], [colH, r * .86]], red, 8);
  }
  const faces = [[X, Z, 0, xs], [Z, X, PI / 2, zs], [X, Z, PI, xs], [Z, X, -PI / 2, zs]];
  faces.forEach(([half, off, ry, lines], k) => {
    const f = frame(b, 0, 0, 0, ry), g = (x, z) => frame(f, x, base, z);
    block(f, 0, top - .42, off, 2 * half, .3, .2, beam, 0, { bottom: true });
    block(f, 0, top - .12, off, 2 * half + .5, .16, .4, '#b8653a', 0, { bottom: true });
    for (let i = 0; i + 1 < lines.length; i++) {
      const a = lines[i], c = lines[i + 1], w = c - a - 2 * r + .04, m = (a + c) / 2;
      // Painted band: pale tips on each end of the beam
      for (const s of [1, -1]) { const x = m + s * (w / 2 - .32); for (const [u, w2, c] of [[x, .08, '#d9cda6'], [x - s * .2, .06, '#b4502f']]) f.pushQuad(0, [u - w2, top - .4, off + .112], [u + w2, top - .4, off + .112], [u + w2, top - .14, off + .112], [u - w2, top - .14, off + .112], c); }
      if (!open) {
        const kind = k === 0 ? 'door' : k === 2 ? back : sides;
        if (kind === 'door' || (kind === 'mixed' && i === lines.length - 2 && k === 1) || (kind === 'mixed' && i === 0 && k === 3)) lattice(g(m, off - .02), w, colH - .42, { leaves: k ? 2 : leaves, sill: .18, ...door });
        else {
          f.pushQuad(0, [m - w / 2, base, off], [m + w / 2, base, off], [m + w / 2, top - .4, off], [m - w / 2, top - .4, off], wall);
          for (const y of [.02, colH * .32, colH * .68]) block(f, m, base + y, off, w, .16, .16, red);
          block(f, m, base + .1, off, .16, colH - .5, .14, red);
        }
      }
    }
    if (brackets && lite) { const n = round(2 * half / step), bt = top + brackets * .3; // stepped clusters, only the faces seen from below
      for (let i = 0; i < n; i++) { const u = frame(f, -half + 2 * half * i / n, top + .04, off, i ? 0 : PI / 4);
        for (let t = 0; t < brackets; t++) { const y = t * .3, d = .2 + t * .3, w = .3 + t * .13, c = t & 1 ? '#5a9a80' : '#2f6656';
          u.pushQuad(0, [-w, y, d], [w, y, d], [w, y + .17, d], [-w, y + .17, d], c); u.pushQuad(0, [-w, y, .1], [w, y, .1], [w, y, d], [-w, y, d], '#234a40');
          u.pushQuad(0, [-.09, y - .02, d + .16], [.09, y - .02, d + .16], [.09, y + .2, d + .16], [-.09, y + .2, d + .16], '#cf9450'); u.pushQuad(0, [-.09, y - .02, d], [.09, y - .02, d], [.09, y - .02, d + .16], [-.09, y - .02, d + .16], '#7c3325'); } }
      f.pushQuad(0, [-half, top, off - .02], [half, top, off - .02], [half, bt + fill, off - .02], [-half, bt + fill, off - .02], '#33443b'); block(f, 0, bt, off + .3, 2 * half + .8, .2, .2, beam); }
    if (brackets && !lite) { const n = round(2 * half / step); for (let i = 0; i <= n; i++) {
      const x = -half + 2 * half * i / n; if (i === n) continue; // the corner belongs to the next face
      const u = frame(f, x, top + .04, off, i ? 0 : PI / 4);
      for (let t = 0; t < brackets; t++) { block(u, 0, t * .24, .08 + t * .14, .16, .15, .5 + t * .38, t & 1 ? '#4d8a70' : '#35664f', 0, { bottom: true }); block(u, 0, t * .24 + .02, 0, .62 + t * .3, .14, .15, '#3f7660', 0, { bottom: true }); for (const s of [1, -1]) block(u, s * (.27 + t * .15), t * .24 + .15, 0, .15, .09, .19, '#c98a4a'); block(u, 0, t * .24 + .15, .3 + t * .33, .17, .09, .15, '#c98a4a'); } } 
      const bt = top + .04 + brackets * .24; f.pushQuad(0, [-half, top, off - .1], [half, top, off - .1], [half, bt + fill, off - .1], [-half, bt + fill, off - .1], '#b99a72'); block(f, 0, bt, off, 2 * half + .2, .22, .24, beam, 0, { bottom: true }); }
  });
  if (open) f0.pushQuad(0, [-X, colH + .3, -Z], [X, colH + .3, -Z], [X, colH + .3, Z], [-X, colH + .3, Z], '#5a3a28');
  if (roof) giwaRoof(b, roof);
  if (plaque) signboard(frame(b, 0, top + .1, Z + plaque.z), plaque.w, plaque.h, plaque.n || 3);
}

// Dark name board with plain pale strokes: legible as a hyeonpan, copies no calligraphy.
export function signboard(b, w, h, n = 3) {
  const q = (x0, x1, y0, y1, z, c) => b.pushQuad(0, [x0, y0, z], [x1, y0, z], [x1, y1, z + .05], [x0, y1, z + .05], c);
  block(b, 0, 0, -.05, w, h, .08, '#6d2c20', 0, { bottom: true }); q(-w / 2 + .09, w / 2 - .09, .09, h - .09, .01, '#191a1c');
  const s = min(h - .3, (w - .3) / n * .75);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w - .3) / n, y = h / 2, u = s / 2, l = s * .055, z = .02, c = '#e6dcc0';
    q(x - u, x + u, y + u * (.55 - .2 * (i % 2)), y + u * (.55 - .2 * (i % 2)) + 2 * l, z, c); q(x - l, x + l, y - u, y + u, z, c); q(x - u * .7, x + u * .7, y - u * .15, y - u * .15 + 2 * l, z, c); q(x - u, x + u, y - u, y - u + 2 * l, z, c); q(x - u * .7, x - u * .7 + 2 * l, y - u, y - u * .15, z, c); }
}

export async function save(b, id) {
  const outPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), `../public/models/heroes/${id}.glb`);
  console.log(await exportHeritageGlb(b, { prefix: id.replaceAll('-', '_'), outPath }));
}
// Triangle share of each part while tuning a budget
export const tris = b => b.buckets.reduce((n, k) => n + k.idx.length / 3, 0);
export const isMain = url => process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(url);

function pagoda(b) {
  const O = PI / 8, S = ['#b8a987', '#c6b896', '#a99a79', '#93866a'];
  const ring = (y, r, i) => { const a = O + i * PI / 4; return [cos(a) * r, y, sin(a) * r]; };
  const band = (y0, r0, y1, r1, hex, split = 1) => { for (let i = 0; i < 8; i++) for (let k = 0; k < split; k++) {
    const m = (y, r, t) => { const p = ring(y, r, i), q = ring(y, r, i + 1); return p.map((v, n) => lerp(v, q[n], t)); };
    b.pushQuad(0, m(y0, r0, (k + 1) / split), m(y0, r0, k / split), m(y1, r1, k / split), m(y1, r1, (k + 1) / split), tint(hex, .86 + .24 * abs(sin(i * 3.7 + k * 5.3 + y0 * 9))));
  } };
  const each = fn => { for (let i = 0; i < 8; i++) fn(frame(b, 0, 0, 0, i * PI / 4), i); };
  const flat = r => r * cos(PI / 8), side = r => 2 * r * sin(PI / 8);
  // Round paved court around the pagoda, then the low octagonal balustrade with its short round posts
  for (let j = 0; j < 3; j++) for (let i = 0, n = 28; i < n; i++) { const R = [9.6, 7.6, 5.4, 3][j], q = [9.6, 7.6, 5.4, 3][j + 1], P = (r, t) => [cos(t / n * 2 * PI) * r, .03, 1.8 + sin(t / n * 2 * PI) * r];
    b.pushQuad(0, P(R, i + 1), P(R, i), P(q, i), P(q, i + 1), (i + j) % 2 ? '#c9c2b2' : '#bdb6a6'); if (!j) { const d = p => [p[0], -1.5, p[2]]; b.pushQuad(0, d(P(R, i + 1)), d(P(R, i)), P(R, i), P(R, i + 1), S[3]); } }
  each(f => { const z = flat(3.75), w = side(3.75); for (const [y0, y1] of [[.12, .22], [.4, .52]]) block(f, 0, y0, z, w, y1 - y0, .14, S[1], 0, { bottom: true });
    for (const x of [-w / 2, 0]) lathe(f, x, z, [[.05, .13], [.62, .14], [.76, .02]], S[0], 5); });
  band(-1.5, 3.05, .12, 3.05, S[3], 2); band(.12, 3.05, .12, 2.3, S[2], 2);
  // Plinth, lower base with paired eye shaped panels, lotus cap, upper base, seat
  band(.12, 2.62, .42, 2.58, S[2], 2); band(.42, 2.58, .46, 2.2, S[1]); band(.46, 2.2, .98, 2.2, S[0]);
  each(f => { const z = flat(2.2) + .005, w = side(2.2);
    for (const s of [-1, 1]) { const n = 7, c = s * w * .235; for (let i = 0; i < n; i++) { const p = t => { const a = t / n * 2 * PI; return [c + cos(a) * .3 * (1 + .1 * cos(4 * a)), .72 + sin(a) * .15, z]; }; f.pushTri(0, [c, .72, z], p(i), p(i + 1), '#6f6c61'); } } });
  band(.98, 2.2, 1.02, 2.36, S[3]); band(1.02, 2.36, 1.1, 2.44, S[1], 2);
  each(f => { const z = flat(2.4), w = side(2.4); for (let i = 0; i < 4; i++) { const x = w * (i / 4 - .375), y0 = 1.09, pet = (s, u, v) => [x + s * w * .115 * u, y0 + .27 * v, z + .07 - .24 * v];
    for (const s of [-1, 1]) { const A = [x, y0, z + .1], B = [x, y0 + .15, z + .09], C = [x, y0 + .3, z - .2]; const D = pet(s, 1, 0), E = pet(s, 1, .5), F = pet(s, .45, .95);
      const t = (p, q, r) => s > 0 ? f.pushTri(0, p, q, r, S[1]) : f.pushTri(0, q, p, r, S[1]); t(A, D, B); t(D, E, B); t(E, F, B); t(F, C, B); } } });
  band(1.1, 2.4, 1.38, 2.02, S[2]); band(1.38, 2.02, 1.46, 1.98, S[1]);
  band(1.46, 1.72, 2.22, 1.72, S[0]);
  each(f => { const z = flat(1.72), w = side(1.72); for (const s of [-1, 1]) block(f, s * (w / 2 - .1), 1.46, z, .2, .76, .07, S[1]); });
  band(2.22, 1.72, 2.26, 2.0, S[3]); band(2.26, 2.0, 2.42, 2.02, S[1], 2); band(2.42, 2.02, 2.5, 1.68, S[2]); band(2.5, 1.62, 2.72, 1.56, S[0]); band(2.72, 1.56, 2.74, 1.3, S[1]);
  // Nine storeys
  let y = 2.74;
  for (let t = 0; t < 9; t++) {
    const k = 1 - t * .049, r = 1.28 * k, h = t ? .53 - t * .012 : 1.12, R = 1.93 * k, next = 1.28 * (k - .049);
    band(y, r, y + h, r * .985, S[t % 2 ? 2 : 0]);
    each((f, i) => { const z = flat(r), w = side(r); for (const s of [-1, 1]) { const o = s * w / 2, n = s * (w / 2 - .16 * k), d = z + .03, F = (p, q, u, v) => s > 0 ? f.pushQuad(0, p, q, u, v, S[1]) : f.pushQuad(0, q, p, v, u, S[1]); F([n, y, d], [o, y, d], [o, y + h, d], [n, y + h, d]); F([n, y, z - .02], [n, y, d], [n, y + h, d], [n, y + h, z - .02]); }
      if (!t && i % 2 === 0) { const nw = i ? .36 : .5, nh = i ? .5 : .72; block(f, 0, y + .2, z, nw + .14, nh + .14, .03, S[1], 0, { bottom: true }); f.pushQuad(0, [-nw / 2, y + .27, z + .02], [nw / 2, y + .27, z + .02], [nw / 2, y + .27 + nh, z + .02], [-nw / 2, y + .27 + nh, z + .02], '#34332f'); } });
    y += h;
    // Angular and rounded supports below a level eave, drip groove, gentle roof and turned up corners
    band(y, r + .07, y + .11, r + .18, S[3]); band(y + .11, r + .18, y + .15, R, S[3]);
    const eH = .13, up = .07, ry1 = y + .15 + eH, topY = y + .47 - t * .008;
    const P = (rr, yy, i, m, l) => { const a = O + i * PI / 4, c = O + (i + 1) * PI / 4; return [lerp(cos(a), cos(c), m) * rr, yy + l * abs(2 * m - 1) ** 2, lerp(sin(a), sin(c), m) * rr]; };
    for (let i = 0; i < 8; i++) for (let m = 0; m < 2; m++) { const u = m / 2, v = u + .5, c = tint(S[(i + t) % 2 ? 1 : 0], .86 + .2 * abs(sin(i * 4.1 + m * 2.3 + t)));
      b.pushQuad(0, P(R, y + .15, i, v, up * .6), P(R, y + .15, i, u, up * .6), P(R + .02, ry1, i, u, up), P(R + .02, ry1, i, v, up), tint(c, .95));
      b.pushQuad(0, P(R + .02, ry1, i, v, up), P(R + .02, ry1, i, u, up), P(next + .05, topY, i, u, 0), P(next + .05, topY, i, v, 0), tint(c, .92)); }
    for (let i = 0; i < 8; i++) { // corner ridge and bell
      const a = O + i * PI / 4, e = rr => [cos(a) * rr, 0, sin(a) * rr], p = e(R), q = e(next + .05);
      const w = e(R - .03), yb = y + .13; b.pushQuad(0, [w[0] - .012, yb - .06, w[2]], [w[0] + .012, yb - .06, w[2]], [w[0] + .012, yb + .1, w[2]], [w[0] - .012, yb + .1, w[2]], '#4a4a3c');
      for (const [ux, uz] of [[.07, 0], [0, .07]]) b.pushQuad(0, [w[0] - ux, yb - .24, w[2] - uz], [w[0] + ux, yb - .24, w[2] + uz], [w[0] + ux * .35, yb - .05, w[2] + uz * .35], [w[0] - ux * .35, yb - .05, w[2] - uz * .35], '#66745a');
    }
    y = topY; band(y, next + .05, y + .001, next, S[1]);
  }
  // Stone finial base, then gilt bronze up to 15.2 m
  const st = S[2], g = '#b98a2e', g2 = '#d8ab4a', k = (15.2 - y) / 3.3;
  const Y = v => y + v * k;
  lathe(b, 0, 0, [[Y(0), .5], [Y(.2), .52], [Y(.2), .62], [Y(.32), .62], [Y(.32), .1]], st, 8, { smooth: false, off: O });
  lathe(b, 0, 0, [[Y(.32), .4], [Y(.45), .43], [Y(.6), .33], [Y(.66), .2]], S[0], 12);
  lathe(b, 0, 0, [[Y(.66), .2], [Y(.78), .4], [Y(.86), .46], [Y(.87), .1]], S[1], 8, { smooth: false, off: O });
  for (let i = 0; i < 3; i++) lathe(b, 0, 0, [[Y(.9 + i * .17), .16], [Y(.94 + i * .17), .34 - i * .04], [Y(1 + i * .17), .34 - i * .04], [Y(1.04 + i * .17), .16]], S[i % 2], 10);
  lathe(b, 0, 0, [[Y(1.38), .07], [Y(3), .035]], g, 6);
  lathe(b, 0, 0, [[Y(1.4), .16], [Y(1.44), .5], [Y(1.52), .5], [Y(1.68), .2], [Y(1.74), .06]], g, 8, { smooth: false, off: O });
  for (let i = 0; i < 8; i++) { const a = O + i * PI / 4, c = cos(a), s = sin(a); bar(b, [c * .5, Y(1.5), s * .5], [c * .57, Y(1.6), s * .57], .02, g2); lathe(b, c * .5, s * .5, [[Y(1.28), .035], [Y(1.4), .012]], g2, 4); }
  for (let i = 0; i < 4; i++) { const f = frame(b, 0, 0, 0, i * PI / 4 + .2); // pierced water flame plates
    for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[.05, 1.85, .34, 1.98], [.34, 1.98, .42, 2.2], [.42, 2.2, .24, 2.36], [.24, 2.36, .05, 2.24], [.3, 2.33, .2, 2.58], [.2, 2.58, .05, 2.7]]) bar(f, [s * x0, Y(y0), 0], [s * x1, Y(y1), 0], .024, g2); }
  for (const [v, r] of [[2.86, .11], [3.05, .08]]) lathe(b, 0, 0, [[Y(v - .1), .02], [Y(v - .04), r], [Y(v + .04), r], [Y(v + .11), .02]], g2, 8);
  lathe(b, 0, 0, [[Y(3.1), .03], [Y(3.2), .05], [Y(3.3), 0.004]], g2, 6);
}

// Kneeling figure with a tall round crown, facing the pagoda. Simple original form after the listed description.
function bodhisattva(b) {
  const f = frame(b, 0, 0, 6.6, PI), s = '#b3a78c', d = '#978b70';
  lathe(f, 0, 0, [[-1, 1.5], [.12, 1.5], [.12, 1.3], [.06, 1.3], [.06, .9], [.2, .9], [.2, .76]], d, 12, { smooth: false });
  lathe(f, 0, 0, [[.2, .74], [.34, .82], [.46, .62], [.52, .5]], s, 10); lathe(f, 0, 0, [[.52, .5], [.62, .64], [.74, .7], [.76, .3]], s, 10);
  lathe(f, 0, 0, [[.74, .5, .58, 0, .06], [.92, .5, .56, 0, .06], [1.05, .37, .4, 0, -.02], [1.18, .28, .25, 0, -.1]], s, 9); // folded legs and lap
  for (const q of [-1, 1]) { lathe(f, q * .22, .34, [[.74, .2, .26], [.9, .2, .28], [1.02, .1, .14]], s, 8); bar(f, [q * .31, 1.52, -.08], [q * .37, 1.24, .04], .085, s); bar(f, [q * .37, 1.24, .04], [q * .05, 1.38, .27], .07, s); }
  lathe(f, 0, 0, [[1.1, .27, .22, 0, -.08], [1.35, .26, .19, 0, -.06], [1.55, .33, .18, 0, -.06], [1.66, .2, .14, 0, -.04], [1.7, .1, .1, 0, -.02], [1.8, .1, .1, 0, 0]], s, 9);
  lathe(f, 0, 0, [[1.76, .07, .07, 0, .02], [1.84, .15, .16, 0, .02], [1.96, .18, .185, 0, .01], [2.07, .17, .17, 0, 0], [2.09, .19, .19], [2.13, .19, .19], [2.16, .165, .165], [2.42, .15, .15], [2.48, .06, .06], [2.5, .01, .01]], s, 9);
  bar(f, [0, 1.95, .185], [0, 1.91, .215], .02, s); for (const q of [-1, 1]) { block(f, q * .185, 1.78, -.01, .035, .2, .07, s); lathe(f, q * .16, -.08, [[1.5, .07], [1.7, .05], [1.9, .04]], d, 5); }
}

const DEM = 1.1; // yard level under the hall above the pagoda court
function jeokgwangjeon(b) {
  const f = frame(b, -.2, DEM, -25.1), xs = [-11.4, -6.9, -2.4, 2.4, 6.9, 11.4], zs = [-8.7, -4.35, 0, 4.35, 8.7], red = '#8d3a2a';
  podium(f, { hx: 13.2, hz: 10.6, h: 1.1, skirt: 3.4, stairs: [[0, 5]], stone: '#b5a78c', block: 2.6 });
  for (const q of [-1, 1]) lathe(frame(f, q * 2.82, .45, 12.95, 0), 0, 0, [[-.5, .3], [.1, .46], [.36, .3], [.42, .02]], '#bdb4a2', 7);
  hall(f, { xs, zs, base: 1.1, colH: 4.3, fill: 1.25, r: .29, brackets: 3, step: 2.28, lite: true, sides: 'mixed', leaves: 4, red, beam: '#2f6f62', door: { bars: 3, step: .5, inset: false, paper: '#567f79', frameHex: '#3d9a8c', panel: .2 },
    roof: { ex: 14.5, ez: 12, gx: 9.6, gz: 6.2, eave: 6.75, ridge: 12.1, lift: .95, pitch: .97, rafters: 2.9, rows: 2, overhang: 2.9, tiles: ['#3b434a', '#4d565d', '#434b52'] }, plaque: { w: 3.4, h: 1.25, z: 1.0 } });
  // Verse boards on the front posts, pale lettering as plain strokes
  for (const x of xs) { const q = (x0, x1, y0, y1, z, c) => f.pushQuad(0, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c);
    q(x - .19, x + .19, 2.0, 4.6, 9.04, '#1d2422'); for (let i = 0; i < 7; i++) q(x - .1, x + .1, 2.15 + i * .34, 2.33 + i * .34, 9.06, '#d8b04a'); }
}

// Plain temple hall in the same yard: tiled hip roof on posts, seen from the court. w x d is the eave outline.
function annex(b, x, z, w, d, y, { eave = 3.7, wood = '#8d3a2a', door = '#2f7a70', wall = '#d3c4a4', tile = '#434a50', inset = 1.5, drop = 2.5, gate = false } = {}) {
  const turned = d > w, f = frame(b, x, y, z, turned ? PI / 2 : 0), L = max(w, d) / 2, D = min(w, d) / 2, H = D * .66, gx = L - D * .62, gz = D * .5;
  const ridge = (A, B) => { for (const s of [-.16, .16]) f.pushQuad(0, [A[0], A[1] - .25, A[2] + s], [B[0], B[1] - .25, B[2] + s], [B[0], B[1] + .06, B[2]], [A[0], A[1] + .06, A[2]], tint(tile, .8)); };
  const s0 = 1 - gz / D, prof = t => eave + H * (.6 * t + .4 * t * t), n = max(4, round(L / 2.6) * 2);
  const Y = (px, pz, t) => prof(t) + .5 * (abs(px) / L) ** 6 * (abs(pz) / D) ** 4;
  for (const s of [1, -1]) {
    const zh = px => abs(px) > gx ? gz + (abs(px) - gx) / (L - gx) * (D - gz) : 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const p = (k, t) => { const px = -L + 2 * L * k / n, pz = lerp(D, zh(px), t); return [px, Y(px, pz, 1 - pz / D), s * pz]; };
      const q = [p(i, j / 2), p(i + 1, j / 2), p(i + 1, (j + 1) / 2), p(i, (j + 1) / 2)];
      f.pushQuad(0, ...(s > 0 ? q : q.reverse()), tint(tile, i & 1 ? 1.16 : .9));
    }
    const m = 4; // hip ends
    for (let i = 0; i < m; i++) { const e = (k, t) => { const v = -1 + 2 * k / m, pz = v * lerp(D, gz, t), px = lerp(L, gx, t); return [s * px, Y(px, pz, t * s0), pz]; };
      const q = [e(i + 1, 0), e(i, 0), e(i, 1), e(i + 1, 1)]; f.pushQuad(0, ...(s > 0 ? q : q.reverse()), tint(tile, i & 1 ? 1.12 : .86)); }
    const g = [[s * (gx - .2), prof(s0) - .1, gz], [s * (gx - .2), prof(s0) - .1, -gz], [s * (gx - .2), prof(1), 0]]; f.pushTri(0, ...(s > 0 ? g : g.reverse()), '#a8805c');
    for (const q of [1, -1]) { ridge( [s * gx, prof(s0) + .12, q * gz], [s * (L - .1), eave + .62, q * (D - .1)]); }
    // Eave edge and shaded soffit with a painted band
    const E = [[-L, D], [-L / 2, D], [L / 2, D], [L, D]], S1 = [[L, D], [L, D / 2], [L, -D / 2], [L, -D]];
    for (const [P, sg] of [[E, 1], [S1, 1]]) for (let i = 0; i < 3; i++) { const h = ([u, v]) => [s * u, Y(u, v, 0), s * v], a = h(P[i]), c = h(P[i + 1]), k = (p, v) => [p[0], p[1] - v, p[2]], c0 = (p, o) => [p[0] - Math.sign(p[0]) * min(abs(p[0]), o), eave - .1, p[2] - Math.sign(p[2]) * min(abs(p[2]), o)];
      f.pushQuad(0, k(a, .28), k(c, .28), c, a, wood); f.pushQuad(0, k(c, .28), k(a, .28), c0(a, inset), c0(c, inset), '#5f4a3a'); }
  }
  block(f, 0, prof(1) - .05, 0, 2 * gx + .3, .5, .34, tint(tile, .82));
  const X = L - inset, Z = D - inset, t = eave - .1;
  block(f, 0, -drop, 0, 2 * X + 1.4, drop + .45, 2 * Z + 1.4, '#b3a78f');
  for (const [half, off, ry, k] of [[X, Z, 0, 0], [Z, X, PI / 2, 1], [X, Z, PI, 2], [Z, X, -PI / 2, 3]]) {
    const g = frame(f, 0, 0, 0, ry), m = max(2, round(half * 2 / 4) | 1), q = (a, c, y0, y1, zz, col, bk = 0) => g.pushQuad(bk, [a, y0, zz], [c, y0, zz], [c, y1, zz], [a, y1, zz], col), long = !(k & 1);
    q(-half, half, t - .85, t - .45, off + .03, '#3a7566'); q(-half, half, t - .45, t, off, tint(wood, .7));
    for (let i = 0; i < m; i++) { const a = -half + 2 * half * i / m, c = a + 2 * half / m, mid = (a + c) / 2;
      if (gate && long && i === (m - 1) / 2) { q(a, c, .45, t - .85, off - .5, '#2b2420'); }
      else { q(a, c, .45, t - .85, off, long ? wood : wall); if (long) { q(a + .35, mid - .06, 1.0, t - 1.1, off + .03, door, 2); q(mid + .06, c - .35, 1.0, t - 1.1, off + .03, tint(door, .9), 2); } else q(a, c, 1.7, 1.9, off + .02, wood); }
      const r = .16; g.pushQuad(0, [a - r, .45, off + .1], [a + r, .45, off + .1], [a + r, t, off + .1], [a - r, t, off + .1], tint(wood, .85)); }
  }
}

// Hall around a small court with a brown metal roof and plain timber walls, east of the pagoda
function quadrangle(b, x, z, w, d, y) {
  const f = frame(b, x, y, z), W = w / 2, D = d / 2, ring = (k, h) => [[-W + k, h, D - k], [W - k, h, D - k], [W - k, h, -D + k], [-W + k, h, -D + k]];
  const A = [ring(0, 4.4), ring(2.6, 5.8), ring(5.4, 8), ring(8, 5.9), ring(10, 4.5)], cols = ['#6b554c', '#7c6257', '#8a6a5d', '#775c51'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = A[j][i], q = A[j][(i + 1) % 4], r = A[j + 1][(i + 1) % 4], s = A[j + 1][i], n = 5;
    for (let k = 0; k < n; k++) { const l = (a, c, t) => a.map((v, o) => lerp(v, c[o], t)); f.pushQuad(0, l(p, q, k / n), l(p, q, (k + 1) / n), l(s, r, (k + 1) / n), l(s, r, k / n), tint(cols[j], k & 1 ? 1.1 : .92)); } }
  for (let i = 0; i < 4; i++) { const p = ring(5.4, 8.1), a = p[i], c = p[(i + 1) % 4]; bar(f, a, c, .22, '#4c3d37'); bar(f, ring(0, 4.5)[i], a, .18, '#4c3d37'); }
  block(f, 0, -1.6, 0, w - 2.4, 5 - 2.9, d - 2.4, '#b9b2a3');
  for (const [half, off, ry] of [[W - 2, D - 2, 0], [D - 2, W - 2, PI / 2], [W - 2, D - 2, PI], [D - 2, W - 2, -PI / 2]]) { const g = frame(f, 0, 0, 0, ry), q = (a, c, y0, y1, zz, col, bk = 0) => g.pushQuad(bk, [a, y0, zz], [c, y0, zz], [c, y1, zz], [a, y1, zz], col), m = round(half * 2 / 3.1);
    q(-half, half, .5, 4.3, off, '#b06a35'); g.pushQuad(0, [half + 2, 4.35, off + 2], [-half - 2, 4.35, off + 2], [-half, 4.2, off], [half, 4.2, off], '#7d4a28'); g.pushQuad(0, [-half - 2, 4.15, off + 2], [half + 2, 4.15, off + 2], [half + 2, 4.4, off + 2], [-half - 2, 4.4, off + 2], '#c0642f');
    for (let i = 0; i < m; i++) { const a = -half + 2 * half * i / m, c = a + 2 * half / m, e = (a + c) / 2; for (const [u, v] of [[a + .3, e - .06], [e + .06, c - .3]]) q(u, v, .95, 3.2, off + .03, '#c98d52', 2); q(a - .15, a + .15, .5, 4.2, off + .08, '#8c4d24'); q(a, c, 3.45, 3.75, off + .05, '#93552a'); } }
}

function precinct(b) {
  const pale = { wood: '#7d4030' };
  annex(b, -36.3, -1.6, 13.1, 38, 2.6, { eave: 3.9 });                       // long hall west of the court
  annex(b, 64.9, -52.4, 20.9, 39.2, .4, { eave: 4.9, drop: 4 });            // large hall at the north east
  annex(b, 21.1, -47.1, 23.6, 11.4, 2.2); annex(b, -3.7, -46.5, 15.7, 7.1, 5, { inset: 1.1, eave: 3.2 });
  annex(b, -25.8, -43.3, 11.5, 7.5, 7, { inset: 1.1, eave: 3.2 }); annex(b, -44.7, -43.3, 21.4, 15, 6.1, { eave: 3.4 });
  annex(b, -80.8, -53.5, 31.1, 10.5, 3.2, pale); for (const x of [-91.8, -69.8]) annex(b, x, -41.5, 8.8, 13.4, 2.8, pale);
  annex(b, -73.5, -4.9, 10.4, 26.1, 2.4, pale); annex(b, -55.4, -12, 16.7, 10.7, 3.6, pale); annex(b, -54.3, 9.4, 20.1, 10.4, 3.6, pale);
  quadrangle(b, 42.9, -8.7, 31.4, 35.3, -2.4);
  annex(b, 4.3, 41.1, 23.2, 10.1, -6.6, { eave: 4.6, gate: true, drop: 3 }); annex(b, -20.6, 34.8, 11, 8, -1.4, { inset: 1.1 });
  annex(b, 41.7, 36.5, 30.7, 20.8, -5.6, { eave: 5.4, drop: 3, tile: '#3f3b40' }); annex(b, 76.8, 15.6, 13.5, 18.5, -3.9);
}

if (isMain(import.meta.url)) {
  const b = painted(48), g = frame(b, 0, 9);
  for (const part of [pagoda, bodhisattva, jeokgwangjeon, precinct]) { const n = tris(b); part(g); console.log(part.name, tris(b) - n); }
  await save(b, 'pyeongchang-woljeongsa-pagoda');
}
