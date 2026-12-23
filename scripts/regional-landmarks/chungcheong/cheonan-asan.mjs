// Cheonan and Asan. Outlines, headings and tracks come from the map; the notes of each place say what is published and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/cheonan-asan.mjs [id ...]
import { createHeritageBuilder, addBox, addBlob, addGinkgoTree, addZelkovaTree, addStoneLantern } from '../../lib/heritage-park-kit.mjs';
import {
  WALL, GLASS, LIT, rect, ellipse, prism, flat, parapet, windows, windowsAll, wallFrame, pane, rib, lathe, dome, tube, sheet, stairs, flagpole, letters, finishSite, survey, toWorld, groundAt,
} from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { abs, min, max, hypot, PI, cos, sin, round, floor } = Math;
const CHEONAN = { gu: '충남 천안시', enGu: 'Cheonan, Chungnam' }, ASAN = { gu: '충남 아산시', enGu: 'Asan, Chungnam' };

// ---- helpers --------------------------------------------------------------------------------------------------------
// The same builder with everything turned by ry and moved to (cx, cy, cz).
function place(b, cx, cz, ry = 0, cy = 0) {
  const c = cos(ry), s = sin(ry), P = p => [cx + p[0] * c + p[2] * s, p[1] + cy, cz - p[0] * s + p[2] * c], N = n => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return { rng: b.rng, buckets: b.buckets, pushTri: (k, p, q, r, h, n) => b.pushTri(k, P(p), P(q), P(r), h, n && N(n)),
    pushQuad: (k, p, q, r, t, h, n) => b.pushQuad(k, P(p), P(q), P(r), P(t), h, n && N(n)), pushIndexedMesh: (k, p, n, h, i) => b.pushIndexedMesh(k, p.map(P), n.map(N), h, i) };
}
// Quad turned so that it looks towards dir.
function face(b, k, p, q, r, t, hex, dir) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
  const d = (u[1] * v[2] - u[2] * v[1]) * dir[0] + (u[2] * v[0] - u[0] * v[2]) * dir[1] + (u[0] * v[1] - u[1] * v[0]) * dir[2];
  if (d >= 0) b.pushQuad(k, p, q, r, t, hex); else b.pushQuad(k, t, r, q, p, hex);
}
/**
 * Tiled roof with rows of cover tiles, ridge along x. g 0 = gable roof (matbae), g > 0 = hip and gable (paljak), the gable stands g inside the short eaves.
 * hx, hz half size at the eaves, wx, wz the walls under it (the soffit ends there), step the distance of the tile rows.
 */
function giwa(b, { hx, hz, g = 0, eave, ridge, lift = .5, pow = 1.3, step = .6, segs = 4, wx, wz, tile = '#4a5157', row = '#3c4247', ridgeHex = '#33383c', cap = null,
  gable = '#ddd8cc', soffit = '#8f6f55', fascia = '#5b4636', drop = .3, rafters = step, rafterHex = '#7a5a43', ridgeH = .8, ridgeW = .5, board = .6, ends = true, verge = ridgeW * .6 }) {
  const Y = (x, z) => {
    const u = abs(x) / hx, v = abs(z) / hz, d = g && abs(x) > hx - g + 1e-6 ? min(hz - abs(z), hx - abs(x)) : hz - abs(z), t = max(0, d / hz);
    return eave + (ridge - eave) * t ** pow + (g ? lift * u ** 4 * v ** 4 : lift * u ** 3 * (1 - .45 * t));
  };
  const X = d => (g ? (d < g - 1e-6 ? hx - d : hx - g) : hx), lv = [], sA = g ? max(2, round(segs * g / hz)) : 0;
  for (let i = 0; i < sA; i++) lv.push(g * i / sA);
  const r0 = g || 0, sB = max(2, segs - sA); for (let i = 0; i <= sB; i++) lv.push(r0 + (hz - r0) * i / sB);
  const m = 10, up = [0, 1, 0];
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < lv.length; i++) { // long slopes
      const d0 = lv[i], d1 = lv[i + 1], e0 = X(d0), e1 = d1 <= r0 + 1e-6 && g ? hx - d1 : X(d1);
      for (let k = 0; k < m; k++) {
        const a = -1 + 2 * k / m, c = a + 2 / m, z0 = s * (hz - d0), z1 = s * (hz - d1), p = (x, z) => [x, Y(x, z), z];
        face(b, WALL, p(a * e0, z0), p(c * e0, z0), p(c * e1, z1), p(a * e1, z1), tile, up);
      }
    }
    for (let i = 0; i < sA; i++) { // short slopes
      const d0 = lv[i], d1 = i + 1 < sA ? lv[i + 1] : g, p = (d, w) => { const z = w * (hz - d); return [s * (hx - d), Y(hx - d + 2e-6, z), z]; };
      for (let k = 0; k < 6; k++) face(b, WALL, p(d0, -1 + k / 3), p(d0, -1 + (k + 1) / 3), p(d1, -1 + (k + 1) / 3), p(d1, -1 + k / 3), tile, up);
    }
    // rows of cover tiles
    const w = step * .27, hh = step * .24, line = (pt, ax, n) => {
      for (let i = 0; i < n; i++) {
        const P = pt(i / n), Q = pt((i + 1) / n), o = (p, k, h) => [p[0] + (ax ? k : 0), p[1] + h, p[2] + (ax ? 0 : k)];
        face(b, WALL, o(P, -w, 0), o(P, 0, hh), o(Q, 0, hh), o(Q, -w, 0), row, ax ? [-1, 1, 0] : [0, 1, -1]);
        face(b, WALL, o(P, w, 0), o(P, 0, hh), o(Q, 0, hh), o(Q, w, 0), row, ax ? [1, 1, 0] : [0, 1, 1]);
      }
    };
    const nx = Math.floor((hx - .2) / step);
    for (let i = -nx; i <= nx; i++) { const x = i * step, D = g && abs(x) > hx - g ? hx - abs(x) : hz - .05; if (D > .3) line(t => { const z = s * (hz - D * t); return [x, Y(x, z), z]; }, true, max(1, round(segs * D / hz))); }
    if (g) for (let i = -Math.floor((hz - .2) / step); i * step < hz; i++) { const z = i * step, D = min(g, hz - abs(z)); if (D > .3) line(t => { const x = s * (hx - D * t); return [x, Y(abs(x) + 2e-6, z), z]; }, false, max(1, round(segs * D / hz))); }
  }
  // ridges: a raised band following the roof
  const band = (pts, h, w, hex, top = hex) => { for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / L * w / 2, nz = (q[0] - p[0]) / L * w / 2, o = (v, k, y) => [v[0] + nx * k, v[1] + y, v[2] + nz * k];
    for (const k of [1, -1]) face(b, WALL, o(p, k, -.2), o(q, k, -.2), o(q, k, h), o(p, k, h), hex, [nx * k, 0, nz * k]);
    face(b, WALL, o(p, 1, h), o(q, 1, h), o(q, -1, h), o(p, -1, h), top, up);
    for (const v of [i ? null : p, i + 2 < pts.length ? null : q]) if (v) b.pushQuad(WALL, o(v, 1, -.2), o(v, -1, -.2), o(v, -1, h), o(v, 1, h), hex);
  } };
  const rx = hx - g, wall = cap || ridgeHex, re = verge > ridgeW ? rx - verge : rx; // verge: distance of the descending ridges from the gable edge
  band(Array.from({ length: 13 }, (_, i) => { const x = -re + 2 * re * i / 12; return [x, Y(x * .999, 0), 0]; }), ridgeH, ridgeW, wall, ridgeHex);
  for (const sx of [1, -1]) {
    if (ends) addBox(b, sx * re - ridgeW * .9, sx * re + ridgeW * .9, Y(rx - .01, 0) - .1, Y(rx - .01, 0) + ridgeH * 1.75, -ridgeW * .62, ridgeW * .62, ridgeHex); // ridge end tile
    for (const s of [1, -1]) {
      const D = Array.from({ length: 5 }, (_, i) => r0 + (hz - r0) * i / 4);
      band(D.map(d => [sx * (rx - verge), Y(rx - .01 - (verge > ridgeW ? verge : 0), hz - d), s * (hz - d)]), ridgeH * .55, ridgeW * .8, wall, ridgeHex);
      if (g) band(Array.from({ length: 5 }, (_, i) => { const d = g * i / 4; return [sx * (hx - d), Y(hx - d, hz - d), s * (hz - d)]; }), ridgeH * .55, ridgeW * .8, wall, ridgeHex);
      // gable: board under the edge and the wall behind
      for (let i = 0; i < 4; i++) {
        const z = k => s * (hz - D[k]), y = k => Y(rx - .01, z(k)), gx = sx * (g ? rx - .25 : wx), base = g ? Y(hx - g - 1e-9 + 2e-6, 0) - .4 : eave - drop, x1 = sx * (rx + .02);
        face(b, WALL, [x1, y(i) - board, z(i)], [x1, y(i + 1) - board, z(i + 1)], [x1, y(i + 1) + .06, z(i + 1)], [x1, y(i) + .06, z(i)], fascia, [sx, 0, 0]);
        if (!g && abs(z(i + 1)) >= wz) continue;
        const za = g ? z(i) : s * min(abs(z(i)), wz), ya = Y(rx - .01, za) - .05;
        face(b, WALL, [gx, min(base, ya), za], [gx, min(base, y(i + 1)), z(i + 1)], [gx, y(i + 1) - .05, z(i + 1)], [gx, ya, za], gable, [sx, 0, 0]);
      }
    }
  }
  // eaves: fascia, soffit up to the walls, rafters
  const q = 12;
  for (const s of [1, -1]) {
    for (let k = 0; k < q; k++) {
      const a = -1 + 2 * k / q, c = a + 2 / q, e = u => Y(u * hx, hz), ix = g ? wx : hx, iy = u => Y(min(abs(u) * ix, hx - g), wz) - drop * 1.1;
      face(b, WALL, [a * hx, e(a) - drop, s * hz], [c * hx, e(c) - drop, s * hz], [c * hx, e(c), s * hz], [a * hx, e(a), s * hz], fascia, [0, 0, s]);
      const mx = (hx + ix) / 2, mz = (hz + wz) / 2, my = u => Y(u * mx, mz) - drop * 1.05;
      face(b, WALL, [a * hx, e(a) - drop, s * hz], [c * hx, e(c) - drop, s * hz], [c * mx, my(c), s * mz], [a * mx, my(a), s * mz], soffit, [0, -1, 0]);
      face(b, WALL, [a * mx, my(a), s * mz], [c * mx, my(c), s * mz], [c * ix, iy(c), s * wz], [a * ix, iy(a), s * wz], soffit, [0, -1, 0]);
      if (g && k < 8) {
        const A = -1 + k / 4, C = A + .25, f = u => Y(hx, u * hz), jy = Y(0, wz) - drop * 1.1;
        face(b, WALL, [s * hx, f(A) - drop, A * hz], [s * hx, f(C) - drop, C * hz], [s * hx, f(C), C * hz], [s * hx, f(A), A * hz], fascia, [s, 0, 0]);
        const ny = u => Y(mx, u * mz) - drop * 1.05;
        face(b, WALL, [s * hx, f(A) - drop, A * hz], [s * hx, f(C) - drop, C * hz], [s * mx, ny(C), C * mz], [s * mx, ny(A), A * mz], soffit, [0, -1, 0]);
        face(b, WALL, [s * mx, ny(A), A * mz], [s * mx, ny(C), C * mz], [s * wx, jy, C * wz], [s * wx, jy, A * wz], soffit, [0, -1, 0]);
      }
    }
    if (rafters) for (let x = -hx + rafters / 2; x < hx; x += rafters) {
      const x1 = g ? x * wx / hx : x, r = rafters * .2, y0 = Y(x, hz) - drop - .02, y1 = Y(min(abs(x1), hx - g), wz) - drop * 1.1 - .02, z0 = s * (hz - .15), z1 = s * wz;
      face(b, WALL, [x - r, y0 - r * 1.6, z0], [x + r, y0 - r * 1.6, z0], [x1 + r, y1 - r * 1.6, z1], [x1 - r, y1 - r * 1.6, z1], rafterHex, [0, -1, 0]);
      face(b, WALL, [x - r, y0 - r * 1.6, z0], [x + r, y0 - r * 1.6, z0], [x + r, y0, z0], [x - r, y0, z0], rafterHex, [0, 0, s]);
      for (const k of [-1, 1]) face(b, WALL, [x + k * r, y0 - r * 1.6, z0], [x1 + k * r, y1 - r * 1.6, z1], [x1 + k * r, y1, z1], [x + k * r, y0, z0], rafterHex, [k, 0, 0]);
    }
  }
  return Y;
}
const post = (b, x, z, y0, y1, r, hex, sides = 10) => lathe(b, x, z, [[r, y0], [r, y1]], hex, { sides });
// Lattice door leaves on a wall frame between u0 and u1.
function lattice(b, f, u0, u1, y0, y1, d, { n = 2, paper = '#d9cfb8', wood = '#5c4029', bars = 3, rows = 4, bucket = WALL } = {}) {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .05, c = a + w - .1, low = y0 + (y1 - y0) * .26, t = .045;
    pane(b, f, a, c, y0, y1, d, wood); pane(b, f, a + .1, c - .1, low, y1 - .1, d + .02, paper, bucket);
    for (let k = 1; k <= bars; k++) { const u = a + .1 + (c - a - .2) * k / (bars + 1); pane(b, f, u - t / 2, u + t / 2, low, y1 - .1, d + .04, wood); }
    for (let k = 1; k <= rows; k++) { const y = low + (y1 - .1 - low) * k / (rows + 1); pane(b, f, a + .1, c - .1, y - t / 2, y + t / 2, d + .05, wood); }
  }
}

