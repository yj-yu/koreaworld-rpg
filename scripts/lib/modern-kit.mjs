// Build-time geometry for real buildings: outlines from the map, windows, curtain walls, domes, steel, Korean lettering,
// and finishSite, which checks a model and writes its placement. Works on the builder of heritage-park-kit.mjs, so hanok
// roofs, trees, lanterns and walls from there mix freely with these.
// Local frame: x to the right, +z to the front, y up, metres, ground at y 0. meta.ry turns it into the world.
// Buckets: WALL plain surfaces, GLASS smooth reflective, LIT surfaces that light up at night (give them their day colour).
import fs from 'node:fs';
import path from 'node:path';
import { ShapeUtils, Vector2 } from 'three';
import { exportHeritageGlb, hexToLinear, latLonToXZ, xzToLatLon, sampleDemPoints } from './heritage-park-kit.mjs';
import { createKoreaTiles } from './korea-tiles.mjs';
import { BESPOKE_DIR } from './bespoke-sites.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
export const WALL = 0, GLASS = 1, LIT = 2;
const { cos, sin, hypot, PI, max, min, round, abs, floor } = Math;

// ---- outlines -------------------------------------------------------------------------------------------------------
const area2 = P => P.reduce((s, [x, z], i) => { const [X, Z] = P[(i + 1) % P.length]; return s + x * Z - X * z; }, 0);
// Order in which the wall normal (dz, -dx) of every edge points outwards.
export const outward = P => (area2(P) > 0 ? P : [...P].reverse());
export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const ellipse = (cx, cz, rx, rz = rx, n = 24, a0 = 0, a1 = 2 * PI) => Array.from({ length: n }, (_, i) => {
  const a = a0 + (a1 - a0) * i / (abs(a1 - a0 - 2 * PI) < 1e-6 ? n : n - 1); return [cx + rx * cos(a), cz + rz * sin(a)];
});
// Offset an outline (positive outwards), mitred corners.
export function inset(P, d) {
  const Q = outward(P), n = Q.length;
  return Q.map(([x, z], i) => {
    const [ax, az] = Q[(i + n - 1) % n], [bx, bz] = Q[(i + 1) % n];
    const l0 = hypot(x - ax, z - az) || 1, l1 = hypot(bx - x, bz - z) || 1;
    const n0 = [(z - az) / l0, -(x - ax) / l0], n1 = [(bz - z) / l1, -(bx - x) / l1];
    const k = d / max(.25, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [x + (n0[0] + n1[0]) * k, z + (n0[1] + n1[1]) * k];
  });
}

// Flat polygon, holes optional. up false faces down.
export function flat(b, P, y, hex, { bucket = WALL, up = true, holes = [] } = {}) {
  const v = [P, ...holes].map(r => r.map(([x, z]) => new Vector2(x, z)));
  const all = [P, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    let [p, q, r] = t.map(i => all[i]);
    if (((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0) === up) [q, r] = [r, q];
    b.pushTri(bucket, [p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], hex);
  }
}

// Vertical walls of an outline and its roof. y1 can be a function (x, z) => height for sloped or curved eaves (no cap then).
export function prism(b, P, y0, y1, hex, { bucket = WALL, top = true, bottom = false, roofHex = hex } = {}) {
  const Q = outward(P), h = typeof y1 === 'function' ? y1 : () => y1;
  Q.forEach((p, i) => {
    const q = Q[(i + 1) % Q.length];
    b.pushQuad(bucket, [q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], h(...p), p[1]], [q[0], h(...q), q[1]], hex);
  });
  if (top && typeof y1 !== 'function') flat(b, Q, y1, roofHex);
  if (bottom) flat(b, Q, y0, hex, { up: false });
}

// Roof edge: a parapet of thickness t standing on the outline, with its inner face and coping.
export function parapet(b, P, y, h, hex, { t = .3, copeHex = hex } = {}) {
  const o = outward(P), i = inset(o, -t);
  prism(b, o, y, y + h, hex, { top: false });
  o.forEach((p, k) => {
    const j = (k + 1) % o.length, q = o[j], u = i[k], v = i[j];
    b.pushQuad(WALL, [u[0], y, u[1]], [v[0], y, v[1]], [v[0], y + h, v[1]], [u[0], y + h, u[1]], hex);
    b.pushQuad(WALL, [p[0], y + h, p[1]], [u[0], y + h, u[1]], [v[0], y + h, v[1]], [q[0], y + h, q[1]], copeHex);
  });
}

// ---- walls with windows ---------------------------------------------------------------------------------------------
// A frame on the wall from p to q (outline order): at(u, y, d) is a point u metres along, d metres out of the wall.
export function wallFrame(p, q) {
  const L = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L;
  return { L, at: (u, y, d = 0) => [p[0] + dx * u + dz * d, y, p[1] + dz * u - dx * d] };
}
// Rectangle on a wall frame, facing out.
export const pane = (b, f, u0, u1, y0, y1, d, hex, bucket = WALL) =>
  b.pushQuad(bucket, f.at(u1, y0, d), f.at(u0, y0, d), f.at(u0, y1, d), f.at(u1, y1, d), hex);
// Slab standing out of a wall from d0 to d1. ends false leaves the two short sides open.
export function rib(b, f, u0, u1, y0, y1, d0, d1, hex, { bucket = WALL, ends = true, under = true } = {}) {
  pane(b, f, u0, u1, y0, y1, d1, hex, bucket);
  b.pushQuad(bucket, f.at(u1, y1, d1), f.at(u0, y1, d1), f.at(u0, y1, d0), f.at(u1, y1, d0), hex);
  if (under) b.pushQuad(bucket, f.at(u0, y0, d1), f.at(u1, y0, d1), f.at(u1, y0, d0), f.at(u0, y0, d0), hex);
  if (ends) for (const [u, s] of [[u0, 1], [u1, -1]]) {
    const c = [f.at(u, y0, d1), f.at(u, y0, d0), f.at(u, y1, d0), f.at(u, y1, d1)];
    b.pushQuad(bucket, ...(s > 0 ? c : c.reverse()), hex);
  }
}
// Windows on one wall edge. style:
//   'punched'  separate windows, a sill under each      (about 14 triangles a window)
//   'ribbon'   one band of glass a floor with mullions   (about 6 + 2 a bay)
//   'curtain'  glass from floor to floor, thin spandrel and vertical fins
// lit is the share of windows that light up at night. rnd is b.rng.
export function windows(b, p, q, {
  y0 = 0, floors = 1, fh = 3.6, bay = 3, style = 'punched', sill = .9, head = .5, gap = .8, margin = .8,
  glass = '#39505e', frame = '#c9ccce', fin = .16, finDepth = .18, lit = .3, sillHex = frame,
} = {}) {
  const f = wallFrame(p, q), W = f.L - margin * 2;
  if (W < .8) return;
  const n = max(1, round(W / bay)), w = W / n;
  const glow = () => (b.rng() < lit ? LIT : GLASS);
  for (let k = 0; k < floors; k++) {
    const a = y0 + k * fh + (style === 'curtain' ? .0 : sill), c = y0 + (k + 1) * fh - (style === 'curtain' ? .55 : head);
    let from = 0, kind = glow();
    for (let i = 0; i < n; i++) {
      const u = margin + i * w, g = style === 'punched' ? gap / 2 : 0, next = i + 1 < n ? glow() : -1;
      // Neighbours that look the same share one pane. The mullion covers the joint.
      if (next !== kind || g) { pane(b, f, margin + from * w + g, u + w - g, a, c, .05, glass, kind); from = i + 1; kind = next; }
      if (style === 'punched') rib(b, f, u + g - .06, u + w - g + .06, a - .1, a, .0, .14, sillHex, { under: false });
      else if (style === 'ribbon' && i) pane(b, f, u - .04, u + .04, a, c, .09, frame);
    }
    if (style === 'ribbon') rib(b, f, margin, f.L - margin, a - .12, a, 0, .14, sillHex, { under: false });
    if (style === 'curtain') pane(b, f, margin, f.L - margin, c, y0 + (k + 1) * fh, .08, frame);
  }
  if (style === 'curtain' && fin) for (let i = 0; i <= n; i++) {
    const u = margin + i * w;
    rib(b, f, u - fin / 2, u + fin / 2, y0, y0 + floors * fh, .0, finDepth, frame, { under: false });
  }
}
// windows() on every edge of an outline longer than minEdge.
export function windowsAll(b, P, opt = {}) {
  const Q = outward(P);
  Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; if (hypot(q[0] - p[0], q[1] - p[1]) >= (opt.minEdge ?? 4)) windows(b, p, q, opt); });
}