// ---- Independence Hall ----------------------------------------------------------------------------------------------
sites['cheonan-independence-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 815, emissive: [.66, .52, .32], matteOpts: { rough: .72, metal: 0 } });
  const granite = '#d3d0c8', light = '#dedbd3', shade = '#b9b6ae', dark = '#3b4347';
  const T0 = 1.8, ZF = 45;
  prism(b, rect(-60, 60, -42, ZF), -9, T0, shade, { roofHex: '#c2bfb6' });
  for (const [y, o] of [[T0 - .45, .35]]) prism(b, rect(-60 - o, 60 + o, -42 - o, ZF + o), y, y + .45, light);
  stairs(b, -33, 33, ZF + .3, -.6, T0, '#c9c6bd', { n: 15, tread: .36 });
  for (const s of [-1, 1]) {
    prism(b, rect(...(s < 0 ? [-35.4, -33] : [33, 35.4]), ZF + .3, ZF + 5.9), -9, 2.5, light);
    for (const x of [0]) prism(b, rect(s * 34.2 - 1, s * 34.2 + 1, ZF + 3.8, ZF + 5.6), 2.5, 4.2, granite);
  }
  // colonnade as in the photograph: eight columns, three wide bays in the middle, two narrower ones at each side, a deep beam, stub brackets, the eaves
  const top = 15.6, cx = [-46, -34.4, -22.9, -7.6, 7.6, 22.9, 34.4, 46], cols = [];
  for (const x of cx) for (const z of [-31, 31]) cols.push([x, z]);
  for (const x of [-47.6, 47.6]) for (const z of [-9.6, 9.6]) cols.push([x, z]);
  for (const [x, z] of cols) {
    addBox(b, x - 1.75, x + 1.75, T0, 2.5, z - 1.75, z + 1.75, shade);
    lathe(b, x, z, [[1.3, 2.5], [1.34, 7], [1.12, top - .3], [1.35, top + .1], [2.2, top + 2.1], [2.2, top + 2.5]], light, { sides: 16 });
    addBox(b, x - 1.5, x + 1.5, top + 2.5, top + 5.6, z - 1.2, z + 1.2, '#8c8475', WALL, { bottom: true });
  }
  const ring = (o, y0, y1, w, hex) => { prism(b, rect(-48 - o, 48 + o, -31 - o, 31 + o), y0, y1, hex, { top: false }); prism(b, rect(-48 - o + w, 48 + o - w, -31 - o + w, 31 + o - w), y0, y1, hex, { top: false }); for (const [y, up] of [[y0, false], [y1, true]]) flat(b, rect(-48 - o, 48 + o, -31 - o, 31 + o), y, shade, { up, holes: [rect(-48 - o + w, 48 + o - w, -31 - o + w, 31 + o - w)] }); };
  ring(-1.5, top - .6, top + 1.8, 2, light); ring(1, top + 2.6, top + 4.2, 1.6, '#a69d8c'); ring(.8, top + 5.2, top + 7, 1.4, '#8c8475');
  addBox(b, -4.8, 4.8, top + .5, top + 2.7, 31.3, 31.7, '#6a4a34', WALL, { bottom: true }); addBox(b, -4.5, 4.5, top + .75, top + 2.45, 31.7, 31.8, '#2b2926'); letters(b, '독립기념관', { x: 0, y: top + .98, z: 31.8, h: 1.25, hex: '#efece2', depth: .08 });
  // white end walls at the four corners, spreading towards the foot
  const flare = [];
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const lv = [[T0, 59.6, 33.4], [6, 57.4, 33], [12, 55.8, 32.8], [22.6, 54.6, 32.6]], x0 = 47.4, z0 = 17.5;
    for (let i = 0; i < 3; i++) { const [y0, x1, z1] = lv[i], [y1, x2, z2] = lv[i + 1], P = (x, y, z) => [s * x, y, t * z];
      face(b, WALL, P(x0, y0, z1), P(x1, y0, z1), P(x2, y1, z2), P(x0, y1, z2), light, [0, 0, t]); face(b, WALL, P(x1, y0, z1), P(x1, y0, z0), P(x2, y1, z0), P(x2, y1, z2), light, [s, 0, 0]);
      face(b, WALL, P(x0, y0, z0), P(x1, y0, z0), P(x2, y1, z0), P(x0, y1, z0), light, [0, 0, -t]); face(b, WALL, P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z2), P(x0, y1, z0), light, [-s, 0, 0]);
      for (const [y, a, c] of [[y1 - .1, x2, z2]]) if (i < 2) prism(b, rect(min(s * x0, s * (a + .06)), max(s * x0, s * (a + .06)), min(t * z0, t * (c + .06)), max(t * z0, t * (c + .06))), y, y + .16, shade, { top: false }); }
    flare.push([min(s * 47.4, s * 57.5), max(s * 47.4, s * 57.5), min(t * 17.5, t * 33), max(t * 17.5, t * 33), 22]);
  }
  flat(b, rect(-47, 47, -30, 30), top + 6.9, '#cbc5b8', { up: false });
  for (let x = -42.4; x <= 43; x += 10.6) for (const z of [-15, 0, 15]) flat(b, rect(x - 3.6, x + 3.6, z - 3.6, z + 3.6), top + 6.8, '#efe3c4', { up: false, bucket: LIT });
  // wings on both sides of the open central hall
  for (const s of [-1, 1]) {
    const P = s < 0 ? rect(-45, -23, -22, 22) : rect(23, 45, -22, 22);
    prism(b, P, T0, top + 6.9, granite, { top: false });
    const Q = P, side = [[0, 1], [1, 2], [2, 3], [3, 0]];
    for (const [i, j] of side) {
      const f = wallFrame(Q[i], Q[j]), n = round(f.L / 5.8), w = f.L / n, plain = i !== (s < 0 ? 3 : 1);
      if (plain) { // carved stone panels without windows inside the hall and on both fronts
        for (let k = 0; k * 2 < n; k++) { const u = k * f.L / (n / 2), v = min(f.L, u + f.L / (n / 2)); pane(b, f, u + .7, v - .7, 3.6, 16.4, .06, '#8f8c84'); for (let q = 0; q < 5; q++) { const a = u + 1.1 + (v - u - 3.4) * b.rng(), y = 4 + 9 * b.rng(); rib(b, f, a, a + 1.2 + b.rng(), y, y + 1.6 + 1.6 * b.rng(), .06, .3, '#9b9890'); } }
        rib(b, f, 0, f.L, 16.6, 17.4, 0, .5, light); continue; }
      for (let k = 0; k < n; k++) {
        const u = k * w + w / 2; pane(b, f, u - 1.7, u + 1.7, 3.8, 16.6, .06, dark, GLASS); pane(b, f, u - 1.45, u + 1.45, 5.4, 12.6, .09, '#8d8468', LIT);
        for (const d of [-1.1, -.37, .37, 1.1]) rib(b, f, u + d - .1, u + d + .1, 3.8, 16.6, .06, .26, shade, { ends: false, under: false });
        for (const y of [5.3, 12.7]) rib(b, f, u - 1.7, u + 1.7, y - .12, y + .12, .06, .3, shade, { ends: false });
        rib(b, f, u - 2.1, u + 2.1, 16.6, 17.2, 0, .5, light);
        rib(b, f, u - w / 2 - .45, u - w / 2 + .45, T0, top + 6.9, 0, .55, light, { under: false });
      }
    }
  }
  // the white granite group of the Indomitable Koreans in the middle of the hall
  prism(b, rect(-8, 8, -11, -1), T0, 4, shade); prism(b, rect(-7, 7, -10, -2), 4, 4.8, light);
  const stone = '#e6e3db';
  for (const [x, z, H, lean] of [[0, -6.5, 9.2, 1.2], [-2.6, -5.6, 7.4, 1], [2.7, -5.8, 7.6, 1.2], [-4.6, -5, 5.8, .8], [4.8, -5, 5.6, .9], [-1.3, -4, 5.4, 1], [1.5, -3.8, 5, 1], [-3.4, -3.4, 3.8, .7], [3.6, -3.4, 3.9, .7]]) {
    const y = 4.8, h = H * 1.42, k = h / 7.6;
    lathe(b, x, z, [[1.35 * k, y], [1.05 * k, y + h * .45], [1.25 * k, y + h * .72], [.42 * k, y + h * .83]], stone, { sides: 9, sz: .75 });
    addBlob(b, { x, y: y + h * .92, z: z + .15, rx: .52 * k, ry: .66 * k, rz: .56 * k, hex: stone, shadeHex: '#c4c0b6', sunHex: '#f0eee8', jit: .04, sub: 1, seed: round(h * 10) });
    tube(b, [[x + .9 * k, y + h * .7, z], [x + 1.25 * k, y + h * .78, z + .8 * lean], [x + .7 * k, y + h * (.9 + .08 * lean), z + 1.5 * lean]], .26 * k, stone, { sides: 6 });
  }
  // the roof: tiled gable roof, 112 x 80 m in the picture from above, white ridges, the descending ones set in from the gable edge
  const Y = giwa(b, { hx: 56, hz: 40, eave: 22.4, ridge: 42.6, verge: 5, lift: 1.5, pow: 1.32, step: 1.5, segs: 6, wx: 48, wz: 31, tile: '#566658', row: '#46554a', ridgeHex: '#dddcd5', gable: granite, soffit: '#cfccc3', fascia: '#c9c6bd', drop: .8, rafters: 1.5, rafterHex: '#e0ddd5', ridgeH: 2.3, ridgeW: 1.7, board: 2.1, ends: false });
  for (const s of [-1, 1]) prism(b, [[s * 43.5, -1.1], [s * 52, -1.1], [s * 52, 1.1], [s * 43.5, 1.1]], Y(48, 0) - .6, Y(48, 0) + 3.1, '#dddcd5'); // raised white ridge ends
  // beams and struts of the open gable, as on the hall of Sudeoksa
  for (const s of [-1, 1]) {
    const f = s > 0 ? wallFrame([48, -31], [48, 31]) : wallFrame([-48, 31], [-48, -31]);
    for (const [y, h] of [[25.2, 25], [30.4, 17], [35.4, 9]]) rib(b, f, 31 - h, 31 + h, y, y + 1.3, 0, .9, light);
    for (const [u, y0, y1] of [[-14.5, 22.6, 25.2], [14.5, 22.6, 25.2], [0, 22.6, 25.2], [-9, 26.5, 30.4], [9, 26.5, 30.4], [0, 26.5, 30.4], [-4.6, 31.7, 35.4], [4.6, 31.7, 35.4], [0, 36.7, 41]]) rib(b, f, 31 + u * 1.19 - .7, 31 + u * 1.19 + .7, y0, y1, 0, .8, light);
    for (const z of [-31, 0, 31]) addBox(b, s > 0 ? 48 : -55.4, s > 0 ? 55.4 : -48, Y(52, z) - 3, Y(52, z) - 1.5, z - .7, z + .7, light, WALL, { bottom: true });
  }
  const coll = [[-45, -23, -22, 22, 22], [23, 45, -22, 22, 22], ...flare, [-8, 8, -11, -1, 4.8], [-60, 60, -42, ZF + .3, T0], ...[1.45, .95, .5].map((y, i) => [-33, 33, ZF + .3, ZF + 1.4 + i * 1.3, y])];
  for (const [x, z] of cols) coll.push([x - 1.2, x + 1.2, z - 1.2, z + 1.2, top]);
  await finishSite(b, { id: 'cheonan-independence-hall', name: '천안 독립기념관 겨레의 집', en: 'Independence Hall of Korea (Gyeoreui Jip)', ...CHEONAN, lat: 36.783514, lon: 127.223147, ry: .8956, h: 45, near: 2200, night: 1.2,
    footprint: rect(-60.6, 60.6, -42.6, 51), coll, notes: 'Heading and place from the mapped outline of the roof, 111 x 78.5 m (OpenStreetMap via Overture, ODbL). Position and outline compared with satellite imagery: green grey gable roof of about 112 x 80 m, white main ridge, white descending ridges about 5 m inside the gable edges with cross laid tiles outside them, paved terrace on the south-east side. Published size of the hall: 126 m long, 68 m deep, 45 m high, gable roof after the main hall of Sudeoksa, with the granite group of the Indomitable Koreans in the open central hall. These figures were given with the task, the length and depth do not agree with the picture from above, so only the height is used. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=6c142ad1-eb98-4d60-ac17-986fae54f608): (also https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=743f80a0-d632-4ae2-bdb6-75853bff152a) eight round columns with spreading heads and three wide bays between narrower ones, a pale beam behind them, a brown frieze and a name board under the eaves, carved stone walls inside, white end walls that spread towards the foot, grey green tiles, white ridge with raised ends, wide stairs. Estimated: depth of the end walls, form of the gable sides, size of the wings inside the colonnade, terrace height, gable beams. The sculpture is simplified, not a copy.' });
};