// ---- round and curved parts -----------------------------------------------------------------------------------------
// Turned body around (cx, cz). profile = [[radius, y], ...] from bottom to top, hex one colour or one a band or (band, side) => colour.
export function lathe(b, cx, cz, profile, hex, { sides = 24, bucket = WALL, sx = 1, sz = 1, smooth = true, a0 = 0, a1 = 2 * PI } = {}) {
  const at = (r, y, i) => { const a = a0 + (a1 - a0) * i / sides; return [cx + r * cos(a) * sx, y, cz + r * sin(a) * sz]; };
  for (let k = 0; k + 1 < profile.length; k++) {
    const [r0, y0] = profile[k], [r1, y1] = profile[k + 1];
    for (let i = 0; i < sides; i++) {
      const h = typeof hex === 'function' ? hex(k, i) : Array.isArray(hex) ? hex[k % hex.length] : hex;
      const B = typeof bucket === 'function' ? bucket(k, i) : bucket;
      if (!smooth) { b.pushQuad(B, at(r0, y0, i + 1), at(r0, y0, i), at(r1, y1, i), at(r1, y1, i + 1), h); continue; }
      const nm = j => { const a = a0 + (a1 - a0) * j / sides, dy = r0 - r1, dr = y1 - y0; return [cos(a) * dr * sz, dy, sin(a) * dr * sx]; };
      const v = [at(r0, y0, i + 1), at(r0, y0, i), at(r1, y1, i), at(r1, y1, i + 1)], N = [nm(i + 1), nm(i), nm(i), nm(i + 1)];
      const col = rgb(h);
      b.pushIndexedMesh(B, v, N, [col, col, col, col], [0, 1, 2, 0, 2, 3]);
    }
  }
}
export const dome = (r, h, y, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * PI / 2; return [r * cos(t), y + h * sin(t)]; });
const rgb = h => hexToLinear(h);

// Round tube through points [x, y, z].
export function tube(b, pts, r, hex, { sides = 6, bucket = WALL } = {}) {
  const sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], nz = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
  const X = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const col = rgb(hex); let U = null;
  const rings = pts.map((p, i) => {
    const t = nz(sub(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)]));
    if (!U) U = nz(X(t, abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); else { const d = U[0] * t[0] + U[1] * t[1] + U[2] * t[2]; U = nz([U[0] - d * t[0], U[1] - d * t[1], U[2] - d * t[2]]); }
    const V = X(t, U);
    return Array.from({ length: sides }, (_, k) => { const a = k / sides * 2 * PI, n = [0, 1, 2].map(j => U[j] * cos(a) + V[j] * sin(a)); return { n, p: p.map((x, j) => x + n[j] * r) }; });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) {
    const m = (k + 1) % sides, q = [rings[i][k], rings[i][m], rings[i + 1][m], rings[i + 1][k]];
    b.pushIndexedMesh(bucket, q.map(o => o.p), q.map(o => o.n), [col, col, col, col], [0, 1, 2, 0, 2, 3]);
  }
}
// Surface over a grid: f(u, v) => [x, y, z], u and v 0..1, smooth normals. Shells, saddle roofs, membranes.
export function sheet(b, f, nu, nv, hex, { bucket = WALL, thick = 0, underHex = hex } = {}) {
  const P = [], N = [], C = [], I = [], e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v), a = f(min(1, u + e), v), a2 = f(max(0, u - e), v), c = f(u, min(1, v + e)), c2 = f(u, max(0, v - e));
    const s = [a[0] - a2[0], a[1] - a2[1], a[2] - a2[2]], t = [c[0] - c2[0], c[1] - c2[1], c[2] - c2[2]];
    let n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]; const l = hypot(...n) || 1; n = n.map(x => x / l);
    P.push(p); N.push(n); C.push(rgb(typeof hex === 'function' ? hex(u, v) : hex));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
  b.pushIndexedMesh(bucket, P, N, C, I);
  if (!thick) return;
  const U = P.map((p, i) => [p[0] - N[i][0] * thick, p[1] - N[i][1] * thick, p[2] - N[i][2] * thick]), h = rgb(underHex);
  b.pushIndexedMesh(bucket, U, N.map(n => n.map(x => -x)), P.map(() => h), I.flatMap((_, k) => (k % 3 ? [] : [I[k], I[k + 2], I[k + 1]])));
  const edge = []; for (let i = 0; i < nu; i++) edge.push([i, i + 1], [nv * (nu + 1) + i + 1, nv * (nu + 1) + i]);
  for (let j = 0; j < nv; j++) edge.push([(j + 1) * (nu + 1), j * (nu + 1)], [j * (nu + 1) + nu, (j + 1) * (nu + 1) + nu]);
  for (const [a, c] of edge) b.pushQuad(bucket, P[a], P[c], U[c], U[a], underHex);
}

// ---- small street parts ---------------------------------------------------------------------------------------------
export function stairs(b, x0, x1, zTop, y0, y1, hex, { n = max(2, round((y1 - y0) / .16)), tread = .32 } = {}) {
  for (let i = 0; i < n; i++) { // from the top down towards +z
    const y = y1 - (y1 - y0) * i / n, z = zTop + tread * i, Y = y1 - (y1 - y0) * (i + 1) / n;
    b.pushQuad(WALL, [x0, y, z + tread], [x1, y, z + tread], [x1, y, z], [x0, y, z], hex);
    b.pushQuad(WALL, [x0, Y, z + tread], [x1, Y, z + tread], [x1, y, z + tread], [x0, y, z + tread], hex);
  }
  const Z = zTop + tread * n;
  for (const x of [x0, x1]) b.pushQuad(WALL, [x, y0, zTop], [x, y0, Z], [x, y0 + .02, Z], [x, y1, zTop], hex);
}
export function flagpole(b, x, z, h, cloth = '#f4f4f2') {
  tube(b, [[x, 0, z], [x, h, z]], .06, '#d7d9da', { sides: 5 });
  if (cloth) b.pushQuad(WALL, [x + .06, h - 1.5, z], [x + 2.2, h - 1.6, z], [x + 2.2, h - .2, z], [x + .06, h - .1, z], cloth);
}