// ---- Cheonan-Asan station -------------------------------------------------------------------------------------------
// Local x runs along the tracks. The game draws rails, ballast, viaduct and wires itself, at z -14.7, -.9, 6, 11, 17.3 and 33 (public/korea/rw_0_5.json):
// the strips over those lines stay open here at every height below the sheds.
sites['station-ktx-cheonan-asan'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.72, .68, .56], waterOpts: { rough: .15, metal: .35 } });
  const white = '#dcdeda', steel = '#aeb4b5', conc = '#b4b1a8', concD = '#8f8d86', glass = '#4c6b74', dark = '#3b4549', green = '#7fa39a', blue = '#4a78ad';
  // Two leaf shaped train sheds over the island platforms. x0, x1 tips, zc axis, W half width, bays set by the pale cross bands.
  const X0 = -190, X1 = 187, RIDGE = 26, H = 7, taper = 50;
  const wid = (x, W) => { const d = min(x - X0, X1 - x); return d >= taper ? W : W * sin(PI / 2 * max(0, d) / taper) ** .82; };
  const deck = 11.6, truss = '#3f5552', NAVY = '#36557f';
  for (const [zc, W, tone] of [[-7.8, 13.8, 0], [25.1, 13.4, 1]]) {
    const at = (x, v, up = 0) => { const w = wid(x, W), k = w / W, a = abs(v); return [x, RIDGE - H * k ** .75 * a ** 1.75 + up - .25 * (k < 1 ? 0 : 0), zc + v * w]; };
    const bands = []; for (let x = -154; x < 160; x += 30.4) bands.push(x);
    const cuts = [X0, -186, -180, -172, -163, ...bands.flatMap(x => [x - 2.4, x + 2.4, x + 10.9, x + 19.4]).filter(x => x < 152), 152, 160, 169, 177, 183, X1];
    const V = [0, .3, .55, .8, 1];
    for (let i = 0; i + 1 < cuts.length; i++) for (const s of [1, -1]) for (let j = 0; j < 4; j++) {
      const [xa, xb] = [cuts[i], cuts[i + 1]], band = bands.some(x => abs((xa + xb) / 2 - x) < 1), hex = band ? '#b9c6bf' : j === 0 ? '#d3d5cf' : s > 0 === !tone ? '#e3e3de' : '#dddeda';
      const q = [[xa, V[j]], [xb, V[j]], [xb, V[j + 1]], [xa, V[j + 1]]];
      face(b, WALL, ...q.map(([x, v]) => at(x, s * v)), hex, [0, 1, 0]);
      if (j % 2 === 0) { const q2 = [[xa, V[j]], [xb, V[j]], [xb, V[j + 2]], [xa, V[j + 2]]]; face(b, band ? LIT : WALL, ...q2.map(([x, v]) => at(x, s * v, -.35)), band ? '#cfd8cc' : truss, [0, -1, 0]); }
      if (j === 3) face(b, WALL, at(xa, s, -.5), at(xb, s, -.5), at(xb, s, .12), at(xa, s, .12), white, [0, 0, s]);
    }
    // narrow rooflight strips across the outer half of both slopes, seven a bay
    for (const x of [-184.4, ...bands]) for (let i = 0; i < 7; i++) { const u = x + 5.2 + i * 3.4; if (u > 166 || u < -170) continue; for (const s of [1, -1]) { const q = (du, v) => at(u + du, s * v, .05 + (v > .4 && v < .8 ? .04 : 0)); for (const [v0, v1] of [[.3, .55], [.55, .8]]) face(b, GLASS, q(0, v0), q(1.1, v0), q(1.1, v1), q(0, v1), '#a7a99f', [0, 1, 0]); face(b, LIT, at(u - .1, s * .32, -.42), at(u + 1.2, s * .32, -.42), at(u + 1.2, s * .8, -.46), at(u - .1, s * .8, -.46), '#c9d3c6', [0, -1, 0]); } }
    // double ridge with a gutter between
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const xa = X0 + 1 + (X1 - X0 - 2) * i / 24, xb = X0 + 1 + (X1 - X0 - 2) * (i + 1) / 24; addBox(b, xa, xb, RIDGE - .1, RIDGE + .42, zc + s * .55 - .16, zc + s * .55 + .16, '#c9ccc6'); }
    // island platform, tactile strips, paired columns that branch to the shed, benches and lights
    prism(b, rect(-203, 240, zc - 5.2, zc + 5.2), 10.45, deck, '#a5a49c', { roofHex: '#b9b3a5' });
    for (const s of [-1, 1]) flat(b, rect(-203, 240, zc + s * 4.4 - .18, zc + s * 4.4 + .18), deck + .02, '#c8a548');
    for (let x = -169; x <= 166; x += 15.2) {
      const w = wid(x, W); tube(b, [[x, deck, zc], [x, 19.4, zc]], .34, truss, { sides: 7 });
      for (const s of [-1, 1]) { const p = at(x, s * .82, -.5); tube(b, [[x, 17.6, zc], [x, 20.4, zc + s * w * .4], p], .2, truss, { sides: 4 }); }
      if (w > 10) { addBox(b, x + 5, x + 9.6, 16.4, 16.56, zc - .2, zc + .2, '#f2efe2', LIT, { bottom: true }); addBox(b, x + 6, x + 8.6, deck, deck + .46, zc - .5, zc + .5, '#7a6a55'); }
    }
    // canopies of blue sheet beyond the southern tips
    for (let x = -231; x < -196; x += 13) tube(b, [[x + 3, deck - 1.2, zc], [x + 3, 15, zc]], .16, steel, { sides: 5 });
    prism(b, rect(-234, -203, zc - 5.2, zc + 5.2), 10.45, deck, '#a5a49c', { roofHex: '#b9b3a5' });
    face(b, WALL, [-234, 15.1, zc - 4.4], [-194, 15.1, zc - 4.4], [-194, 15.8, zc], [-234, 15.8, zc], blue, [0, 1, 0]); face(b, WALL, [-234, 15.1, zc + 4.4], [-194, 15.1, zc + 4.4], [-194, 15.8, zc], [-234, 15.8, zc], blue, [0, 1, 0]);
    flat(b, rect(-234, -194, zc - 4.4, zc + 4.4), 15.08, '#cfd4d3', { up: false });
  }
  // platforms on their own piers, the slabs between them carry no track
  const PZ = [-7.8, 25.1], PX = [-228, -206, -184, -162, 144, 166, 188, 210, 234];
  for (const x of PX) for (const z of PZ) { prism(b, rect(x - .8, x + .8, z - 1.6, z + 1.6), -9, 9.6, conc); prism(b, rect(x - 1.1, x + 1.1, z - 4.6, z + 4.6), 9.5, 10.45, concD, { bottom: true }); }
  // steel ladder over the open slot between the sheds
  for (let x = -150; x <= 150; x += 7.6) tube(b, [[x, 19.2, 5.5], [x, 19.2, 12.2]], .13, dark, { sides: 4 });
  for (const z of [7.6, 10]) tube(b, [[-150, 19.35, z], [150, 19.35, z]], .09, dark, { sides: 4 });
  // station body under the platforms: pale concrete wall with wide arches, a blue band, a glass screen between blue posts; open over the lines
  const L0 = -152, L1 = 134, ZW = -28.4, ZE = 40.4, xc = -16;
  for (const [z, s] of [[ZW, -1], [ZE, 1]]) {
    prism(b, rect(L0, L1, min(z, z - s * 1.2), max(z, z - s * 1.2)), -9, 8.7, '#c3beb2', { roofHex: '#a8a59c' }); prism(b, rect(L0, L1, min(z + s * .3, z - s * .3), max(z + s * .3, z - s * .3)), 8.7, 11.5, NAVY, { bottom: true });
    const f0 = wallFrame([L0, z], [L1, z]), f = (f0.at(0, 0, 1)[2] - z) * s > 0 ? f0 : wallFrame([L1, z], [L0, z]), U = x => abs(x - f.at(0, 0)[0]);
    const fan = (u, w, y0, ys, h, d, hex, k = WALL) => { const n = 12, P = Array.from({ length: n + 1 }, (_, i) => [u + w * cos(i / n * PI), ys + h * sin(i / n * PI)]); for (let i = 0; i < n; i++) b.pushTri(k, f.at(u, y0, d), f.at(P[i][0], P[i][1], d), f.at(P[i + 1][0], P[i + 1][1], d), hex, [0, 0, s]); if (ys > y0) for (const c of [0, n]) b.pushTri(k, ...((c > 0) ? [f.at(u, y0, d), f.at(P[c][0], ys, d), f.at(P[c][0], y0, d)] : [f.at(u, y0, d), f.at(P[c][0], y0, d), f.at(P[c][0], ys, d)]), hex, [0, 0, s]); };
    for (let k = -4; k <= 4; k++) { const x = xc + k * 30.4; if (x < L0 + 11 || x > L1 - 11) continue; const u = U(x); fan(u, 10.4, .1, .5, 6.9, .04, '#d2cec3'); fan(u, 9.8, .1, .5, 6.3, .08, '#33505a', k % 2 ? GLASS : LIT); for (let q = -3; q <= 3; q++) { const h = 6.3 * (1 - (q * 2.6 / 9.8) ** 2) ** .5; pane(b, f, u + q * 2.6 - .07, u + q * 2.6 + .07, .1, .5 + h, .12, '#2c3b40'); } pane(b, f, u - 8, u + 8, 3.6, 3.78, .12, '#2c3b40');
      for (const e of [-1, 1]) if (x + e * 15.2 > L0 + 1 && x + e * 15.2 < L1 - 1 && e > 0) for (const y of [1, 5]) pane(b, f, U(x + e * 15.2) - 1.5, U(x + e * 15.2) + 1.5, y, y + 2.6, .06, '#46606a', LIT); }
    pane(b, f, 0, f.L, 11.5, 17.6, 0, '#9db6bd', GLASS); { const g = wallFrame([f.at(f.L, 0)[0], z], [f.at(0, 0)[0], z]); pane(b, g, 0, g.L, 11.5, 17.6, 0, '#9db6bd', GLASS); }
    for (let u = 0; u <= f.L + .1; u += f.L / 39) rib(b, f, u - .1, u + .1, 8.7, 17.8, 0, .34, NAVY, { under: false }); for (const y of [11.5, 14.5, 17.6]) rib(b, f, 0, f.L, y - .07, y + .07, 0, .16, y > 17 ? white : '#7f98a8', { ends: false });
  }
  for (const z of PZ) prism(b, rect(-104, 86, z - 4.4, z + 4.4), -9, 10.45, '#c7c4ba');
  // west side: long green glazed canopy, entrance house with a flat pale roof, the name above it
  for (const [xa, xb, z0, z1] of [[6, 54, -34.4, -29.4], [-84, 4, -34, -28.6]]) { prism(b, rect(xa, xb, z0, z1), 5.6, 6, green, { bottom: true }); for (let x = xa + 2; x < xb; x += 9) lathe(b, x, z0 + .8, [[.18, -8], [.18, 5.6]], steel, { sides: 6 }); }
  prism(b, rect(-9, 8, -58, -40), -9, 7.4, '#cbc5b6', { roofHex: '#d6cfba' }); parapet(b, rect(-9, 8, -58, -40), 7.4, .7, '#b9b3a5');
  windows(b, [-9, -58], [8, -58], { y0: .1, floors: 1, fh: 4.6, bay: 2.8, style: 'curtain', glass, frame: '#c9cdcc', lit: .7 }); windows(b, [8, -58], [8, -40], { y0: .3, floors: 1, fh: 4.4, bay: 3, style: 'curtain', glass, frame: '#c9cdcc', lit: .5 }); windows(b, [-9, -40], [-9, -58], { y0: .3, floors: 1, fh: 4.4, bay: 3, style: 'curtain', glass, frame: '#c9cdcc', lit: .5 });
  prism(b, rect(-6, 5, -40.2, -28.3), -8, 5.2, '#bdb8ab'); letters(b, '천안아산역', { x: -.5, y: 5, z: -58, h: 1.5, bucket: LIT, hex: '#2f4a63', depth: .16, dir: [-1, 0] });
  // east side: covered bridge with a blue roof across the station road, stair and lift hall in the square
  const B0 = -29, B1 = -3, Z0 = 40.6, Z1 = 112;
  prism(b, rect(B0 + 1, B1 - 1, Z0, Z1), 5.2, 6.2, conc, { bottom: true });
  for (const x of [B0 + 1.4, B1 - 1.4]) { for (let z = Z0 + 3; z < Z1; z += 11) addBox(b, x - .22, x + .22, 6.2, 9.4, z - .22, z + .22, NAVY); for (const y of [6.7, 7.2]) addBox(b, x - .05, x + .05, y, y + .08, Z0, Z1, '#8fa3b0'); addBox(b, x - .2, x + .2, 9, 9.4, Z0, Z1 + 1, NAVY, WALL, { bottom: true }); }
  { const n = 6, m = 4, xm = (B0 + B1) / 2, hw = (B1 - B0) / 2 + .8, y = u => 9.4 + .9 * (1 - u * u); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u0 = -1 + 2 * i / n, u1 = u0 + 2 / n, za = Z0 + (Z1 + 2 - Z0) * j / m, zb = Z0 + (Z1 + 2 - Z0) * (j + 1) / m - .3; face(b, WALL, [xm + u0 * hw, y(u0), za], [xm + u1 * hw, y(u1), za], [xm + u1 * hw, y(u1), zb], [xm + u0 * hw, y(u0), zb], i % 2 ? blue : '#5283b8', [0, 1, 0]); if (!j) { face(b, WALL, [xm + u0 * hw, y(u0) - .2, Z0], [xm + u1 * hw, y(u1) - .2, Z0], [xm + u1 * hw, y(u1) - .2, Z1 + 2], [xm + u0 * hw, y(u0) - .2, Z1 + 2], '#d2dcd8', [0, -1, 0]); face(b, WALL, [xm + u0 * hw, y(u0) - .3, Z1 + 2], [xm + u1 * hw, y(u1) - .3, Z1 + 2], [xm + u1 * hw, y(u1), Z1 + 2], [xm + u0 * hw, y(u0), Z1 + 2], '#c3d0cc', [0, 0, 1]); } } }
  prism(b, rect(B0, B1, Z1 - 9, Z1 - .2), -9, 6.2, '#c7c1b3'); windows(b, [B1, Z1 - .2], [B0, Z1 - .2], { y0: .6, floors: 1, fh: 4.4, bay: 3.2, style: 'curtain', glass, frame: '#c9cdcc', lit: .7 });
  // green glass lift tower in a white frame at the head of the walkway, the names over the glass screen
  { const P = rect(xc - 2.6, xc + 2.6, Z1 - .2, Z1 + 4.4); prism(b, P, -6, 11.2, '#3f8069', { bucket: GLASS, top: false }); prism(b, rect(xc - 3, xc + 3, Z1 - .4, Z1 + 4.8), 11.2, 13, '#e4e4de', { bottom: true }); for (const x of [xc - 2.7, xc + 2.7]) for (const z of [Z1, Z1 + 4.4]) addBox(b, x - .25, x + .25, -6, 11.2, z - .25, z + .25, '#e4e4de'); for (const y of [2.8, 7]) prism(b, rect(xc - 2.7, xc + 2.7, Z1 - .3, Z1 + 4.5), y, y + .16, '#e4e4de', { top: false }); }
  letters(b, '천안아산역 온양온천', { x: xc, y: 13.4, z: ZE + .4, h: 3.1, bucket: LIT, hex: '#3aa3cf', depth: .3 });
  for (const x of [B0 + 3, B1 - 3]) for (const z of [50, 63, 82]) prism(b, rect(x - .7, x + .7, z - .7, z + .7), -9, 5.2, conc);
  const coll = [[L0, L1, ZW, ZE, 17.8], [-9, 8, -58, -40, 7.4], [-6, 5, -40, -28.4, 5.2], [B0, B1, Z1 - 9, Z1, 6.2], [xc - 3, xc + 3, Z1, Z1 + 4.6, 12]];
  for (const x of PX) for (const z of PZ) coll.push([x - .8, x + .8, z - 1.6, z + 1.6, 10.4]);
  for (const x of [B0 + 3, B1 - 3]) for (const z of [50, 63, 82]) coll.push([x - .7, x + .7, z - .7, z + .7, 5.2]);
  await finishSite(b, { id: 'station-ktx-cheonan-asan', name: '천안아산역 KTX 역사', en: 'Cheonan-Asan KTX Station', ...ASAN, lat: 36.79446, lon: 127.104382, ry: 1.7731, near: 2600, night: 1.1, h: 26.4,
    footprint: [[-232, -23], [-153, -23], [-153, -35], [-10, -35], [-10, -59], [9, -59], [9, -35], [135, -35], [135, -23], [241, -23], [241, 40], [135, 41.5], [-2, 41.5], [-2, 117], [-30, 117], [-30, 41.5], [-153, 41.5], [-232, 40]], coll,
    notes: 'Station under the high speed line with an arched outline said to suggest a crane taking off, ticket hall on the second and platforms on the fourth level (https://encykorea.aks.ac.kr/Article/E0081094). Tracks and heading come from the mapped rails (OpenStreetMap via Overture, ODbL). Position and outline compared with satellite imagery: two parallel white vaulted sheds about 377 m long and 27 m wide with pointed ends over two island platforms, pale cross bands about every 30 m, an open slot between them, a covered bridge with a blue roof on the east side, a small entrance house and green canopies on the west side. The sheds were moved 8.7 m to the east, so that both platforms stand between the rails which the game draws from the map, this also agrees better with the picture. Rails, ballast, viaduct and wires are left to the game. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=c19dceba-2e0f-4653-9c8d-047468b21371, the east side from the square): dark green steel under the sheds with rows of rooflights, a glass screen between blue posts over a blue band, a pale concrete wall with wide arches about 30 m apart, the names in light blue letters, a light canopy on blue posts over the walkway and a green glass lift tower in a white frame. Heights are read from proportions in that photograph and are estimates. Estimated too: the west side in the same manner, the length of the wall, columns, the deck of the walkway and what stands below it.' });
};