// ---- Korean lettering -----------------------------------------------------------------------------------------------
// Strokes in a 0..1 box, y up.
const O8 = Array.from({ length: 13 }, (_, i) => [.5 + .46 * cos(i / 6 * PI), .5 + .46 * sin(i / 6 * PI)]);
const C1 = {
  'ㄱ': [[[0, .95], [.95, .95], [.9, 0]]], 'ㄴ': [[[.05, 1], [.05, .05], [1, .05]]], 'ㄷ': [[[1, .95], [.05, .95], [.05, .05], [1, .05]]],
  'ㄹ': [[[0, .97], [.95, .97], [.95, .5], [.05, .5], [.05, .03], [1, .03]]], 'ㅁ': [[[.05, .95], [.95, .95], [.95, .05], [.05, .05], [.05, .95]]],
  'ㅂ': [[[.05, 1], [.05, .05], [.95, .05], [.95, 1]], [[.05, .52], [.95, .52]]], 'ㅅ': [[[.5, 1], [.45, .55], [0, 0]], [[.47, .6], [1, 0]]],
  'ㅇ': [O8], 'ㅈ': [[[.02, .95], [.98, .95]], [[.5, .95], [.42, .5], [0, 0]], [[.46, .55], [1, 0]]],
  'ㅊ': [[[.32, 1], [.68, 1]], [[.02, .78], [.98, .78]], [[.5, .78], [.42, .42], [0, 0]], [[.46, .45], [1, 0]]],
  'ㅋ': [[[0, .95], [.95, .95], [.9, 0]], [[.02, .5], [.92, .5]]], 'ㅌ': [[[1, .97], [.05, .97], [.05, .03], [1, .03]], [[.05, .5], [.95, .5]]],
  'ㅍ': [[[0, .95], [1, .95]], [[0, .05], [1, .05]], [[.3, .95], [.3, .05]], [[.7, .95], [.7, .05]]],
  'ㅎ': [[[.3, 1], [.7, 1]], [[0, .78], [1, .78]], O8.map(([x, y]) => [.5 + (x - .5) * .8, .3 + (y - .5) * .62])],
};
const pair = { 'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
// Vowels: v = right-hand part, h = lower part. Ticks at the listed heights or positions, side -1 left or up, 1 right or down.
const V = { a: { t: [.5], s: 1 }, ya: { t: [.36, .64], s: 1 }, eo: { t: [.5], s: -1 }, yeo: { t: [.36, .64], s: -1 }, i: { t: [], s: 1 } };
const JUNG = [['a'], ['a', 2], ['ya'], ['ya', 2], ['eo'], ['eo', 2], ['yeo'], ['yeo', 2], [0, 0, 'o'], ['a', 0, 'o'], ['a', 2, 'o'], ['i', 0, 'o'], [0, 0, 'yo'],
  [0, 0, 'u'], ['eo', 0, 'u'], ['eo', 2, 'u'], ['i', 0, 'u'], [0, 0, 'yu'], [0, 0, 'eu'], ['i', 0, 'eu'], ['i']];
const box = (S, x0, x1, y0, y1) => S.map(l => l.map(([x, y]) => [x0 + (x1 - x0) * x, y0 + (y1 - y0) * y]));
const cons = (c, x0, x1, y0, y1) => (pair[c]
  ? [...box(C1[pair[c][0]], x0, x0 + (x1 - x0) * .45, y0, y1), ...box(C1[pair[c][1]], x0 + (x1 - x0) * .55, x1, y0, y1)] : box(C1[c], x0, x1, y0, y1));
function syllable(ch) {
  const k = ch.codePointAt(0) - 0xac00, c = CHO[floor(k / 588)], [vv, dbl, hh] = JUNG[floor(k % 588 / 28)], j = JONG[k % 28], out = [];
  const y0 = j ? .4 : 0, ch0 = hh ? y0 + (j ? .28 : .42) : y0 + (j ? .04 : .1);
  out.push(...cons(c, .04, vv ? (dbl ? .5 : .58) : .96, ch0, 1));
  if (hh) {
    const x1 = vv ? .66 : 1, y = y0 + (hh === 'o' || hh === 'yo' ? .06 : hh === 'eu' ? .12 : .2) * (j ? .8 : 1.1), up = hh === 'o' || hh === 'yo';
    out.push([[0, y], [x1, y]]);
    for (const t of hh === 'eu' ? [] : hh[0] === 'y' ? [.33, .67] : [.5]) out.push([[t * x1, y], [t * x1, up ? ch0 - .04 : y0 - (j ? 0 : .02)]]);
  }
  if (vv) {
    const x = dbl ? .76 : .82, { t, s } = V[vv], h = 1 - y0;
    out.push([[x, y0], [x, 1]]);
    for (const q of t) out.push([[x, y0 + h * q], [s > 0 ? (dbl ? .96 : 1) : x - (hh ? .14 : .2), y0 + h * q]]);
    if (dbl) out.push([[.96, y0], [.96, 1]]);
  }
  if (j) out.push(...cons(j, .12, .92, 0, .31));
  return out;
}
const LAT = {
  K: 'V0,1 0,0|0.8,1 0,.45|.2,.58 .85,0', T: 'V0,1 .9,1|.45,1 .45,0', X: 'V0,1 .9,0|.9,1 0,0', D: 'V0,0 0,1 .5,1 .85,.7 .85,.3 .5,0 0,0', C: 'V.9,.85 .6,1 .2,1 0,.7 0,.3 .2,0 .6,0 .9,.15',
  E: 'V.8,1 0,1 0,0 .8,0|0,.5 .7,.5', P: 'V0,0 0,1 .6,1 .85,.8 .6,.5 0,.5', O: 'V.3,0 0,.3 0,.7 .3,1 .6,1 .9,.7 .9,.3 .6,0 .3,0', A: 'V0,0 .45,1 .9,0|.18,.36 .72,.36',
  I: 'V.3,0 .3,1', N: 'V0,0 0,1 .85,0 .85,1', S: 'V.85,.85 .6,1 .2,1 0,.75 .2,.53 .65,.47 .85,.25 .65,0 .2,0 0,.15', B: 'V0,0 0,1 .6,1 .8,.77 .6,.53 0,.53|.6,.53 .87,.28 .6,0 0,0',
  R: 'V0,0 0,1 .6,1 .85,.77 .6,.5 0,.5|.45,.5 .87,0', M: 'V0,0 0,1 .45,.3 .9,1 .9,0', U: 'V0,1 0,.3 .25,0 .6,0 .85,.3 .85,1', L: 'V0,1 0,0 .8,0', G: 'V.9,.85 .6,1 .2,1 0,.7 0,.3 .2,0 .6,0 .9,.2 .9,.48 .5,.48', H: 'V0,0 0,1|.85,0 .85,1|0,.5 .85,.5',
  Y: 'V0,1 .45,.5 .9,1|.45,.5 .45,0', W: 'V0,1 .22,0 .45,.7 .68,0 .9,1', V: 'V0,1 .45,0 .9,1', F: 'V.8,1 0,1 0,0|0,.5 .7,.5', J: 'V.7,1 .7,.25 .45,0 .2,0 0,.25', Z: 'V0,1 .85,1 0,0 .85,0', Q: 'V.3,0 0,.3 0,.7 .3,1 .6,1 .9,.7 .9,.3 .6,0 .3,0|.55,.3 .95,-.05',
};
// Real raised letters on a vertical face. x, y = centre of the line and its base, z = the face, h = letter height.
// dir = [dx, dz] reading direction, default along +x (faces +z). bucket LIT for a channel sign lit at night.
export function letters(b, text, { x = 0, y, z, h = 1, hex = '#e9eaec', bucket = WALL, dir = [1, 0], weight = .11, depth = .12, track = .16 } = {}) {
  const adv = [...text].map(c => (c === ' ' ? .45 : /[A-Z]/.test(c) ? .78 : 1)), W = adv.reduce((s, a) => s + a + track, -track) * h, w = weight * h;
  let u0 = -W / 2;
  const P = (u, v, d) => [x + dir[0] * u - dir[1] * d, y + v, z + dir[1] * u + dir[0] * d];
  [...text].forEach((c, i) => {
    const S = c === ' ' ? [] : LAT[c] ? LAT[c].slice(1).split('|').map(l => l.split(' ').map(p => p.split(',').map(Number)).map(([p, q]) => [p * .72, q]))
      : /[가-힣]/.test(c) ? syllable(c) : null;
    if (!S) throw new Error('letters: no strokes for ' + c);
    const sy = v => w / 2 + v * (h - w), sx = v => u0 + w / 2 + v * (h - w);
    for (const l of S) for (let k = 0; k + 1 < l.length; k++) {
      const [ax, ay] = [sx(l[k][0]), sy(l[k][1])], [bx, by] = [sx(l[k + 1][0]), sy(l[k + 1][1])], L = hypot(bx - ax, by - ay) || 1;
      const ex = (bx - ax) / L * w / 2, ey = (by - ay) / L * w / 2, q = [[ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex], [ax - ex - ey, ay - ey + ex]];
      b.pushQuad(bucket, ...q.map(([u, v]) => P(u, v, depth)), hex);
      if (depth > .03) for (let m = 0; m < 4; m += l.length > 8 ? 2 : 1) { const [r, s] = [q[m], q[(m + 1) % 4]]; b.pushQuad(bucket, P(...r, 0), P(...s, 0), P(...s, depth), P(...r, depth), hex); }
    }
    u0 += (adv[i] + track) * h;
  });
  return W;
}

// ---- the site -------------------------------------------------------------------------------------------------------
export const toWorld = (x, z, ry) => [x * cos(ry) + z * sin(ry), -x * sin(ry) + z * cos(ry)];
export const toLocal = (x, z, ry) => [x * cos(ry) - z * sin(ry), x * sin(ry) + z * cos(ry)];
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
let tiles;
// Mapped buildings, roads and ground around a point in the local frame of ry.
export function survey(lat, lon, ry = 0, r = 150) {
  tiles ||= createKoreaTiles(ROOT);
  const [X, Z] = latLonToXZ(lat, lon), L = (x, z) => toLocal(x - X, z - Z, ry).map(v => round(v * 10) / 10);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) tiles.around(X + i * 500, Z + j * 500);
  const buildings = tiles.bldsNear(X, Z, r).map(o => {
    const P = []; for (let i = 0; i < o.P.length; i += 2) P.push([o.P[i], o.P[i + 1]]);
    let cx = 0, cz = 0; for (const p of P) { cx += p[0] / P.length; cz += p[1] / P.length; }
    let best = [0, 0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l > best[0]) best = [l, Math.atan2(-(q[1] - p[1]), q[0] - p[0])]; });
    const [la, lo] = xzToLatLon(cx, cz);
    return { P: P.map(p => L(...p)), at: L(cx, cz), lat: +la.toFixed(6), lon: +lo.toFixed(6), area: round(abs(area2(P)) / 2), angle: +best[1].toFixed(4) };
  }).filter(o => hypot(...o.at) < r * 1.6).sort((p, q) => q.area - p.area);
  const roads = tiles.segsNear(X, Z, r).map(s => ({ a: L(s[0], s[1]), b: L(s[2], s[3]), hw: round(s[4] * 10) / 10, cls: s[5] }));
  return { X, Z, buildings, roads };
}