// ---- Cheonan bus terminal -------------------------------------------------------------------------------------------
sites['terminal-cheonan'] = async () => {
  const b = createHeritageBuilder({ seed: 43, emissive: [.74, .62, .42], waterOpts: { rough: .16, metal: .35 } });
  const stone = '#c6c1b6', panel = '#d3d1cb', shade = '#a29e95', glass = '#4d6873', dark = '#42494d', roofC = '#a9aaa4', duct = '#9ba0a0';
  // roof plant as the picture shows it: rows of units and ducts between y and y + 2.6
  const plant = (x0, x1, z0, z1, y, n, seedHex = duct) => { for (let i = 0; i < n; i++) { const w = 2 + b.rng() * 4, d = 1.6 + b.rng() * 3, x = x0 + w / 2 + b.rng() * (x1 - x0 - w), z = z0 + d / 2 + b.rng() * (z1 - z0 - d); addBox(b, x - w / 2, x + w / 2, y, y + 1.1 + b.rng() * 1.6, z - d / 2, z + d / 2, i % 3 ? seedHex : '#c3c5c1'); } };
  // two tall shop blocks in the west, a narrow gap between them
  const block = (P, y1) => {
    prism(b, P, -6, y1, panel, { roofHex: roofC }); parapet(b, P, y1, 1.6, shade);
    for (let i = 0; i < 4; i++) { const Q = [...P].reverse(), f0 = wallFrame(P[i], P[(i + 1) % 4]), c = f0.at(f0.L / 2, 0, 1), m = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2], e = f0.at(f0.L / 2, 0, 0), f = hypot(c[0] - m[0], c[2] - m[1]) > hypot(e[0] - m[0], e[2] - m[1]) ? f0 : wallFrame(P[(i + 1) % 4], P[i]);
      for (let y = 13.5; y < y1 - 1; y += 4.1) pane(b, f, .2, f.L - .2, y - .06, y + .06, .04, shade);
      for (let u = 4.6; u < f.L - 2; u += 4.6) pane(b, f, u - .05, u + .05, 9.6, y1, .04, shade);
      for (let u = 4; u < f.L - 8; u += 9.2) { pane(b, f, u, u + 7.4, y1 - 4.4, y1 - 1.8, .1, glass, b.rng() < .5 ? LIT : GLASS); rib(b, f, u - .2, u + 7.6, y1 - 4.7, y1 - 4.4, 0, .4, shade); } }
    windowsAll(b, P, { y0: .3, floors: 1, fh: 8.6, bay: 5.5, style: 'curtain', glass: '#5b6d70', frame: dark, lit: .45, minEdge: 9 });
  };
  block(rect(-115.5, -61, -24, 49.6), 38); block(rect(-58.4, -5, -23, 31.6), 36);
  windows(b, [-61, 49.8], [-84, 49.8], { y0: 9.6, floors: 5, fh: 3.95, bay: 3.4, style: 'curtain', glass, frame: '#c6cbcc', lit: .4, fin: .2, finDepth: .5 });
  addBox(b, -78, -70, 38, 42.4, 16, 44, shade); flat(b, rect(-77.4, -70.6, 17, 43), 42.42, '#5f8f95'); plant(-112, -80, -21, 46, 38, 22); plant(-68, -63, -21, 46, 38, 5);
  plant(-34, -7, -20, 29, 36, 18); plant(-56, -36, -21, -10, 36, 6); flat(b, rect(-54, -36, -9, 24), 36.03, '#cfcfc9');
  // lower front parts on the street, the corner one with a sunk glass roof
  prism(b, rect(-58.4, -26, 31.6, 49.4), -6, 13, stone, { roofHex: roofC }); parapet(b, rect(-58.4, -26, 31.6, 49.4), 13, .9, shade); plant(-56, -30, 34, 47, 13, 5);
  windows(b, [-26, 49.4], [-58.4, 49.4], { y0: .2, floors: 3, fh: 4.2, bay: 4, style: 'curtain', glass, frame: '#c6cbcc', lit: .5 });
  const K = rect(-23, -4, 32.4, 49.8); prism(b, K, -6, 11.4, '#d9d6cb', { roofHex: '#dcdad0' }); parapet(b, K, 11.4, 1.2, '#dcdad0', { t: 2.4 }); addBox(b, -19, -8, 11.4, 12.3, 35.4, 46.4, '#5d615c', GLASS);
  windows(b, [-4, 49.8], [-23, 49.8], { y0: .2, floors: 2, fh: 5.2, bay: 3.1, style: 'curtain', glass, frame: '#c6cbcc', lit: .6, fin: .24 }); windows(b, [-4, 32.4], [-4, 49.8], { y0: .2, floors: 2, fh: 5.2, bay: 3.1, style: 'curtain', glass, frame: '#c6cbcc', lit: .5, fin: .24 });
  // terminal in the east: higher range along the coach yard in the north, lower halls on the garden side
  const N = [[-5, -23], [98.4, -23], [98.4, -6], [-5, -6]], hn = 24; prism(b, N, -6, hn, stone, { roofHex: roofC }); parapet(b, N, hn, 1.2, shade); plant(2, 96, -21, -8, hn, 26, '#b5b6b1');
  windows(b, [-5, -23], [98.4, -23], { y0: 6.4, floors: 4, fh: 4.2, bay: 4.2, style: 'ribbon', sill: 1, head: .8, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  windows(b, [-5, -23], [98.4, -23], { y0: .1, floors: 1, fh: 5.2, bay: 4.4, style: 'curtain', glass: '#64767a', frame: dark, lit: .7, fin: .24 });
  windows(b, [98.4, -23], [98.4, -10.6], { y0: 6.4, floors: 4, fh: 4.2, bay: 4, style: 'ribbon', sill: 1, head: .8, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  const E = [[-5, -6], [98.4, -6], [98.4, -10.6], [107.9, -10.6], [107.7, 23.1], [-5, 23.1]], he = 18; prism(b, E, -6, he, stone, { roofHex: roofC }); parapet(b, E, he, 1.1, shade);
  windows(b, [107.7, 23.1], [-5, 23.1], { y0: 6.2, floors: 3, fh: 3.7, bay: 3.8, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .35, sillHex: shade });
  windows(b, [107.7, 23.1], [-5, 23.1], { y0: .1, floors: 1, fh: 5.2, bay: 4.4, style: 'curtain', glass: '#64767a', frame: dark, lit: .7, fin: .24 });
  windows(b, [107.9, -10.6], [107.7, 23.1], { y0: 6.2, floors: 3, fh: 3.7, bay: 4, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  // hall with a blue and white sheet roof, a second white roof, open light well and plant court beyond
  prism(b, rect(1, 26, -5.6, 21.6), he, 22.4, '#cfcfca', { top: false }); face(b, WALL, [.6, 22.4, -6], [26.4, 22.4, -6], [26.4, 23.8, 1.4], [.6, 23.8, 1.4], '#2f55a8', [0, 1, 0]); face(b, WALL, [.6, 23.8, 1.4], [26.4, 23.8, 1.4], [26.4, 22.4, 22], [.6, 22.4, 22], '#e2e2dc', [0, 1, 0]);
  for (const [x, s] of [[1, -1], [26, 1]]) face(b, WALL, [x, 22.3, -5.6], [x, 22.3, 21.6], [x, 23.75, 1.4], [x, 23.75, 1.4], '#cfcfca', [s, 0, 0]);
  prism(b, rect(27.5, 52, -4.6, 21), he, 20, '#cfcfca', { roofHex: '#dcd8cb' }); flat(b, rect(54.5, 60, -5, 21), he + .04, '#4e5350'); addBox(b, 62, 63, he, he + 1.8, -5, 22, shade); plant(65, 104, -3, 19, he, 9);
  // name over the entrance on the garden side, canopy along the front
  prism(b, rect(8, 58, 23.1, 25.4), 5.4, 20.6, '#56636a', { bottom: true }); letters(b, '천안종합터미널', { x: 33, y: 13, z: 25.4, h: 4.6, bucket: LIT, hex: '#e9eef0', depth: .35 });
  windows(b, [58, 25.4], [8, 25.4], { y0: 6.4, floors: 1, fh: 5, bay: 4, style: 'curtain', glass, frame: '#c6cbcc', lit: .6 });
  prism(b, rect(-3, 107, 23.1, 29.6), 4.7, 5.4, '#c9cccc', { bottom: true });
  for (let x = -1; x <= 105; x += 10.6) lathe(b, x, 28.6, [[.3, -5], [.3, 4.7]], '#8f9698', { sides: 9 });
  for (let x = 4; x < 104; x += 10.6) addBox(b, x - 1.4, x + 1.4, 4.62, 4.7, 26, 26.5, '#f3eedb', LIT, { bottom: true });
  // coach bays on the yard under a long canopy
  prism(b, rect(-3, 86, -31.4, -23), 5.6, 6.3, '#c9cccc', { bottom: true });
  for (let x = 0; x <= 84; x += 7) { lathe(b, x, -30, [[.28, -5], [.28, 5.6]], '#8f9698', { sides: 8 }); addBox(b, x - .1, x + .1, .02, .16, -31, -23.6, '#dcdcd6'); addBox(b, x + 2, x + 5, 3.9, 4.9, -23.4, -23.2, '#3f6f94', LIT); }
  await finishSite(b, { id: 'terminal-cheonan', name: '천안 종합버스터미널', en: 'Cheonan Bus Terminal', ...CHEONAN, lat: 36.819589, lon: 127.156267, ry: .0471, near: 1900,
    footprint: [[-120.5, 50.6], [-3, 50.8], [-3, 30.4], [108.6, 30.4], [108.6, -11.4], [99.3, -11.4], [99.3, -24], [87, -24], [87, -32], [-4, -32], [-6, -24], [-60, -25], [-116, -28.5], [-120.5, -26]],
    coll: [[-115.5, -61, -24, 49.6, 38], [-58.4, -5, -23, 31.6, 36], [-58.4, -26, 31.6, 49.4, 13], [-23, -4, 32.4, 49.8, 11.4], [-5, 98.4, -23, -6, 24], [-5, 107.8, -10.6, 23.1, 18]],
    notes: 'Position, heading and street front from the mapped building (OpenStreetMap via Overture, ODbL, 11,919 m2), the street side in the south agrees with the mapped bus stops. Position and outline compared with satellite imagery: two tall shop blocks with a gap between them in the west, a lower corner building with a sunk glass roof, the terminal range on the coach yard in the north, which the map outline leaves out, a hall with a blue and white roof and a garden in front. The mapped height of 43 m is used for the tallest part with its roof structures. Estimated: heights of all other parts, facades, canopies, coach bays, roof plant. The department store in the same complex is shown without its name or logo, the sculptures of the garden are left out.' });
};


// ---- Cheonan city hall ----------------------------------------------------------------------------------------------
sites['civic-cheonan-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 17, emissive: [.72, .62, .42], waterOpts: { rough: .14, metal: .38 } });
  const stone = '#d2d1cb', shade = '#a9a7a0', frame = '#d6d9d8', glass = '#3d545d', roofC = '#d9d8d1';
  const rib2 = (o = {}) => ({ style: 'ribbon', sill: 1, head: .75, glass, frame: shade, lit: .32, ...o });
  // office tower of ten storeys in the south-east, glass with close horizontal blades towards the court
  const T = rect(6.8, 37.3, -8.7, 39.3), top = 40;
  prism(b, T, -8, top, stone, { top: false });
  const W = wallFrame([6.8, 39.3], [6.8, -8.7]);
  pane(b, W, 1.4, W.L - .6, 4.6, top - 1.4, .06, glass, GLASS);
  for (let k = 0; k < 9; k++) for (let i = 0; i < 12; i++) if (b.rng() < .3) pane(b, W, 1.6 + i * 3.8, 5.2 + i * 3.8, 5.2 + k * 3.72, 7.6 + k * 3.72, .09, '#5a6f74', LIT);
  for (let y = 5; y < top - 1; y += 1.24) rib(b, W, 1.4, W.L - .6, y, y + .16, .06, .62, '#8d9a9d', { ends: false });
  for (let u = 1.4; u < W.L; u += 7.6) rib(b, W, u - .14, u + .14, 4.6, top - 1.4, .06, .75, frame, { under: false });
  windows(b, [6.8, 39.3], [6.8, 2], { y0: .2, floors: 1, fh: 4.4, bay: 3.1, style: 'curtain', glass: '#5d7378', frame: shade, lit: .6 });
  for (const [p, q, y0, n] of [[[37.3, 39.3], [6.8, 39.3], 8.9, 8], [[37.3, -8.7], [37.3, 39.3], 12.6, 7], [[6.8, -8.7], [37.3, -8.7], 16.3, 6]]) windows(b, p, q, rib2({ y0, floors: n, fh: 3.72, bay: 3.1, margin: 2.2 }));
  // roof: broad white rim round a sunk plant deck, a raised slab with the landing circle in the north-east
  parapet(b, T, top, 1.4, stone, { t: 1.6, copeHex: '#e0dfd9' }); flat(b, rect(8.4, 35.7, -7.1, 37.7), top, roofC);
  prism(b, rect(22.4, 37, -8, 16.6), top, 43.6, stone, { roofHex: '#dcdcd5' }); lathe(b, 29.7, 3.4, [[4.6, 43.64], [3.9, 43.66]], '#4c9a5c', { sides: 28, smooth: false });
  for (const [x0, x1, z0, z1] of [[27.6, 28.3, 1.4, 5.4], [31.1, 31.8, 1.4, 5.4], [28.3, 31.1, 3.05, 3.75]]) flat(b, rect(x0, x1, z0, z1), 43.68, '#4c9a5c');
  for (const [x, z, w, d, h] of [[13, 24, 4, 5, 2.4], [18, 31, 9, 5, 1.6], [28, 30, 9, 6, 2], [27, 23, 5, 4, 2.6]]) addBox(b, x - w / 2, x + w / 2, top, top + h, z - d / 2, z + d / 2, '#a7aaa7');
  letters(b, '천안시청', { x: 6, y: 34, z: 32, h: 2.6, dir: [0, 1], bucket: LIT, hex: '#eef0ee', depth: .3 });
  // long narrow range along the whole north side with an open steel pergola in the middle
  const N = rect(-92, 70, -33, -25.4), hn = 13.8; prism(b, N, -9, hn, stone, { top: false });
  flat(b, rect(-92, -27.5, -33, -25.4), hn, roofC); flat(b, rect(25, 70, -33, -25.4), hn, roofC); flat(b, rect(-27.5, 25, -33, -25.4), 12.2, '#8f938f');
  parapet(b, rect(-92, -27.5, -33, -25.4), hn, .7, stone); parapet(b, rect(25, 70, -33, -25.4), hn, .7, stone);
  for (let x = -27; x <= 25; x += 3.45) addBox(b, x - .16, x + .16, 13.9, 14.5, -33, -25.4, frame, WALL, { bottom: true }); for (const z of [-32.8, -30.3, -27.8, -25.6]) addBox(b, -27.5, 25, 14, 14.4, z - .14, z + .14, frame, WALL, { bottom: true });
  windows(b, [-92, -33], [44, -33], rib2({ y0: .5, floors: 3, fh: 4.1, bay: 3.6 })); 
  // glass entrance porch on the north side
  prism(b, rect(4, 18, -40.6, -33), 4.6, 5.1, '#8fb0b6', { bucket: GLASS, bottom: true }); for (const x of [4.8, 11, 17.2]) lathe(b, x, -40, [[.2, -9], [.2, 4.6]], shade, { sides: 7 });
  // three storey block on the court with two flat roofs, set back from the round hall
  const S = [[32.4, -25.4], [32.4, -8.7], [6.8, -8.7], [6.8, 2], [-45.4, 2], [-45.4, -25.4]], hs = 12.4;
  prism(b, S, -8, hs, stone, { roofHex: roofC }); parapet(b, [[32.4, -25.4], [32.4, -8.7], [6.8, -8.7], [6.8, 2], [-45.4, 2], [-45.4, -25.4]], hs, .7, stone); addBox(b, -21.4, -20.9, hs, hs + .6, -25, 1.8, shade);
  windows(b, [6.8, 2], [-45.4, 2], { y0: .2, floors: 3, fh: 4, bay: 2.9, style: 'curtain', glass: '#4c666f', frame, lit: .45, fin: .2, finDepth: .4 });
  windows(b, [-45.4, 2], [-45.4, -25.4], rib2({ y0: .5, floors: 3, fh: 3.9, bay: 3.4 }));
  prism(b, rect(-24, -4, 2, 8.4), 4.3, 4.9, frame, { bottom: true }); for (const x of [-22.6, -14, -5.4]) lathe(b, x, 7.6, [[.3, -5], [.3, 4.3]], shade, { sides: 10 });
  // east block on the rising ground, its roof with a sunk light well
  const E = rect(44.4, 83.4, -32.9, -8.5); prism(b, E, -4, 16.6, stone, { roofHex: roofC }); parapet(b, E, 16.6, .8, stone); addBox(b, 50, 63, 16.6, 16.9, -21, -15, '#5e696b', GLASS); addBox(b, 45, 49.6, 16.6, 18.6, -22, -14, stone);
  windows(b, [83.4, -8.5], [44.4, -8.5], rib2({ y0: 7.6, floors: 2, fh: 4.1, bay: 3.6 })); windows(b, [44.4, -32.9], [83.4, -32.9], rib2({ y0: 4.4, floors: 3, fh: 3.9, bay: 3.6 }));
  // west wing: council chamber and auditorium, high range outside, lower range on the court
  const A = rect(-92.6, -72.6, -25.4, 106.6), hw = 13; prism(b, A, -9, hw, stone, { roofHex: roofC }); parapet(b, A, hw, .8, stone);
  windows(b, [-92.6, 106.6], [-92.6, -25.4], rib2({ y0: -.5, floors: 3, fh: 4.1, bay: 4, margin: 3 })); windows(b, [-72.6, 106.6], [-92.6, 106.6], { y0: -.5, floors: 3, fh: 4.1, bay: 3.4, style: 'curtain', glass, frame, lit: .3 });
  windows(b, [-72.6, 8], [-72.6, 37], rib2({ y0: .3, floors: 3, fh: 4, bay: 3.4 }));
  prism(b, rect(-72.6, -59.8, 38.2, 87), -8, 9.6, stone, { roofHex: '#a5abb0' }); prism(b, rect(-72.6, -59.8, 87, 106.4), -8, 11.4, stone, { roofHex: '#aeb3b6' });
  windows(b, [-59.8, 38.2], [-59.8, 87], { y0: .1, floors: 2, fh: 4.4, bay: 3.2, style: 'curtain', glass: '#4c666f', frame, lit: .45, fin: .2, finDepth: .4 }); windows(b, [-59.8, 106.4], [-72.6, 106.4], rib2({ y0: .2, floors: 2, fh: 4.6 }));
  // round hall at the corner, higher than its neighbours, with a white rim
  const cx = -72.6, cz = -7.4, r = 14.9;
  lathe(b, cx, cz, [[r, -8], [r, 1]], shade, { sides: 40 }); lathe(b, cx, cz, [[r - .4, 1], [r - .4, 13]], (k, i) => (i % 2 ? glass : '#46606a'), { sides: 40, bucket: (k, i) => (i % 5 === 0 ? LIT : GLASS) });
  for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * PI + .078; addBox(place(b, cx + r * cos(t), cz + r * sin(t), -t), -.45, .3, -6, 13, -.32, .32, stone); }
  for (const y of [4.8, 8.8]) lathe(b, cx, cz, [[r - .4, y - .25], [r - .1, y - .25], [r - .1, y + .25], [r - .4, y + .25]], frame, { sides: 40, smooth: false });
  lathe(b, cx, cz, [[r - .4, 13], [r + .7, 13.2], [r + .7, 15.2], [r - .5, 15.2], [r - .5, 14.5], [0, 14.9]], [shade, stone, '#e2e1db', stone, roofC], { sides: 40, smooth: false });
  // low range and roof gardens south of the tower
  prism(b, rect(20.4, 31.6, 39.3, 88), -6, 11.6, stone, { roofHex: roofC }); parapet(b, rect(20.4, 31.6, 39.3, 88), 11.6, .6, stone); windows(b, [20.4, 88], [20.4, 39.3], rib2({ y0: 3.4, floors: 2, fh: 4, bay: 3.4 })); windows(b, [31.6, 88], [20.4, 88], rib2({ y0: 3.4, floors: 2, fh: 4 }));
  for (let z = 42; z < 84; z += 3.4) addBox(b, 26, 30.6, 11.62, 11.9, z, z + .5, frame);
  prism(b, rect(31.6, 46, 41, 88), -6, 9.4, '#b5ad9f', { roofHex: '#cdbca8' }); flat(b, rect(36.6, 44.6, 43, 86), 9.42, '#6d6a4a');
  // brick paved court with the stepped square of darker lines
  const pc = '#c98f6c', pl = '#8f6a4c'; prism(b, rect(-39, -11, 9.6, 38), -6, .12, pc);
  for (const [h, w] of [[8.6, .55], [5.8, .45], [3, .45]]) for (const s of [-1, 1]) { flat(b, rect(-25 - h, -25 + h, 23.8 + s * h - w / 2, 23.8 + s * h + w / 2), .14, pl); flat(b, rect(-25 + s * h - w / 2, -25 + s * h + w / 2, 23.8 - h, 23.8 + h), .14, pl); }
  for (let i = 0; i < 5; i++) flagpole(b, -36 + i * 2.6, 6.4, 11, ['#dfe8f4', '#cfe5d4', '#f4f4f2', '#cfe5d4', '#dfe8f4'][i]);
  await finishSite(b, { id: 'civic-cheonan-city-hall', name: '천안시청', en: 'Cheonan City Hall', ...CHEONAN, lat: 36.81496, lon: 127.11406, ry: -.2465, near: 1900, h: 43.6,
    footprint: [[-93, -33.9], [3, -33.9], [3, -41.6], [19, -41.6], [19, -33.9], [84.2, -33.9], [84.2, -7.6], [38.6, -7.6], [38.6, 40.4], [46.6, 40.4], [46.6, 88.8], [19.6, 88.8], [19.6, 40.4], [-10.4, 40.4], [-40, 38.6], [-59, 38], [-59, 107.4], [-93.4, 107.4]],
    coll: [[6.8, 37.3, -8.7, 39.3, 41], [-92, 70, -33, -25.4, 14], [-45.4, 32.4, -25.4, -8.7, 12.4], [-45.4, 6.8, -8.7, 2, 12.4], [44.4, 83.4, -32.9, -8.5, 16.6], [-92.6, -72.6, -25.4, 106.6, 13], [-72.6, -59.8, 38.2, 106.4, 9.6], { pts: ellipse(cx, cz, r, r, 12).flat(), h: 15 }, [20.4, 31.6, 39.3, 88, 11.6], [31.6, 46, 41, 88, 9.4]],
    notes: 'Outlines of tower, long north range, court block, round hall, west wing and east block come from the mapped buildings (OpenStreetMap via Overture, ODbL), the tower height of about 40 m too. Position and outline compared with satellite imagery: long white range along the north with an open pergola, round hall at the north-west corner, west wing with a lower part on the court, tower with horizontal lines on its court side and a landing circle on the roof, low range with roof gardens to the south, brick paved court. In the oblique picture the tower roof stands about 27 m east of its foot, the model follows the foot. The council building and the auditorium stand beside the main building (https://namu.wiki/w/%EC%B2%9C%EC%95%88%EC%8B%9C%EC%B2%AD). Estimated: heights of the lower parts, number of storeys, all facades that a picture from above does not show, position of the name.' });
};

// ---- Gongseri cathedral ---------------------------------------------------------------------------------------------
sites['asan-gongseri-cathedral'] = async () => {
  const b = createHeritageBuilder({ seed: 1922, emissive: [.8, .52, .24], matteOpts: { rough: .8, metal: 0 } });
  const red = '#a8553c', redD = '#94472f', grey = '#7d7a72', greyL = '#8f8b81', slate = '#6b6c66', slateD = '#585a55', copper = '#4b5450', stone = '#a49e93', white = '#d8d5cb', glass = '#76828a';
  const hw = 5.7, eave = 5.3, ridge = 10, zf = 11.4, zc = -9.2, back = -14.4, cw = 4.4, slope = (ridge - eave) / (hw + .5), yr = x => ridge - slope * abs(x);
  // round arch between u0 and u1
  const arch = (u0, u1, y0, ys, n = 8) => { const r = (u1 - u0) / 2, m = (u0 + u1) / 2, P = [[u0, y0], [u1, y0]]; for (let i = 0; i <= n; i++) P.push([m + r * cos(i / n * PI), ys + r * sin(i / n * PI)]); return { P, m, top: ys + r }; };
  const poly = (f, P, d, hex, k = WALL) => { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; const t = [f.at(c[0], c[1], d), f.at(p[0], p[1], d), f.at(q[0], q[1], d)]; b.pushTri(k, t[0], t[2], t[1], hex); }); };
  // frame of the wall from p to q that looks away from the point c
  const out = (p, q, c) => { const f = wallFrame(p, q), a = f.at(f.L / 2, 0, 1), e = f.at(f.L / 2, 0, 0); return hypot(a[0] - c[0], a[2] - c[1]) > hypot(e[0] - c[0], e[2] - c[1]) ? f : wallFrame(q, p); };
  const window1 = (f, u, w, y0, ys, lit = true) => { // grey brick surround, white bars
    poly(f, arch(u - w / 2 - .3, u + w / 2 + .3, y0 - .1, ys).P, .05, greyL); const g = arch(u - w / 2, u + w / 2, y0, ys); poly(f, g.P, .1, glass, lit ? LIT : GLASS);
    for (const k of [-.5, 0, .5]) pane(b, f, u + k * w - .035 - (k > 0 ? .07 : 0), u + k * w + .035 + (k < 0 ? .07 : 0), y0, k ? ys : g.top - .05, .13, white); for (const y of [y0, (y0 + ys) / 2, ys]) pane(b, f, u - w / 2, u + w / 2, y - .03, y + .04, .13, white);
    rib(b, f, u - w / 2 - .4, u + w / 2 + .4, y0 - .28, y0 - .08, 0, .22, stone);
  };
  const quad4 = (P, c, hex, k = WALL) => { const [p, q, r, t] = P; face(b, k, p, q, r, t, hex, c); };
  const spike = (x, z, y, r, h) => lathe(b, x, z, [[r * 1.25, y], [r * 1.25, y + .14], [r * .62, y + .3], [0, y + h]], white, { sides: 4, smooth: false, a0: PI / 4, a1: 2.25 * PI });
  // nave and the narrower chancel behind it, whose walls therefore reach higher under the same roof slope
  prism(b, rect(-hw - .12, hw + .12, zc, zf), -6, .6, stone); prism(b, rect(-hw, hw, zc, zf), .6, eave, red, { top: false });
  const ce = yr(cw + .3); prism(b, rect(-cw - .12, cw + .12, back - .12, zc), -6, .6, stone); prism(b, rect(-cw, cw, back, zc), .6, ce, red, { top: false });
  for (const z of [back, zc]) for (const s of [-1, 1]) { const w = z === back ? cw : hw, f = out([-w, z], [w, z], [0, 0]); if (s > 0) poly(f, [[0, z === back ? ce - .1 : eave - .1], [f.L, z === back ? ce - .1 : eave - .1], [f.L / 2, ridge - .1]], 0, red); }
  for (const s of [-1, 1]) {
    const f = out([s * hw, zc], [s * hw, zf], [0, 0]);
    const at = z => abs(f.at(0, 0)[2] - z), step = (7.3 - zc) / 6; for (let i = 0; i < 6; i++) window1(f, at(zc + (i + .5) * step), 1.05, 1.75, 3.55); // all six stand clear of the side porch
    for (let i = 0; i <= 6; i++) { const u = min(f.L - .3, max(.3, at(zc + i * step))); rib(b, f, u - .27, u + .27, -4, 3.9, 0, .3, greyL); quad4([f.at(u - .3, 3.9, .32), f.at(u + .3, 3.9, .32), f.at(u + .3, 4.3, 0), f.at(u - .3, 4.3, 0)], [s, 1, 0], stone); }
    for (const i of [1, 3, 5]) tube(b, [f.at(at(zc + i * step) + .42, .6, .12), f.at(at(zc + i * step) + .42, eave, .12)], .06, '#4a3c33', { sides: 4 });
    rib(b, f, 0, f.L, .6, .85, 0, .12, grey); rib(b, f, 0, f.L, eave - .42, eave - .16, 0, .16, redD);
    const g = out([s * cw, back], [s * cw, zc], [0, -12]), fr = u => (s > 0 === g.at(0, 0)[2] > g.at(g.L, 0)[2] ? u : g.L - u); // chancel: tall window, side door under a flat canopy, corner piers
    window1(g, g.at(1.2, 0)[2] > -11.8 ? 1.2 : g.L - 1.2, .95, 1.9, 4.3); const ud = g.at(1.2, 0)[2] > -11.8 ? g.L - 1.9 : 1.9; poly(g, arch(ud - .62, ud + .62, .6, 2.1).P, .05, greyL); poly(g, arch(ud - .46, ud + .46, .6, 2.1).P, .1, '#5f6b70'); rib(b, g, ud - .95, ud + .95, 2.95, 3.1, 0, .8, slateD);
    for (const u of [.35, g.L - 2.6 < .4 ? 2.6 : g.L - .35]) rib(b, g, u - .35, u + .35, -4, 4.7, 0, .35, greyL); rib(b, g, 0, g.L, ce - .5, ce - .28, 0, .14, redD);
    // roof slope of grey sheet with standing seams, triangular louvre in the slope
    const e0 = hw + .5, P = (x, z, u = 0) => [s * x, yr(x) + u, z];
    quad4([P(e0, zc - .25), P(e0, zf), P(0, zf), P(0, zc - .25)], [s, 1, 0], slate); quad4([P(cw + .4, back - .3), P(cw + .4, zc - .25), P(0, zc - .25), P(0, back - .3)], [s, 1, 0], slate);
    for (let z = back + .3; z < zf; z += .62) { const x = z < zc - .25 ? cw + .4 : e0; b.pushQuad(WALL, ...(s > 0 ? [P(x, z - .04, .01), P(x, z - .04, .09), P(0, z - .04, .09), P(0, z - .04, .01)] : [P(0, z - .04, .01), P(0, z - .04, .09), P(x, z - .04, .09), P(x, z - .04, .01)]), slateD); quad4([P(x, z - .04, .09), P(x, z + .04, .09), P(0, z + .04, .09), P(0, z - .04, .09)], [s, 1, 0], '#7f807a'); quad4([P(x, z + .04, .01), P(x, z + .04, .09), P(0, z + .04, .09), P(0, z + .04, .01)], [0, 0, 1], slateD); }
    addBox(b, min(s * (e0 - .06), s * (e0 + .1)), max(s * (e0 - .06), s * (e0 + .1)), eave - .16, eave + .06, zc - .25, zf, slateD, WALL, { bottom: true });
    quad4([[s * e0, eave - .06, zc - .25], [s * e0, eave - .06, zf], [s * hw, eave - .1, zf], [s * hw, eave - .1, zc - .25]], [0, -1, 0], slateD);
    { const x = 2.9, z = 2.6, y = yr(x), t = [[s * (x + .9), y - .5, z - .85], [s * (x + .9), y - .5, z + .85], [s * (x + .8), y + 1.05, z]]; b.pushTri(WALL, ...(s > 0 ? [t[1], t[0], t[2]] : t), '#4a4a45'); const p = [s * .9, yr(.9) + .02, z]; for (const [a, k] of [[t[0], -1], [t[1], 1]]) { b.pushTri(WALL, ...(s * k > 0 ? [a, p, t[2]] : [p, a, t[2]]), slate); b.pushTri(WALL, ...(s * k > 0 ? [p, a, t[2]] : [a, p, t[2]]), slate); } for (let i = 1; i < 4; i++) addBox(b, min(s * (x + .86), s * (x + .96)), max(s * (x + .86), s * (x + .96)), y - .5 + i * .33, y - .44 + i * .33, z - .85 + i * .19, z + .85 - i * .19, greyL); }
  }
  tube(b, [[0, ridge + .05, back - .3], [0, ridge + .05, zf]], .1, slateD, { sides: 5 });
  // west front: raised gable wall with white friezes, corner piers with white tops, narrow side windows
  const F = out([-hw - .2, zf + .1], [hw + .2, zf + .1], [0, 0]), pd = zf + .1, U = F.L / 2, sh = 7.3, gt = 9.5;
  const quatre = (f, u, y, d, R = .27) => { poly(f, Array.from({ length: 8 }, (_, j) => [u + R * cos(j / 4 * PI), y + R * sin(j / 4 * PI)]), d, white); poly(f, [[u - R * .62, y], [u, y - R * .62], [u + R * .62, y], [u, y + R * .62]], d + .04, redD); };
  for (const d of [0, -.5]) poly(F, [[0, .6], [F.L, .6], [F.L, sh], [U + 1.95, gt], [U - 1.95, gt], [0, sh]], d, red);
  for (const s of [-1, 1]) {
    quad4([[s * (hw + .25), sh, pd - .55], [s * (hw + .25), sh, pd + .12], [s * 1.9, gt, pd + .12], [s * 1.9, gt, pd - .55]], [s, 1, 0], stone); quad4([[s * (hw + .2), .6, pd - .5], [s * (hw + .2), .6, pd], [s * (hw + .2), sh, pd], [s * (hw + .2), sh, pd - .5]], [s, 0, 0], red);
    for (const h of [0, -.72]) { const a = [[U + s * (hw + .2), sh + h - .12], [U + s * 2.2, gt + h - .22]], q = a.map(([u, y]) => [F.at(u, y, .1), F.at(u, y + .12, .1)]); quad4([q[0][0], q[1][0], q[1][1], q[0][1]], [0, 0, 1], greyL); }
    for (let k = 0; k < 4; k++) { const u = 2.75 + k * .68; quatre(F, U + s * u, gt - .5 - (u - 2.2) * (gt - sh) / (hw - 2), .08); }
    window1(F, U + s * 3.75, .56, 4.9, 6.35, false); rib(b, F, U + s * 3.75 - 1.3, U + s * 3.75 + 1.3, 4.1, 4.32, 0, .16, greyL);
    prism(b, rect(s * hw - .5, s * hw + .5, pd - .72, pd + .42), -5, 4.6, greyL); prism(b, rect(s * hw - .42, s * hw + .42, pd - .62, pd + .3), 4.6, 8, greyL); spike(s * hw, pd - .16, 8, .5, 1.5);
  }
  // tower over the first bay: brick with grey corner piers, a louvre on every side, a white band of round openings
  const tw = 1.95, tz = zf + .3 - 1.95, ty = 14.6; prism(b, rect(-tw, tw, tz - tw, tz + tw), .6, ty, red, { roofHex: slate });
  for (const x of [-1, 1]) for (const [y0, y1, d] of [[-5, 4.6, .62], [4.6, 10.1, .5]]) prism(b, rect(x * tw - .5, x * tw + .5, tz + tw - .5, tz + tw + d), y0, y1, greyL);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { prism(b, rect(x * tw - .4, x * tw + .4, tz + z * tw - .4, tz + z * tw + .4), 6, 13.2, greyL); prism(b, rect(x * tw - .34, x * tw + .34, tz + z * tw - .34, tz + z * tw + .34), 13.2, 15.1, greyL); spike(x * tw, tz + z * tw, 15.1, .42, 1.35); }
  for (const [i, f] of [[[-tw, tz + tw], [tw, tz + tw]], [[tw, tz + tw], [tw, tz - tw]], [[tw, tz - tw], [-tw, tz - tw]], [[-tw, tz - tw], [-tw, tz + tw]]].map(([p, q]) => out(p, q, [0, tz])).entries()) {
    poly(f, arch(tw - .72, tw + .72, 10.7, 12.6).P, .05, greyL); poly(f, arch(tw - .46, tw + .46, 10.9, 12.6).P, .09, '#4b4642'); for (let y = 11; y < 12.9; y += .27) pane(b, f, tw - .44, tw + .44, y, y + .12, .13, '#97928a');
    for (let k = 0; k < 4; k++) quatre(f, tw + (k - 1.5) * .64, 13.9, .08, .3);
    for (const [y, h] of [[13.35, .18], [14.3, .3], [10.2, .2]]) rib(b, f, .3, 2 * tw - .3, y, y + h, 0, .14, i === 2 && y < 11 ? red : greyL);
  }
  { // tower front: white frieze, round window, small blind arches, gabled portal with a cross
    const f = out([-tw, tz + tw], [tw, tz + tw], [0, tz]), u = tw, c = Array.from({ length: 14 }, (_, k) => [cos(k / 7 * PI), sin(k / 7 * PI)]);
    for (let k = 0; k < 4; k++) quatre(f, u + (k - 1.5) * .64, 9.65, .08, .3); rib(b, f, .4, 2 * tw - .4, 9.15, 9.3, 0, .14, greyL);
    poly(f, c.map(([p, q]) => [u + p * 1.05, 7.95 + q * 1.05]), .05, greyL); poly(f, c.map(([p, q]) => [u + p * .62, 7.95 + q * .62]), .1, glass, LIT); for (let k = 0; k < 3; k++) { const t = k / 3 * PI; tube(b, [f.at(u - .6 * cos(t), 7.95 - .6 * sin(t), .13), f.at(u + .6 * cos(t), 7.95 + .6 * sin(t), .13)], .04, '#3a3f40', { sides: 3 }); }
    for (let k = 0; k < 4; k++) { const a = u + (k - 2) * .7 + .05; poly(f, arch(a, a + .6, 6.2, 6.3, 5).P, .06, white); poly(f, arch(a + .12, a + .48, 6.1, 6.26, 5).P, .1, red); } rib(b, f, .4, 2 * tw - .4, 5.6, 5.78, 0, .14, greyL);
    poly(f, [[u - 1.35, .6], [u + 1.35, .6], [u + 1.35, 3.6], [u, 5.4], [u - 1.35, 3.6]], .55, red); for (const s of [-1, 1]) { quad4([f.at(u + s * 1.5, 3.42, .7), f.at(u + s * 1.5, 3.42, 0), f.at(u, 5.5, 0), f.at(u, 5.5, .7)], [s, 1, 0], stone); quad4([f.at(u + s * 1.35, .6, .55), f.at(u + s * 1.35, .6, 0), f.at(u + s * 1.35, 3.6, 0), f.at(u + s * 1.35, 3.6, .55)], [s, 0, 0], redD); quad4([f.at(u + s * 1.5, 3.2, .7), f.at(u, 5.26, .7), f.at(u, 5.5, .7), f.at(u + s * 1.5, 3.42, .7)], [0, 0, 1], greyL); }
    for (const [w, d, h] of [[2, .58, greyL], [1.62, .62, stone], [1.3, .66, '#4c382b']]) poly(f, arch(u - w / 2, u + w / 2, .6, 2.55).P, d, h); pane(b, f, u - .025, u + .025, .6, 3.1, .7, '#2c1f17'); pane(b, f, u - .06, u + .06, 5.4, 6.25, .6, white); pane(b, f, u - .28, u + .28, 5.85, 5.97, .6, white);
  }
  // slender eight sided spire on a low skirt, cross
  lathe(b, 0, tz, [[tw * 1.3, ty], [tw * .62, ty + .75]], copper, { sides: 4, smooth: false, a0: PI / 4, a1: 2.25 * PI });
  lathe(b, 0, tz, [[1.05, ty + .6], [.72, ty + 1.9], [.16, ty + 5.9], [0, ty + 6]], (k, i) => (i % 2 ? copper : '#414a47'), { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 });
  tube(b, [[0, ty + 5.9, tz], [0, ty + 7.6, tz]], .06, '#3d3f3c', { sides: 4 }); tube(b, [[-.42, ty + 7, tz], [.42, ty + 7, tz]], .06, '#3d3f3c', { sides: 4 });
  // small side porch at the first bay of both sides: round arch, hipped sheet roof
  for (const s of [-1, 1]) {
    const x0 = min(s * hw, s * 8), x1 = max(s * hw, s * 8), z0 = 7.4, z1 = 10.7; prism(b, rect(x0, x1, z0, z1), -5, .6, stone); prism(b, rect(x0, x1, z0, z1), .6, 3.2, red, { top: false });
    const f = out([s * 8, z0], [s * 8, z1], [0, 9]); for (const [w, d, h] of [[2, .05, greyL], [1.4, .1, '#3d3632']]) poly(f, arch(f.L / 2 - w / 2, f.L / 2 + w / 2, .6, 1.9).P, d, h); for (const u of [.25, f.L - .25]) rib(b, f, u - .25, u + .25, .6, 3.1, 0, .12, greyL);
    const e = s * 8.3, t = s * hw; quad4([[e, 3.1, z0 - .3], [e, 3.1, z1 + .3], [t, 4.5, z1 - .9], [t, 4.5, z0 + .9]], [s, 1, 0], slate); for (const [z, k, w] of [[z0 - .3, -1, z0 + .9], [z1 + .3, 1, z1 - .9]]) { const q = [[e, 3.1, z], [t, 3.1, z], [t, 4.5, w]]; b.pushTri(WALL, ...(s * k > 0 ? q : [q[1], q[0], q[2]]), slate); }
    quad4([[e, 2.92, z0 - .3], [e, 2.92, z1 + .3], [e, 3.1, z1 + .3], [e, 3.1, z0 - .3]], [s, 0, 0], slateD);
  }
  stairs(b, -2, 2, zf + 1.05, -.75, .6, stone, { n: 8, tread: .34 });
  // clipped hedges along both sides, the old zelkovas
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) addBox(b, min(s * 8.3, s * 9.6), max(s * 8.3, s * 9.6), -1.6, .55 + .12 * (i % 2), -12 + i * 4.3, -7.9 + i * 4.3, i % 2 ? '#4c6632' : '#557038');
  addZelkovaTree(b, { x: -14, z: -9, y: -.6, scale: 1.9, seed: 4 }); addZelkovaTree(b, { x: 14, z: 13, y: -.6, scale: 1.4, seed: 9 });
  await finishSite(b, { id: 'asan-gongseri-cathedral', name: '아산 공세리성당', en: 'Asan Gongseri Cathedral', ...ASAN, lat: 36.883481, lon: 126.91407, ry: .33, night: 1.1, town: false,
    footprint: [[-7.2, -15.4], [7.2, -15.4], [8.8, 6], [8.8, 13.6], [-8.8, 13.6], [-8.8, 6]], coll: [[-5.8, 5.8, -9.2, 11.4, 9.5], [-4.5, 4.5, -14.4, -9.2, 9.5], [-2.4, 2.4, 7.4, 12.2, 15], [-8, -5.8, 7.4, 10.7, 4], [5.8, 8, 7.4, 10.7, 4]],
    notes: 'Gothic brick church consecrated on 8 October 1922 to the design of its priest Devise with Chinese masons (https://encykorea.aks.ac.kr/Article/E0004356). Size and axis from the mapped outline of 25.5 x 11 m on the top of the church hill (OpenStreetMap via Overture, ODbL). The map gives no name: this outline was chosen for its place on the hilltop and its proportions, the entrance towards the village in the south is assumed. Position and outline compared with satellite imagery, which moved the church about 5 m to the north-west along its axis. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=f36caacc-c0a5-4e3d-b43c-eb178d1324f1, seen from the side, and https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=c39bc6d9-1e19-4010-8967-a564a3db724c, seen from the front): orange red brick with grey brick piers and round arches, six windows a side, a low grey sheet roof with a triangular louvre, a narrower chancel with a side door, a small porch at the first bay of each side, a tower flush with the front with full height piers, white pinnacles, white friezes, louvres, a round window above small blind arches and a gabled portal, one slender dark spire. All heights are read from proportions in the photographs and are estimates. Estimated too: the foot of the front below the portal gable, the back wall, hedges and trees.' });
};
const inset0 = (P, d) => P.map(([x, z]) => [x + Math.sign(x) * d, z + Math.sign(z) * d]);

// ---- Hyeonchungsa ---------------------------------------------------------------------------------------------------
sites['asan-hyeonchungsa'] = async () => {
  const B = createHeritageBuilder({ seed: 1545, emissive: [.62, .46, .26], matteOpts: { rough: .74, metal: 0 } });
  const up = 1.6, b = place(B, 0, 0, 0, up); // the slope rises behind the hall: everything stands a little higher
  const granite = '#b8b3a8', light = '#c9c5ba', red = '#8a3b2c', plaster = '#ddd6c6', green = '#4f7263', ochre = '#b98c4a';
  const y0 = 1.7, wx = 9.6, wz = 5.2, yc = 7.1;
  // terrace of two steps cut into the slope
  prism(b, rect(-13.2, 13.2, -10.4, 14.4), -9, .5, granite, { roofHex: '#c1bdb2' });
  prism(b, rect(-12, 12, -8, 8), .5, y0, light, { roofHex: '#c1bdb2' }); prism(b, rect(-12.2, 12.2, -8.2, 8.2), y0 - .28, y0 + .02, granite);
  for (const x of [-6.2, 0, 6.2]) { const w = x ? 1.3 : 2; stairs(b, x - w, x + w, 8.2, .5, y0, light, { n: 7, tread: .32 }); for (const s of [-1, 1]) prism(b, rect(x + s * (w + .18) - .18, x + s * (w + .18) + .18, 8.2, 10.5), .5, 1.15, granite); }
  stairs(b, -4, 4, 14.4, -5.6, .5, light, { n: 38, tread: .32 });
  for (const s of [-1, 1]) { // stone rail along the terrace
    for (let x = 4.6; x <= 13; x += 2.1) addBox(b, s * x - .14, s * x + .14, .5, 1.5, 14, 14.28, light);
    addBox(b, min(s * 4.6, s * 13), max(s * 4.6, s * 13), 1.12, 1.3, 14.05, 14.23, light, WALL, { bottom: true });
    for (let z = -8; z <= 14; z += 2.2) addBox(b, s * 13 - .14, s * 13 + .14, .5, 1.5, z - .14, z + .14, light);
    addBox(b, s * 13 - .09, s * 13 + .09, 1.12, 1.3, -8, 14, light, WALL, { bottom: true });
    addStoneLantern(b, { cx: s * 7.6, cz: 12.2, x: s * 7.6, z: 12.2, y: .5, scale: 1.1 });
  }
  // five by three bays of red columns
  const X = [-9.6, -5.9, -2.05, 2.05, 5.9, 9.6], Zs = [-5.2, -2.4, 2.4, 5.2];
  prism(b, rect(-wx + .1, wx - .1, -wz + .1, 2.4), y0, yc + .3, plaster, { top: false });
  for (const x of X) for (const z of Zs) if (abs(x) > 9 || abs(z) > 5 || z === 2.4) { post(b, x, z, y0 + .18, yc, .29, red, 12); lathe(b, x, z, [[.5, y0], [.42, y0 + .2]], light, { sides: 10 }); }
  const back = wallFrame([-wx, -wz + .1], [wx, -wz + .1]), fr = wallFrame([wx, 2.4], [-wx, 2.4]), f = fr.at(0, 0, 1)[2] > 2.4 ? fr : wallFrame([-wx, 2.4], [wx, 2.4]);
  const u = x => x + wx;
  for (let i = 0; i < 5; i++) { const a = u(X[i]) + .3, c = u(X[i + 1]) - .3; lattice(b, f, a, c, y0 + .15, yc - 1, .06, { n: 4, wood: '#3f8272', paper: '#a9bfae', bars: 3, rows: 6, bucket: i === 2 ? LIT : WALL }); pane(b, f, a, c, yc - 1, yc, .05, '#7c3527'); pane(b, f, a + .15, c - .15, yc - .84, yc - .2, .07, '#55806f'); rib(b, f, a, c, yc - 1.05, yc - .85, 0, .14, red); }
  const side = [wallFrame([-wx + .1, 5.2], [-wx + .1, -5.2]), wallFrame([wx - .1, -5.2], [wx - .1, 5.2]), back].map(g => { const m = g.at(g.L / 2, 0, 1), k = g.at(g.L / 2, 0, 0); return hypot(m[0], m[2]) > hypot(k[0], k[2]) ? g : wallFrame([g.at(g.L, 0)[0], g.at(g.L, 0)[2]], [g.at(0, 0)[0], g.at(0, 0)[2]]); });
  for (const [k, g] of side.entries()) for (const y of [y0 + 1.5, yc - 1]) { const cut = k < 2 ? 2.8 : 0, rev = g.at(0, 0)[2] > 0; rib(b, g, k < 2 && rev ? cut : 0, k < 2 && !rev ? g.L - cut : g.L, y, y + .22, 0, .12, red); }
  // painted beam, brackets, plaque in Hangul, green painted heads of the front columns
  for (const x of X) { post(b, x, 5.2, yc - .95, yc, .315, '#4d8a78', 10); for (const y of [yc - .98, yc - .3]) post(b, x, 5.2, y, y + .1, .33, '#d9a24a', 10); }
  for (const [y, h, d, hex] of [[yc - .1, .5, .22, green], [yc + .4, .18, .34, '#b06a45'], [yc + .58, .3, .2, '#3d7565']]) prism(b, rect(-wx - d, wx + d, -wz - d, wz + d), y, y + h, hex, { bottom: true, top: false });
  const br = (x, z, dx, dz) => { for (const [i, h] of ['#4d8a78', '#c79a5c', '#5f9b87'].entries()) { const e = .34 + i * .3, w = .15 + i * .03, y = yc + .84 + i * .24; addBox(b, x - (dx ? .1 : w * 2.4), x + (dx ? .1 : w * 2.4), y, y + .16, z - (dz ? .1 : w * 2.4), z + (dz ? .1 : w * 2.4), h, WALL, { bottom: true }); addBox(b, x - (dx ? 0 : .09) + min(0, dx * e), x + (dx ? 0 : .09) + max(0, dx * e), y, y + .2, z - (dz ? 0 : .09) + min(0, dz * e), z + (dz ? 0 : .09) + max(0, dz * e), h, WALL, { bottom: true }); } };
  for (let i = 0; i <= 15; i++) for (const s of [-1, 1]) br(-wx + 2 * wx * i / 15, s * (wz + .1), 0, s);
  for (let i = 1; i < 8; i++) for (const s of [-1, 1]) br(s * (wx + .1), -wz + 2 * wz * i / 8, s, 0);
  addBox(b, -1.72, 1.72, yc - .74, yc + .36, wz + .5, wz + .6, '#5e2f24', WALL, { bottom: true }); addBox(b, -1.58, 1.58, yc - .62, yc + .24, wz + .6, wz + .66, '#23262a', WALL, { bottom: true }); letters(b, '현충사', { x: 0, y: yc - .5, z: wz + .66, h: .62, hex: '#eeece4', depth: .04 });
  giwa(b, { hx: 12.5, hz: 8.1, g: 3.1, eave: 8.35, ridge: 13.2, lift: 1.1, pow: 1.36, step: .52, segs: 7, wx: wx + .3, wz: wz + .3, ridgeH: .75, ridgeW: .42, tile: '#26505f', row: '#336d7f', ridgeHex: '#234a59', cap: '#2c6070', gable: '#a8674e', soffit: '#5f8f7c', fascia: '#6b4634', drop: .26, rafters: .5, rafterHex: '#4d8a78', board: .5 });
  await finishSite(B, { id: 'asan-hyeonchungsa', name: '아산 현충사 본전', en: 'Hyeonchungsa Shrine Main Hall, Asan', ...ASAN, lat: 36.811343, lon: 127.032289, ry: .13, night: .9, town: false,
    footprint: rect(-13.4, 13.4, -12, 12.4), coll: [[-9.6, 9.6, -5.2, 2.5, 13 + up], ...X.map(x => [x - .3, x + .3, 4.9, 5.5, 7 + up]), [-12, 12, -8, 8, 1.7 + up], [-6, 6, 8, 9.2, 1.1 + up], [-13.2, 13.2, -10.4, 14.4, .5 + up], ...Array.from({ length: 12 }, (_, i) => [-4, 4, 14.4, 26.4 - i, up - 5.5 + i * .5])],
    notes: 'Shrine to Admiral Yi Sun-sin, main hall of the site enlarged in the 1960s, a concrete hall in timber forms. Position and heading from the mapped outline of 25.5 x 22.5 m on the wooded slope at the head of the precinct (OpenStreetMap via Overture, ODbL). The map gives no name: the outline was chosen because it is the only large building at the top of the axis. Estimated: five by three bays, heights, terrace, stairs, colours and brackets. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=31e27fa4-ea9e-4630-9d08-a9342b8ff73e): blue glazed tiles, green lattice doors between dark red columns with painted heads, rows of green brackets, black plaque with the name in white Hangul under the brackets. The gate Chunguimun about 80 m down the axis is not part of the model. Position, heading and roof outline compared with satellite imagery: they agree within about a metre.' });
};

// ---- Maengssi Haengdan ----------------------------------------------------------------------------------------------
sites['folk-asan-maengssi-haengdan'] = async () => {
  const b = createHeritageBuilder({ seed: 1330, emissive: [.7, .5, .26], matteOpts: { rough: .82, metal: 0 } });
  const wood = '#6a5240', woodD = '#57422f', plaster = '#d5ccb9', stone = '#9c968a', y0 = .85, yc = 3.5;
  prism(b, rect(-6.1, 6.1, -4.3, 4.3), -4, .45, '#8f897d', { roofHex: '#a69c8a' }); prism(b, rect(-6.3, 6.3, 4.3, 5), -4, .3, stone);
  for (let x = -6; x < 6; x += .74) for (const z of [4.32, -4.42]) addBox(b, x + .04, x + .68, -.5, .4 + .06 * sin(x * 7), z - .04, z + .12, sin(x * 13) > 0 ? '#a19b8f' : '#8c867a');
  addBox(b, -1.1, 1.1, -2, .28, 5, 5.6, stone);
  // four by three bays: an open hall in the two middle bays, heated rooms at both ends running from front to back
  const X = [-5.2, -2.6, 0, 2.6, 5.2], Z = [-3.4, -1.15, 1.15, 3.4];
  for (const x of X) for (const z of Z) if (abs(x) > 2 || abs(z) > 3) { addBox(b, x - .15, x + .15, .5, yc, z - .15, z + .15, wood); addBox(b, x - .3, x + .3, .4, .62, z - .3, z + .3, stone); }
  for (const s of [-1, 1]) {
    const x0 = min(s * 2.6, s * 5.2), x1 = max(s * 2.6, s * 5.2);
    prism(b, rect(x0 + .06, x1 - .06, -3.34, 3.34), .45, yc, plaster, { top: false });
    const outer = s > 0 ? wallFrame([5.14, -3.34], [5.14, 3.34]) : wallFrame([-5.14, 3.34], [-5.14, -3.34]), o1 = outer.at(1, 0, 1)[0] * s > 5.2 ? outer : wallFrame([outer.at(outer.L, 0)[0], outer.at(outer.L, 0)[2]], [outer.at(0, 0)[0], outer.at(0, 0)[2]]);
    for (const [y, h] of [[y0 - .12, .2], [2.45, .16], [yc - .28, .28]]) rib(b, o1, 0, o1.L, y, y + h, 0, .1, wood);
    pane(b, o1, 0, o1.L, .45, y0 - .12, .05, '#a08d72'); lattice(b, o1, 2.5, 3.9, y0 + .1, 2.45, .05, { n: 1, wood: woodD, bars: 4, rows: 6, bucket: LIT });
    for (const z of [1, -1]) {
      const g0 = wallFrame([x0, z * 3.34], [x1, z * 3.34]), g = (g0.at(1, 0, 1)[2] - z * 3.34) * z > 0 ? g0 : wallFrame([x1, z * 3.34], [x0, z * 3.34]);
      pane(b, g, .1, g.L - .1, .45, y0 - .12, .05, '#a08d72'); for (const [y, h] of [[y0 - .12, .2], [2.5, .16], [yc - .28, .28]]) rib(b, g, 0, g.L, y, y + h, 0, .1, wood);
      if (z > 0) lattice(b, g, .55, g.L - .55, y0 + .1, 2.5, .05, { n: 2, wood: woodD, bars: 4, rows: 7, bucket: LIT }); else pane(b, g, .8, g.L - .8, 1.5, 2.3, .06, woodD);
      lattice(b, wallFrame(...(s > 0 ? [[2.66, 3.3], [2.66, -3.3]] : [[-2.66, -3.3], [-2.66, 3.3]])), .5, 6.1, y0 + .1, 2.5, .05, { n: 4, wood: woodD, bars: 2, rows: 5 });
    }
  }
  prism(b, rect(-2.55, 2.55, -3.3, 3.3), .55, y0, '#8a6a4b'); for (let x = -2.4; x < 2.5; x += .3) flat(b, rect(x, x + .025, -3.28, 3.28), y0 + .006, '#6b5038'); // boarded floor
  for (const [z, s] of [[3.3, 1], [-3.3, -1]]) { addBox(b, -2.6, 2.6, yc - .32, yc, z - .13, z + .13, wood, WALL, { bottom: true }); for (const c of [-2.55, .05]) { const g0 = wallFrame([c, z], [c + 2.5, z]), g = (g0.at(1, 0, 1)[2] - z) * s > 0 ? g0 : wallFrame([c + 2.5, z], [c, z]); if (s < 0) lattice(b, g, .1, 2.4, y0, yc - .35, 0, { n: 2, paper: '#806248', wood: woodD, bars: 0, rows: 1 }); else lattice(b, g, .1, 2.4, y0 + 1.75, yc - .35, 0, { n: 2, wood: woodD, bars: 5, rows: 1 }); } }
  // low pitched roofs without a second row of rafters: a main ridge between two cross gables
  const tile = { tile: '#565a5a', row: '#464a4a', ridgeHex: '#3d4141', gable: plaster, soffit: '#8d755c', fascia: woodD, drop: .2, rafterHex: '#6f553f', step: .36, rafters: .36, segs: 4, ridgeH: .36, ridgeW: .28, board: .34, pow: 1.18 };
  giwa(b, { ...tile, hx: 3.6, hz: 3.85, eave: 3.72, ridge: 5.95, lift: 0, wx: 3.6, wz: 3.3, ends: false });
  for (const s of [-1, 1]) {
    const g = place(b, s * 4, 0, PI / 2); giwa(g, { ...tile, hx: 4.75, hz: 2.45, eave: 3.72, ridge: 5.75, lift: .22, wx: 3.36, wz: 1.3 });
    for (const z of [-1, 1]) { const w0 = wallFrame([s * 4 - 1.3, z * 3.36], [s * 4 + 1.3, z * 3.36]), w = (w0.at(1, 0, 1)[2] - z * 3.36) * z > 0 ? w0 : wallFrame([s * 4 + 1.3, z * 3.36], [s * 4 - 1.3, z * 3.36]); rib(b, w, 0, w.L, 4.25, 4.45, 0, .16, wood); rib(b, w, 1.2, 1.4, 4.45, 5.4, 0, .14, wood); }
  }
  // yard: long wall with the gate below the house, short walls beside and behind it, the two old ginkgos in the west
  const walls = [[16.2, 24, 11.4, 21.3], [7.6, 19.4, -17.5, 10.9], [-20.3, 17.1, -17.5, 10.9], [-17.5, 10.9, -5.8, -6.9], [17.2, -7.6, 1.5, -11.2], [1.5, -11.2, -10.2, -15.3]], S0 = survey(36.746432, 127.041977, 0, 10), G = (x, z) => { const [u, v] = toWorld(x, z, 2.884), h = groundAt([[S0.X, S0.Z], [S0.X + u, S0.Z + v]], false); return h[1] - h[0] - .1; };
  // dry field stone walls without tiles, as in the photograph of the entrance
  const tones = ['#7d7566', '#948a78', '#6a6458', '#857a66', '#746f63', '#a0967f'], rubble = (x0, z0, x1, z1) => {
    const L = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, g0 = G(x0, z0), g1 = G(x1, z1), H = 1.25, P = (u, v, w) => [x0 + ux * u - uz * w, g0 + (g1 - g0) * u / L + v, z0 + uz * u + ux * w];
    for (const s of [-1, 1]) { const N = [-uz * s, 0, ux * s];
      face(b, WALL, P(0, -2.6, s * .3), P(L, -2.6, s * .3), P(L, H, s * .25), P(0, H, s * .25), '#4b463c', N);
      for (let j = 0; j < 3; j++) { const n = max(1, round(L / (.96 + j * .1))); for (let i = 0; i < n; i++) { const a = L * (i + .04 + b.rng() * .1) / n, c = L * (i + .9 + b.rng() * .1) / n, y0 = H * j / 3 + .02, y1 = H * (j + 1) / 3 - .02 + (j === 2 ? b.rng() * .16 : 0), w = s * (.34 - j * .02);
        face(b, WALL, P(a, y0, w), P(c, y0 + b.rng() * .05, w), P(c - .06, y1, w), P(a + .05, y1 - b.rng() * .06, w), tones[floor(b.rng() * 6)], N); } } }
    const m = max(1, round(L / 1.8)); for (let i = 0; i < m; i++) face(b, WALL, P(L * i / m, H + .04, -.3), P(L * (i + .96) / m, H + .04 + b.rng() * .08, -.3), P(L * (i + .96) / m, H + .06, .3), P(L * i / m, H + .1, .3), tones[floor(b.rng() * 6)], [0, 1, 0]);
  };
  for (const [x0, z0, x1, z1] of walls) { const n = round(hypot(x1 - x0, z1 - z0) / 5) || 1; for (let i = 0; i < n; i++) { const p = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [a, c] = p(i / n), [d, e] = p((i + 1) / n); rubble(a, c, d, e); } }
  { const g = place(b, 9.5, 20.35, -.41, G(9.5, 20.35)), t = { ...tile, hx: 1.75, hz: 1.05, eave: 2.35, ridge: 3.05, lift: .08, wx: 1.1, wz: .3, segs: 2, ridgeH: .3, ridgeW: .34, step: .36, rafters: 0 }; addBox(g, -1.3, 1.3, -1, .16, -.5, .5, stone); for (const z of [-.3, .22]) for (const x of [-1.62, 1.62]) addBox(g, x - .52, x + .52, -2, 1.3, z - .05, z + .13, '#7d7566'); for (const s of [-1, 1]) { addBox(g, s * .98 - .2, s * .98 + .2, .16, 2.2, -.08, .08, '#7a6048'); addBox(g, s * .42 - .34, s * .42 + .34, .3, 2.1, -.05 - .03 * s, .03, woodD); } for (const x of [-1.2, 1.2]) addBox(g, x - .16, x + .16, -2, 2.5, -.16, .16, wood); addBox(g, -1.4, 1.4, 2.15, 2.4, -.2, .2, wood, WALL, { bottom: true }); giwa(g, t); }
  addGinkgoTree(b, { x: 24.4, z: 1.8, y: G(24.4, 1.8), scale: 1.9, autumn: false, seed: 3 }); addGinkgoTree(b, { x: 21.2, z: -3.4, y: G(21.2, -3.4), scale: 1.7, autumn: false, seed: 8 });
  await finishSite(b, { id: 'folk-asan-maengssi-haengdan', name: '아산 맹씨행단', en: 'Asan Maengssi Haengdan Scholar House', ...ASAN, lat: 36.746432, lon: 127.041977, ry: 2.884, near: 1500, night: .9, town: false,
    footprint: rect(-7.2, 7.2, -5.4, 5.8), coll: [[-5.4, -2.6, -3.5, 3.5, 5], [2.6, 5.4, -3.5, 3.5, 5], [-6.1, 6.1, -4.3, 4.3, .45], ...walls.map(([x0, z0, x1, z1]) => { const L = hypot(x1 - x0, z1 - z0), u = -(z1 - z0) / L * .3, v = (x1 - x0) / L * .3; return { pts: [[x0 + u, z0 + v], [x1 + u, z1 + v], [x1 - u, z1 - v], [x0 - u, z0 - v]], h: max(G(x0, z0), G(x1, z1)) + 1.25 }; }), [23.8, 25, 1.2, 2.4, 6], [20.6, 21.8, -4, -2.8, 6]],
    notes: 'House of four by three bays, an open boarded hall in the two middle bays, heated rooms at both ends, single eaves and a main ridge meeting a cross gable at each end with gables to the front and back, big ginkgo tree in the front yard (https://encykorea.aks.ac.kr/Article/E0034334). Position, heading and size from the mapped outline of 13 x 9.5 m, 25 m from the listed point (OpenStreetMap via Overture, ODbL), taken as the eaves. The front faces down the slope to the north, which is an assumption from the terrain. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=7ac7625e-77aa-4014-8a44-81e72c7a025e), which show the entrance only: a small timber gate under a short tiled roof between low walls of dry field stones without tiles. Estimated: bay widths, heights and doors of the house, height of the walls. Position and outline of house, yard walls and the big trees west of it compared with satellite imagery, the gate stands where the path meets the lower wall.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