// Ground at world points as the game shows it. The elevation data is a radar surface: dense blocks and towers read as mounds
// 15 to 35 m high, which the regional streamer removes in towns (public/app-ext/korea-stream.js, building bumps). town false = raw.
export function groundAt(pts, town = true) {
  if (!town) return sampleDemPoints(pts, process.env.TERRARIUM_CACHE);
  const G = 20, M = 11, x = pts.map(p => p[0]), z = pts.map(p => p[1]), i0 = floor(min(...x) / G) - M, j0 = floor(min(...z) / G) - M;
  const n = Math.ceil(max(...x) / G) + M - i0 + 1, m = Math.ceil(max(...z) / G) + M - j0 + 1;
  const all = sampleDemPoints([...pts, ...Array.from({ length: n * m }, (_, q) => [(i0 + q % n) * G, (j0 + floor(q / n)) * G])], process.env.TERRARIUM_CACHE);
  let A = all.slice(pts.length);
  const pass = (f, r) => { A = A.map((_, q) => { const i = q % n, j = floor(q / n), v = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (i + a >= 0 && i + a < n && j + b >= 0 && j + b < m) v.push(A[(j + b) * n + i + a]); return f(v); }); };
  pass(v => min(...v), 4); pass(v => max(...v), 4); pass(v => v.reduce((s, h) => s + h, 0) / v.length, 1);
  return pts.map(([X, Z], k) => { const u = X / G - i0, v = Z / G - j0, i = floor(u), j = floor(v), a = u - i, c = v - j, q = j * n + i;
    return +min(all[k], (A[q] * (1 - a) + A[q + 1] * a) * (1 - c) + (A[q + n] * (1 - a) + A[q + n + 1] * a) * c).toFixed(2); });
}

/**
 * Check a finished model, write its GLB and manifest, and write its placement to scripts/regional-landmarks/bespoke/<id>.json.
 * site: { id, name, en, gu, enGu, lat, lon, ry, h?, footprint: [[x, z], ...] local outline that hides mapped buildings,
 *   coll: [[x0, x1, z0, z1, top], { pts: [[x, z], ...], h }], yOff = 0, notes, near = 1800, night = 1.2, treePts?, maxTris = 18000, town = true (false on hills, in parks and woods),
 *   lines = false (true when cables, spokes or a lattice make the look: such a model keeps every part from afar),
 *   preserveRelief = false (skip the streamer's broad tower correction), treeCircles?: [[localX, localZ, radius], ...],
 *   groundsByOutline = false (keep street furniture outside the fitted outline) }
 */
// A hand modelled frontage can have its own two-tier bake. Feed it through
// the same siting, road, licence and file size checks as the other places.
async function bakeDetail(b, { d, finish }, id) {
  const { exportLeveled } = await import('./leveled-kit.mjs');
  const r = await exportLeveled({ b, d, everyDevice: true }, id, { root: path.join(ROOT, 'public'), finish });
  return { triangles: r.full, farTriangles: r.standard, bytes: r.bytes, drawCalls: r.drawCalls,
    spanX: r.max[0] - r.min[0], spanZ: r.max[2] - r.min[2], minY: r.min[1], maxY: r.max[1] };
}
export async function finishSite(b, site, detail) {
  const { id, name, en, gu, enGu, lat, lon, ry = 0, footprint, coll: walls, yOff = 0, notes, near = 1800, night = 1.2, treePts, maxTris = 18000, clear = 3, town = true, lines = false, farShapes } = site;
  // The runtime reads corner pairs. A flat list of numbers is accepted here for convenience. Steps below the origin need no wall:
  // they become floors to walk on, for the smooth terrain does not follow a terraced yard.
  const cm = v => (v == null ? v : round(v * 100) / 100);
  const tops = walls?.map(c => (Array.isArray(c) ? c.map(cm) : { ...c, h: cm(c.h), pts: (Array.isArray(c.pts[0]) ? c.pts : Array.from({ length: c.pts.length / 2 }, (_, i) => c.pts.slice(i * 2, i * 2 + 2))).map(p => p.map(cm)) }));
  const topOf = c => (Array.isArray(c) ? c[4] : c.h), coll = tops?.filter(c => topOf(c) > .15);
  const plat = tops?.filter(c => topOf(c) <= .15).map(c => ({ pts: (Array.isArray(c) ? rect(c[0], c[1], c[2], c[3]) : c.pts).map(([x, z]) => toWorld(x, z, ry).map(cm)), h: topOf(c) }));
  if (site.plat) plat.push(...site.plat);
  const bad = [];
  for (const k of ['id', 'name', 'en', 'gu', 'enGu', 'lat', 'lon', 'footprint', 'coll', 'notes']) if (site[k] == null) bad.push('missing ' + k);
  if (bad.length) throw new Error(id + ': ' + bad.join(', '));
  const glb = `models/heroes/${id}.glb`;
  const s = detail ? await bakeDetail(b, detail, id) : await exportHeritageGlb(b, { prefix: id, outPath: path.join(ROOT, 'public', glb), quantum: s0(b), oneDraw: true, detailRange: lines ? 0 : 300 + Math.ceil(max(...footprint.map(p => hypot(...p)))) });
  if (s.triangles > maxTris) bad.push(`${s.triangles} triangles, limit ${maxTris}`);
  if (s.bytes > 9e5) bad.push(`${round(s.bytes / 1024)} KB, limit 878 KB`);
  if (s.minY > -1) bad.push(`lowest point ${s.minY.toFixed(1)}: walls and bases need a skirt below the ground (y -3 or lower)`);
  const FP = outward(footprint), rMax = max(...FP.map(p => hypot(...p)));
  const { X, Z, buildings, roads } = survey(lat, lon, ry, rMax + 30);
  const pts = [[X, Z], ...FP.map(([x, z]) => { const [dx, dz] = toWorld(x, z, ry); return [X + dx, Z + dz]; })], dem = groundAt(pts, town);
  const slope = [min(...dem) - dem[0], max(...dem) - dem[0]].map(v => +v.toFixed(1));
  if (s.minY + yOff > slope[0] - .5) bad.push(`ground falls to ${slope[0]} m at the outline, the skirt ends at ${(s.minY + yOff).toFixed(1)}`);
  const warn = [];
  if (slope[1] > 2.5) warn.push(`ground rises to +${slope[1]} m at the outline: check that floors are not buried`);
  for (const c of coll) {
    const q = Array.isArray(c) ? rect(c[0], c[1], c[2], c[3]) : c.pts;
    for (const w of roads) for (let i = 0; i < q.length; i++) for (let t = 0; t < 1; t += .1) {
      const p = q[i], n = q[(i + 1) % q.length], x = p[0] + (n[0] - p[0]) * t, z = p[1] + (n[1] - p[1]) * t, dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1];
      const k = max(0, min(1, ((x - w.a[0]) * dx + (z - w.a[1]) * dz) / (dx * dx + dz * dz || 1)));
      if (hypot(x - w.a[0] - dx * k, z - w.a[1] - dz * k) < w.hw) { warn.push(`collision wall on a road at local ${x.toFixed(0)}, ${z.toFixed(0)}`); t = 1; i = 99; }
    }
  }
  const hidden = buildings.filter(o => inside(...o.at, FP)), cut = buildings.filter(o => !hidden.includes(o) && o.P.some(p => inside(...p, FP)));
  if (cut.length) warn.push(`${cut.length} mapped buildings stick into the outline: ${cut.map(o => o.area + ' m2 at ' + o.at).join('; ')}`);
  if (bad.length) throw new Error(`${id}: ${bad.join('; ')}`);
  const lamps = fs.readFileSync(path.join(ROOT, 'public', glb)).includes('emissiveFactor');
  const r2 = (v, k = 6) => +v.toFixed(k), h = r2(site.h ?? s.maxY + yOff, 2);
  // Low sites are only a few pixels tall from afar: they stop earlier than `near`, so that neighbours do not all draw at once.
  const reach = min(near, max(1000, round((45 * h + 6 * rMax) / 100) * 100));
  // A long frontage can wrap a park or face a wooded hill. In those
  // cases clear the individual wings instead of the circumscribed disk.
  const circles = (site.treeCircles || [[0, 0, Math.ceil(rMax + clear)]]).map(([x, z, r], i) => {
    const [a, b] = toWorld(x, z, ry);
    const [la, lo] = xzToLatLon(X + a, Z + b);
    return [r2(la), r2(lo), r, `실제 건물 ${name}${i ? ' ' + (i + 1) : ''}`];
  });
  const entry = {
    hero: { id, name, gu, lat: r2(lat), lon: r2(lon), h, exclusionRadius: Math.ceil(rMax), exclusionOutline: pts.slice(1).map(([x, z]) => [r2(x - X, 2), r2(z - Z, 2)]), kr: 1, est: 1, ...(site.excludeYards && { excludeYards: true }) },
    // Connected buildings can use the fitted terrain at their anchors
    // even before the client has received the surrounding ground tiles.
    demY: r2(site.demY ?? dem[0], 2),
    meta: { id, r: Math.ceil(max(rMax, hypot(s.spanX, s.spanZ) / 2)), far: !!farShapes, near: reach, pre: 300, ev: 600, approxFacade: true, approxDims: true, ...(lamps && { emissiveNight: night }), glb, ry: r2(ry, 4), coll, ...(site.viewColl && { viewColl: site.viewColl }), ...(plat.length && { plat }), ...(site.walkSlope && { walkSlope: true }), yOff, ...(treePts && { treePts }) },
    ...(site.pads && { pads: site.pads }),
    ...(farShapes && { farShapes }),
    treeClear: circles[0],
    ...(circles.length > 1 && { moreTrees: circles.slice(1) }),
    i18n: { [name]: en, [gu]: enGu },
  };
  if (site.preserveRelief) entry.hero.preserveRelief = true;
  if (site.groundsByOutline) entry.hero.groundsByOutline = true;
  fs.writeFileSync(path.join(BESPOKE_DIR, id + '.json'), JSON.stringify(entry, null, 1) + '\n');
  const O = { id, kind: 'landmark', name: `${en} (${name})`, files: [glb], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [r2(lon), r2(lat)], notes };
  fs.writeFileSync(path.join(ROOT, 'contributions/assets', id + '.json'), JSON.stringify(O, null, 2) + '\n');
  console.log(`${id}: ${s.triangles} triangles (${s.farTriangles} from afar), ${s.drawCalls} draws, ${round(s.bytes / 1024)} KB, ${s.spanX.toFixed(0)} x ${s.spanZ.toFixed(0)} x ${h} m, ground ${slope.join(' to +')} m, hides ${hidden.length} mapped buildings`);
  for (const w of warn) console.warn('  WARN ' + w);
  return entry;
}
// One box of the plain shape that stands for a tall building beyond `near`: centre and size in model metres, turned with the model.
export const farBox = (x, z, sx, sz, y0, h, hex, ry = 0, turn = 0) => ['b', +(x * Math.cos(ry) + z * Math.sin(ry)).toFixed(3), y0, +(z * Math.cos(ry) - x * Math.sin(ry)).toFixed(3), sx, h, sz, +(ry + turn).toFixed(4), parseInt(hex.slice(1), 16)];
// 16 bit positions: millimetres up to 32 m, then coarser steps that still fit.
const s0 = b => { let m = 0; for (const k of b.buckets) for (const v of k.pos) if (abs(v) > m) m = abs(v); return [.001, .002, .005, .01, .02].find(q => m / q < 32700); };
