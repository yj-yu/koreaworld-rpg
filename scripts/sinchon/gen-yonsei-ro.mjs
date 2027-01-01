// Buildings that make Yonsei-ro in Sinchon recognisable, in one model: Changcheon Church and the culture centre in Changcheon park
// (both replace the plain block of the map), the glass front and white stair tower of the corner building across from the church, the
// ring on the round glass corner at the rotary and the red periscope. Outlines are the map's own (public/chunks, V-World and OpenStreetMap).
//   node scripts/sinchon/gen-yonsei-ro.mjs --write | --check
// What follows a photograph and what is an estimate: scripts/sinchon/README.md
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
import { heightAt } from '../bake-props.mjs';
import { createLeveled, edge, exportLeveled, fin, joinLights, lathe, mulberry32, offset, railing, ringArea, slab, tube } from '../lib/district/site.mjs';
import { GLASS, GLOW } from '../lib/leveled-kit.mjs';
import { hideParcels } from '../lib/slab-site.mjs';

const { sin, cos, PI, min, max, hypot, round, abs, sqrt, atan2 } = Math;
export const ID = 'sinchon-yonsei-ro', NAME = '신촌 연세로 건물', TITLE = 'Buildings on Yonsei-ro, Sinchon';
const X = -3660, Z = 940, Y = heightAt(X, Z), CHECK = process.argv.includes('--check');
const L = createLeveled({ emissive: [1, .82, .55], glass: { rough: .16, metal: .35 }, matte: { rough: .74, metal: .05 } }), { b, d } = L, rnd = mulberry32(3718);
const PARTS = [[-3560, 814, 32], [-3780, 1070, 16], [-3600, 857, 28], [-3611, 1200, 24]].map(([x, z, r]) => [x - X, z - Z, r]); // church, culture centre, corner building, glass tower: boards of the shops follow the model there
const coll = [], far = [], finish = [], ground = (x, z) => heightAt(x, z) - Y, at = ([x, z]) => [x - X, z - Z];
const quad = (e, s0, s1, y0, y1, o, hex, bucket = 0, B = b) => e.quad(B, s0, s1, y0, y1, o, hex, bucket);
/** Slices of an opening w wide: half width against height above the springing. Pointed like Gothic glass, or round. */
const slices = (w, n, pointed) => Array.from({ length: n + 1 }, (_, i) => { const x = -w / 2 + w * i / n; return [x, pointed ? sqrt(max(0, w * w - (abs(x) + w / 2) ** 2)) : sqrt(max(0, w * w / 4 - x * x))]; });
/** Pane with an arched head on a front, sill at y0, springing at y1. */
function arch(B, e, s, w, y0, y1, o, hex, bucket = GLASS, { n = 6, pointed = true } = {}) {
  const q = slices(w, n, pointed); for (let i = 0; i < n; i++) B.pushQuad(bucket, e.p(s + q[i][0], y0, o), e.p(s + q[i][0], y1 + q[i][1], o), e.p(s + q[i + 1][0], y1 + q[i + 1][1], o), e.p(s + q[i + 1][0], y0, o), hex, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]));
}
/** Stone border of such a pane, t wide. */
function border(B, e, s, w, t, y0, y1, o, hex, { n = 6, pointed = true, low = y0 } = {}) {
  const a = slices(w, n, pointed), c = slices(w + 2 * t, n, pointed), nrm = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  for (let i = 0; i < n; i++) B.pushQuad(0, e.p(s + a[i][0], y1 + a[i][1], o), e.p(s + c[i][0], y1 + c[i][1], o), e.p(s + c[i + 1][0], y1 + c[i + 1][1], o), e.p(s + a[i + 1][0], y1 + a[i + 1][1], o), hex, nrm);
  for (const k of [-1, 1]) quad(e, ...[s + k * w / 2, s + k * (w / 2 + t)].sort((p, q) => p - q), low, y1, o, hex, 0, B);
}
/** Box on four corners [x, z] in model metres, without a floor. */
function box(P, y0, y1, hex, top = hex) { const out = ringArea(P) > 0 ? 1 : -1; P.forEach((p, i) => { const e = edge(p, P[(i + 1) % P.length], out); quad(e, 0, e.len, y0, y1, 0, hex); }); if (top != null) slab(b, P, y1, top); }
function cross(p, y, h, dir) { const [u, v] = dir, w = .09, arm = (a0, a1, y0, y1) => box([[a0, -w], [a1, -w], [a1, w], [a0, w]].map(([s, t]) => [p[0] + u * s - v * t, p[1] + v * s + u * t]), y0, y1, 0xf1efe8); arm(-w, w, y, y + h); arm(-h * .3, h * .3, y + h * .62, y + h * .62 + .2); }

// ---- Changcheon Church: dark red brick, two square towers with green grey spires, a white stone arch and porch ------------------------------
{
  const F = at([-3580.75, 813.9]), B = at([-3536.5, 811.1]), len = hypot(B[0] - F[0], B[1] - F[1]), u = [(B[0] - F[0]) / len, (B[1] - F[1]) / len], v = [-u[1], u[0]];
  /** Point `t` metres into the building and `s` metres to the right of its middle, seen from the street. */
  const P = (t, s) => [F[0] + u[0] * t + v[0] * s, F[1] + u[1] * t + v[1] * s];
  const face = (t0, s0, t1, s1, ref) => { const p = P(t0, s0), q = P(t1, s1), c = P(...ref), n = edge(p, q, 1).p(0, 0, 1); return edge(p, q, (n[0] - p[0]) * (c[0] - p[0]) + (n[2] - p[1]) * (c[1] - p[1]) > 0 ? -1 : 1); };
  const g = ground(-3581, 814), low = min(g, ground(-3537, 811), ground(-3560, 825), ground(-3560, 800)) - 1;
  const brick = 0x5d4239, dark = 0x4a352f, stone = 0xe2dccf, joint = 0xb9b2a3, glass = 0x39434a, roof = 0x4b4a49, spire = 0x68756c;
  const eave = g + 18.6, apex = g + 23.8, W = 6.9, N = [22, -1];
  // nave: front gable, back, two long sides, roof
  const front = face(-.9, -W, -.9, W, N), mid = front.len / 2;
  quad(front, 0, front.len, low, eave, 0, brick);
  for (const [t, ref] of [[-.9, 20], [len, 0]]) { const e = face(t, -W, t, W, [ref, 0]), n = e.p(0, 0, 1).map((q, k) => q - e.p(0, 0, 0)[k]); b.pushTri(0, e.p(0, eave), e.p(e.len / 2, apex), e.p(e.len, eave), brick, n); if (t > 0) quad(e, 0, e.len, low, eave, 0, brick); }
  for (const s of [-1, 1]) {
    const S = 11.2 * s, wall = face(3, S, len, S, [20, 0]), H = g + 14.6, bays = 8, w = wall.len / bays;
    quad(wall, 0, wall.len, low, H, 0, brick); wall.bar(b, 0, wall.len, H - .35, H + .1, 0, .16, joint);
    for (const t of [3, len]) { const e = face(t, W * s, t, S, [20, 0]); quad(e, 0, e.len, low, H, 0, brick); }
    const a = P(3, W * s), c = P(len, W * s), p = P(3, S), q = P(len, S); // roof of the aisle, wall over it, roof of the nave
    b.pushQuad(0, [p[0], H, p[1]], [a[0], H + 1.7, a[1]], [c[0], H + 1.7, c[1]], [q[0], H, q[1]], roof, [0, 1, 0]);
    const up = face(-.9, W * s, len, W * s, [20, 0]); quad(up, 0, up.len, H, eave, 0, brick);
    const r0 = P(-.9, 0), r1 = P(len + .3, 0), e0 = P(-.9, (W + .3) * s), e1 = P(len + .3, (W + .3) * s);
    b.pushQuad(0, [e0[0], eave - .1, e0[1]], [r0[0], apex + .05, r0[1]], [r1[0], apex + .05, r1[1]], [e1[0], eave - .1, e1[1]], roof, [v[0] * s * .6, .8, v[1] * s * .6]);
    for (let i = 0; i < bays; i++) {
      const m = (i + .5) * w, lit = i % 3 === 1;
      arch(b, wall, m, 1.7, g + 3, g + 10.4, .04, lit ? 0x4a4a42 : glass, lit ? GLOW : GLASS, { n: 4 }); border(b, wall, m, 1.7, .24, g + 3, g + 10.4, .07, stone, { n: 4, low: g + 2.7 });
      for (let y = g + 4.4; y < g + 11; y += 1.5) fin(d, wall, m - .85, m + .85, y - .03, y + .03, .04, .08, 0x23282c); fin(d, wall, m - .03, m + .03, g + 3, g + 11.8, .04, .08, 0x23282c);
    }
    for (let i = 1; i <= bays; i++) { const s0 = min(wall.len - .45, i * w); wall.bar(b, s0 - .42, s0 + .42, low, H + .5, 0, .75, i % 2 ? brick : dark); const c = wall.p(s0, 0, .34); lathe(b, c[0], c[2], [[.46, H + .5], [.36, H + 1.15], [.02, H + 2.1]], stone, { sides: 4, hard: true, from: PI / 4 - atan2(u[1], u[0]), to: PI * 2.25 - atan2(u[1], u[0]) }); }
  }
  // the great arch: white stone, a round window over two lancets
  arch(b, front, mid, 9.2, g + 6.5, g + 13.1, .1, stone, 0, { n: 10 }); border(b, front, mid, 9.2, .4, g + 6.5, g + 13.1, .2, 0xcfc8b8, { n: 10 });
  for (const s of [-1, 1]) { arch(b, front, mid + s * 1.95, 3.1, g + 7.6, g + 13.2, .13, 0x4a4438, GLOW, { n: 6 }); border(b, front, mid + s * 1.95, 3.1, .22, g + 7.6, g + 13.2, .2, joint, { n: 6 }); for (let k = 1; k < 5; k++) fin(b, front, mid + s * 1.95 - 1.55 + k * .62 - .03, mid + s * 1.95 - 1.55 + k * .62 + .03, g + 7.6, g + 14.4, .13, .18, 0x2a2b2b); for (let y = g + 8.8; y < g + 14; y += 1.2) fin(d, front, mid + s * 1.95 - 1.5, mid + s * 1.95 + 1.5, y - .03, y + .03, .13, .18, 0x2a2b2b); }
  const disc = (r, o, hex, bucket = 0, n = 14) => { for (let i = 0; i < n; i++) { const p = k => front.p(mid + r * cos(k * 2 * PI / n), g + 17.6 + r * sin(k * 2 * PI / n), o); b.pushTri(bucket, front.p(mid, g + 17.6, o), p(i), p(i + 1), hex, [-u[0], 0, -u[1]]); } };
  disc(1.55, .16, joint); disc(1.25, .2, 0x7f9c8a, GLOW); for (let k = 0; k < 4; k++) { const a = k * PI / 4, p = t => front.p(mid + t * cos(a), g + 17.6 + t * sin(a), .24); tube(d, [p(-1.25), p(1.25)], .04, 0x2e3331, { sides: 4 }); }
  for (const s of [0, 1]) { const y = t => eave + (apex - eave) * t; for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, f = t => s ? front.len - mid * t : mid * t; b.pushQuad(0, front.p(f(t0), y(t0) - .1, .22), front.p(f(t0), y(t0) + .45, .22), front.p(f(t1), y(t1) + .45, .22), front.p(f(t1), y(t1) - .1, .22), dark, [-u[0], 0, -u[1]]); } }
  quad(front, mid - 6.7, mid + 6.7, low, g + 6.3, .03, 0xc9c2b3);
  // porch: three round arches, a parapet with four pinnacles
  {
    const D = 4.1, w = 13.4, e = face(-.9 - D, -w / 2, -.9 - D, w / 2, N), top = g + 5.9, spring = g + 2.6, bay = w / 3;
    for (let i = 0; i < 3; i++) { const m = (i + .5) * bay, q = slices(3.5, 8, false); for (let k = 0; k < 8; k++) b.pushQuad(0, e.p(m + q[k][0], spring + q[k][1], 0), e.p(m + q[k][0], top, 0), e.p(m + q[k + 1][0], top, 0), e.p(m + q[k + 1][0], spring + q[k + 1][1], 0), stone, [-u[0], 0, -u[1]]);
      border(b, e, m, 3.5, .18, spring, spring, .05, joint, { n: 8, pointed: false }); arch(b, front, m + front.len / 2 - w / 2, 2.5, g + .5, spring + .3, .06, i === 1 ? 0x6b5134 : 0x2b2a28, i === 1 ? GLOW : GLASS, { n: 6, pointed: false }); }
    for (let i = 0; i <= 3; i++) { const s = i * bay, h = i % 3 ? .43 : .45, c0 = max(0, s - h), c1 = min(w, s + h); e.bar(b, c0, c1, low, spring, -.7, 0, stone); e.bar(b, c0 - .1, c1 + .1, low, g + 1.1, -.8, .1, joint); quad(e, c0, c1, spring, top, .02, stone);
      const p = e.p(s === 0 ? .4 : s === w ? w - .4 : s, 0, -.35); e.bar(b, c0, c1, top, top + 1.5, -.7, .06, stone); lathe(b, p[0], p[2], [[.52, top + 1.5], [.02, top + 2.9]], joint, { sides: 4, hard: true, from: PI / 4, to: PI * 2.25 }); }
    for (const s of [-1, 1]) { const k = face(-.9 - D, s * w / 2, -.9, s * w / 2, [-3, 0]); const q = slices(2.8, 6, false); for (let i = 0; i < 6; i++) b.pushQuad(0, k.p(k.len / 2 + q[i][0], spring + q[i][1]), k.p(k.len / 2 + q[i][0], top), k.p(k.len / 2 + q[i + 1][0], top), k.p(k.len / 2 + q[i + 1][0], spring + q[i + 1][1]), stone, [v[0] * s, 0, v[1] * s]); quad(k, 0, k.len / 2 - 1.4, low, top, 0, stone); quad(k, k.len / 2 + 1.4, k.len, low, top, 0, stone); quad(k, 0, k.len, top, top + 1.1, 0, stone); }
    e.bar(b, 0, w, top - .15, top + .15, 0, .14, joint); quad(e, 0, w, top + .15, top + 1.1, 0, stone); e.bar(b, 0, w, top + 1.05, top + 1.25, -.2, .1, joint);
    slab(b, [P(-.9 - D, -w / 2), P(-.9 - D, w / 2), P(-.9, w / 2), P(-.9, -w / 2)], top + .2, joint); slab(b, [P(-.9 - D, -w / 2), P(-.9 - D, w / 2), P(-.9, w / 2), P(-.9, -w / 2)], g + .45, 0xa7a49d);
    for (let k = 0; k < 3; k++) e.bar(b, -.2, w + .2, low, g + .45 - k * .15, 0, .35 * (k + 1), 0xa7a49d);
    coll.push({ pts: [P(-.9 - D, -w / 2), P(-.9 - D, -w / 2 + .9), P(-4.3, -w / 2 + .9), P(-4.3, -w / 2)], h: top }, { pts: [P(-.9 - D, w / 2 - .9), P(-.9 - D, w / 2), P(-4.3, w / 2), P(-4.3, w / 2 - .9)], h: top });
  }
  // towers: the southern one is the higher
  for (const [s, belfry, tip] of [[-1, g + 24.4, g + 35.6], [1, g + 29.1, g + 41.2]]) {
    const c = [2, s * 9.3], h = 2.45, q = belfry - 4.6, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [a0, a1] = corners[k], [b0, b1] = corners[(k + 1) % 4], e = face(c[0] + a0 * h, c[1] + a1 * h, c[0] + b0 * h, c[1] + b1 * h, c);
      quad(e, 0, e.len, low, q, 0, brick); for (const y of [g + 7.3, g + 13.2, q - .25]) e.bar(b, 0, e.len, y, y + .25, 0, .22, y > q - 1 ? stone : dark);
      const slit = (y0, y1, o, w = .7) => { for (const t of o) { arch(b, e, e.len / 2 + t, w, y0, y1, .04, glass, GLASS, { n: 4 }); border(b, e, e.len / 2 + t, w, .2, y0, y1, .08, stone, { n: 4, low: y0 - .2 }); } };
      slit(g + 3.6, g + 5.4, [0]); slit(g + 9, g + 11, [0]); slit(q - 5.4, q - 1.8, [-.62, .62]); if (s > 0) slit(g + 15, g + 16.9, [0]);
      // belfry: narrower, open between its piers
      const i = 1.95, f = face(c[0] + a0 * i, c[1] + a1 * i, c[0] + b0 * i, c[1] + b1 * i, c); quad(f, 0, f.len, q, belfry, -.5, 0x241c19); for (const t of [.3, f.len / 2, f.len - .3]) f.bar(b, t - .3, t + .3, q, belfry - .4, -.5, .06, brick); f.bar(b, 0, f.len, belfry - .5, belfry + .2, -.5, .18, stone); quad(f, 0, f.len, q + .1, q + .9, .1, dark);
      const pin = P(c[0] + a0 * h, c[1] + a1 * h), turn = atan2(u[1], u[0]) + PI / 4; lathe(b, ...pin, [[.72, low], [.72, q + .9]], brick, { sides: 4, hard: true, from: turn, to: turn + PI * 2 }); lathe(b, ...pin, [[.78, q + .9], [.6, q + 1.6], [.02, q + 3]], stone, { sides: 4, hard: true, from: turn, to: turn + PI * 2 });
      const small = P(c[0] + a0 * i, c[1] + a1 * i); lathe(b, ...small, [[.42, belfry + .2], [.02, belfry + 1.8]], stone, { sides: 4, hard: true, from: turn, to: turn + PI * 2 });
    }
    const m = P(...c); slab(b, corners.map(([p, r]) => P(c[0] + p * h, c[1] + r * h)), q, joint); slab(b, corners.map(([p, r]) => P(c[0] + p * 2.1, c[1] + r * 2.1)), belfry + .2, joint);
    lathe(b, ...m, [[1.75, belfry + .2], [1.5, belfry + 1.3], [.08, tip]], spire, { sides: 8, hard: true }); for (let k = 1; k < 4; k++) { const t = k / 4, r = 1.5 * (1 - t) + .08 * t + .03; lathe(d, ...m, [[r, belfry + 1.3 + (tip - belfry - 1.3) * t], [r * .97, belfry + 1.45 + (tip - belfry - 1.3) * t]], 0x55615a, { sides: 8, hard: true }); } cross(m, tip - .1, 2.1, v);
    coll.push({ pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => P(c[0] + p * h, c[1] + r * h)), h: belfry }); const angle = atan2(u[0], u[1]);
    far.push(['b', m[0], low, m[1], 5, belfry - low, 5, angle, brick], ['f', m[0], belfry, m[1], 1.5, 1.5, .1, .1, tip - belfry, 6, 0, spire]); finish.push(0, 0);
  }
  coll.push({ pts: [P(-.9, -W), P(-.9, W), P(3, W), P(3, 11.2), P(len, 11.2), P(len, -11.2), P(3, -11.2), P(3, -W)], h: eave });
  far.push(['b', ...P(len / 2, 0).flatMap((q, i) => i ? [q] : [q, low]), 22.4, g + 17.5 - low, len, atan2(u[0], u[1]), brick]); finish.push(0);
  // brick fence with two gate posts at the crossing
  for (const [a, c, h] of [[[-3597.6, 827.5], [-3598, 822], 1.7], [[-3593.4, 832.6], [-3584, 832.2], 1.5]]) { const p = at(a), q = at(c), y = min(ground(...a), ground(...c)), e = edge(p, q, 1), pts = [e.p(0, 0, .16), e.p(e.len, 0, .16), e.p(e.len, 0, -.16), e.p(0, 0, -.16)].map(t => [t[0], t[2]]); box(pts, y - .6, y + h, 0x573d35, joint); coll.push({ pts, h: y + h });
    const post = [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]].map(([s, t]) => [p[0] + s, p[1] + t]); box(post, y - .6, y + 2.5, 0x5d4239, stone); lathe(b, ...p, [[.001, y + 2.5], [.32, y + 2.75], [.001, y + 3.1]], 0x2f3030, { sides: 8 }); coll.push({ pts: post, h: y + 2.5 }); }
}

// ---- Culture centre in Changcheon park: a drum of small round plates on rods over a dark wall, an arched mouth toward the square -----------------------
{
  const { pts } = JSON.parse(readFileSync('data/sinchon/outlines.json'))['-8_2/132'], ring = pts.map(at), out = ringArea(ring) > 0 ? 1 : -1, skin = offset(ring, .55);
  const c = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length), g = ground(-3775, 1070);
  // walk round the skin at even steps
  const seg = skin.map((p, i) => hypot(skin[(i + 1) % skin.length][0] - p[0], skin[(i + 1) % skin.length][1] - p[1])), total = seg.reduce((a, q) => a + q, 0), n = 84;
  const walk = Array.from({ length: n }, (_, k) => { let t = total * k / n, i = 0; while (t > seg[i]) t -= seg[i++]; const p = skin[i], q = skin[(i + 1) % skin.length]; return [p[0] + (q[0] - p[0]) * t / seg[i], p[1] + (q[1] - p[1]) * t / seg[i]]; });
  // soften the corners of the outline, then the height: full at both ends and along the south, a saddle over the northern door
  for (let r = 0; r < 3; r++) { const o = walk.map(p => [...p]); walk.forEach((p, i) => { for (const k of [0, 1]) p[k] = (o[(i + n - 1) % n][k] + 2 * o[i][k] + o[(i + 1) % n][k]) / 4; }); }
  const wx = p => p[0] + X, wz = p => p[1] + Z, ease = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
  const top = walk.map(p => g + 13.6 - 4.4 * ease(1 - abs(wx(p) + 3774) / 8.5) * ease((1070 - wz(p)) / 3)), mouth = walk.map(p => { const t = (wz(p) - 1071.2) / 5.4; return wx(p) > -3768 && abs(t) < 1 ? g + 4.3 * sqrt(1 - t * t) : g - .4; });
  const lean = (p, y) => { const f = 1 - .05 * ease((y - g - 7) / 7) - .02 * ease((g + 2.5 - y) / 3); return [c[0] + (p[0] - c[0]) * f, y, c[1] + (p[1] - c[1]) * f]; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = walk[i], q = walk[j], nx = (q[1] - p[1]) * out, nz = -(q[0] - p[0]) * out, l = hypot(nx, nz), N = [nx / l, 0, nz / l], rows = 5;
    for (let r = 0; r < rows; r++) { const y = (k, a) => mouth[k] + (top[k] - mouth[k]) * a / rows; b.pushQuad(0, lean(p, y(i, r)), lean(p, y(i, r + 1)), lean(q, y(j, r + 1)), lean(q, y(j, r)), 0x767b7d, N); }
    // plates: every second one half a step up, each turned a little its own way
    const step = .68, w = .76, low = mouth[i] + .35 + (i % 2) * step / 2;
    for (let y = low; y < top[i] - .1; y += step) {
      const a = (rnd() - .5) * .9, m = lean(p, y), T = [-N[2], N[0]], u = [T[0] * cos(a) + N[0] * sin(a), T[1] * cos(a) + N[2] * sin(a)], o = .2 + rnd() * .1, r = w / 2, shade = [0xc3c7c8, 0xaeb3b5, 0xd2d5d5, 0x989ea1][Math.floor(rnd() * 4)];
      const at6 = k => [m[0] + N[0] * o + u[0] * r * cos(k * PI / 3), y + r * .86 * sin(k * PI / 3), m[2] + N[2] * o + u[1] * r * cos(k * PI / 3)], s = [N[0] * cos(a) - T[0] * sin(a), .12, N[2] * cos(a) - T[1] * sin(a)];
      b.pushQuad(0, at6(0), at6(1), at6(2), at6(3), shade, s); b.pushQuad(0, at6(3), at6(4), at6(5), at6(6), shade, s);
    }
    const rod = (y, o = .12) => { const m = lean(p, y); return [m[0] + N[0] * o, y, m[2] + N[2] * o]; }; b.pushQuad(0, rod(mouth[i]), rod(top[i] + .3), [rod(top[i] + .3)[0] + (q[0] - p[0]) / l * .05, top[i] + .3, rod(top[i] + .3)[2] + (q[1] - p[1]) / l * .05], [rod(mouth[i])[0] + (q[0] - p[0]) / l * .05, mouth[i], rod(mouth[i])[2] + (q[1] - p[1]) / l * .05], 0x8b9092, N);
    // the mouth: orange lining, a dark hall 5 m deep
    if (mouth[i] > g || mouth[j] > g) { const deep = (k, t) => { const m = lean(walk[k], max(g, mouth[k])); return [m[0] - 5 * t, max(g + .02, mouth[k]), m[2]]; }; b.pushQuad(0, deep(i, 0), deep(i, .22), deep(j, .22), deep(j, 0), 0xc9622d, [0, -1, 0]); b.pushQuad(0, deep(i, .22), deep(i, 1), deep(j, 1), deep(j, .22), 0x2b2c2e, [0, -1, 0]); }
  }
  slab(b, walk.map(p => { const q = lean(p, g + 9); return [q[0], q[2]]; }), g + 9, 0x6d7072); // the roof lies behind the skin
  { const e = edge(at([-3768.4, 1065.7]), at([-3768.4, 1076.7]), -1), f = e.p(0, 0, 1)[0] > e.p(0, 0, 0)[0] ? e : edge(at([-3768.4, 1065.7]), at([-3768.4, 1076.7]), 1); quad(f, 0, f.len, g - .3, g + 4.5, 0, 0x1f2123); for (let k = 0; k < 5; k++) { quad(f, 1 + k * 1.9, 2.7 + k * 1.9, g + .1, g + 2.7, .05, k % 2 ? 0x4a4438 : 0x33393d, k % 2 ? GLOW : GLASS); } for (const x of [0, 1]) quad(f, 1.2 + x * 4.6, 5 + x * 4.6, g + 3.9, g + 4, .3, 0xffe9c4, GLOW) }
  slab(b, [[-3768.4, 1065.8], [-3761, 1066], [-3761, 1076.4], [-3768.4, 1076.6]].map(at), g + .04, 0x8d8f8e);
  // two doors: grey frames with a board above, on the northern street and on the southern one
  for (const [x, z, w] of [[-3769.6, 1065.2, 2.2], [-3777.5, 1077.1, 4.2]]) { const north = z < 1070, e = edge(at([x - w / 2, z]), at([x + w / 2, z]), 1), f = (e.p(0, 0, 1)[2] < e.p(0, 0, 0)[2]) === north ? e : edge(at([x - w / 2, z]), at([x + w / 2, z]), -1); f.bar(b, 0, w, g - .3, g + 3.3, -.4, 1.05, 0x56555c); quad(f, .3, w - .3, g + .1, g + 2.5, 1.07, 0x2a3034, GLASS); quad(f, .2, w - .2, g + 2.65, g + 3.15, 1.08, 0x8d86a3, 0); }
  coll.push({ pts: ring.filter((p, i) => i % 2 === 0 && p[0] + X < -3768.4).concat([at([-3768.4, 1076.8]), at([-3768.4, 1065.8])]).sort((p, q) => atan2(p[1] - c[1], p[0] - c[0]) - atan2(q[1] - c[1], q[0] - c[0])), h: g + 9.5 });
  far.push(['b', c[0], g, c[1], 24, 13, 11, 0, 0x8f9496]); finish.push(0);
}

// ---- Corner building across from the church: bent glass bands from the second floor up, white wing with square holes, white stair tower ---------------
{
  const { pts } = JSON.parse(readFileSync('data/sinchon/outlines.json'))['-8_1/41'], P = pts.map(at), g = ground(-3600, 857), H = g + 33.5, white = 0xe4e6e3, frame = 0xc9cfcc, glass = 0x93aba7, storey = 3.55, y0 = g + 4.7, floors = 7, n = 9;
  const a = P[2], c = P[3], l = hypot(c[0] - a[0], c[1] - a[1]), nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l, side = (a[0] + nx - at([-3590, 858])[0]) ** 2 + (a[1] + nz - at([-3590, 858])[1]) ** 2 > (a[0] - nx - at([-3590, 858])[0]) ** 2 + (a[1] - nz - at([-3590, 858])[1]) ** 2 ? 1 : -1;
  const bow = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, o = .3 + 1.7 * 4 * t * (1 - t); return [a[0] + (c[0] - a[0]) * t + nx * o * side, a[1] + (c[1] - a[1]) * t + nz * o * side]; });
  const y1 = y0 + storey * floors;
  for (let i = 0; i < n; i++) {
    const e = edge(bow[i], bow[i + 1], side);
    for (let f = 0; f < floors; f++) { const y = y0 + f * storey, lit = rnd() < .2; quad(e, 0, e.len, y + .75, y + storey, 0, lit ? 0x9db5ae : glass, lit ? GLOW : GLASS); e.bar(b, -.02, e.len + .02, y, y + .75, -.1, .06, f ? frame : white); fin(d, e, 0, e.len, y + 2.1, y + 2.16, 0, .06, 0x9aa5a2); }
    fin(b, e, -.05, .05, y0, y1, 0, .13, white); e.bar(b, -.02, e.len + .02, y1, y1 + .5, -.2, .2, white);
  }
  for (const [p, q] of [[a, bow[0]], [c, bow[n]], [bow[n], P[4]], [P[4], P[5]]]) { const e = edge(p, q, 1); quad(e, 0, e.len, y0, y1, 0, white); }
  slab(b, [...bow, c, a], y1 + .3, 0xa9aca8); slab(b, [...bow, c, a], y0, 0xb9bcb8, { down: true }); railing(b, bow.map(p => [p[0], y1 + .5, p[1]]), { gap: 1.8, bars: 2, hex: 0x4b4f50 });
  // roof frame over the terrace
  for (let i = 1; i < n; i += 2) { const p = bow[i], q = [p[0] - nx * side * 3, p[1] - nz * side * 3]; tube(b, [[p[0], H + .6, p[1]], [q[0], H + .6, q[1]]], .12, white, { sides: 4 }); } tube(b, bow.slice(1, n).map(p => [p[0], H + .6, p[1]]), .16, white, { sides: 5 });
  // white wing on the street to the church
  { const p = P[5], q = P[6], e0 = edge(p, q, 1), e = e0.p(0, 0, 1)[2] < e0.p(0, 0, 0)[2] ? e0 : edge(p, q, -1); e.bar(b, -.2, e.len, y0, H - 3.4, 0, .22, white); for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const s = 1.4 + k * 3.3, y = y0 + 1.1 + f * 3.75; quad(e, s, s + 1.7, y, y + 1.7, .24, 0x5b7074, (f * 5 + k) % 7 ? GLASS : GLOW); fin(d, e, s - .08, s + 1.78, y - .1, y, .22, .32, frame); } for (let y = y0 + .4; y < H - 4; y += 1.25) quad(e, -.2, e.len, y, y + .03, .235, 0xbfc3c0, 0, d); }
  // stair tower with a glass edge
  const T = [[-3610.4, 865], [-3605.4, 865.4], [-3604.6, 861.2], [-3607.4, 858], [-3610.5, 860.8]].map(at), up = H + 3.6, o = ringArea(T) > 0 ? 1 : -1; T.forEach((p, i) => { const e = edge(p, T[(i + 1) % T.length], o); quad(e, 0, e.len, y0, up, 0, white); for (let y = y0 + 1.5; y < up; y += 1.5) quad(e, 0, e.len, y, y + .03, .012, 0xbfc3c0, 0, d); if (i === 3) quad(e, .3, 1.3, y0 + .5, up - 1.5, .03, 0x93aba7, GLASS); }); slab(b, T, up, 0xa9aca8); slab(b, T, y0, 0xb9bcb8, { down: true });
  far.push(['b', at([-3607.4, 862])[0], y0, at([-3607.4, 862])[1], 5, up - y0, 5, 0, white]); finish.push(0);
}

// ---- Rotary: blue mirror glass over the shop floors, the ring round the head of the glass cylinder ----------------------------------------------------------------------------------------------
{
  const [x, z] = at([-3611, 1200]), g = ground(-3603, 1199), H = g + 58.6, low = g + 8.6, blue = 0x3f7399, line = 0x2c4a5c, P = JSON.parse(readFileSync('data/sinchon/outlines.json'))['-8_2/41'].pts.map(at), out = ringArea(P) > 0 ? 1 : -1, storey = (H - low) / 13;
  for (const i of [9, 10, 11, 12, 13, 14, 15]) {
    const e = edge(P[i], P[(i + 1) % P.length], out), m = max(1, round(e.len / 1.5));
    for (let f = 0; f < 13; f++) { const y = low + f * storey; for (let k = 0; k < (e.len > 8 ? 3 : 1); k++) { const c = e.len > 8 ? 3 : 1, lit = rnd() < .12; quad(e, e.len * k / c, e.len * (k + 1) / c, y, y + storey, .22, blue, lit ? GLOW : GLASS); } fin(b, e, 0, e.len, y - .09, y + .09, .22, .3, line); }
    for (let k = 0; k <= m; k++) fin(d, e, max(0, e.len * k / m - .04), min(e.len, e.len * k / m + .04), low, H, .22, .3, line); e.bar(b, 0, e.len, H - .1, H + .9, -.2, .32, 0x4d5a62); e.bar(b, 0, e.len, low - .35, low, 0, .32, 0x4d5a62);
  }
  for (let f = 0; f < 13; f++) { const y = low + f * storey; lathe(b, x, z, [[4.2, y + .09], [4.2, y + storey - .09]], blue, { sides: 16, bucket: GLASS }); lathe(b, x, z, [[4.26, y - .09], [4.26, y + .09]], line, { sides: 16 }); }
  lathe(b, x, z, [[4.05, H - 2.4], [5.5, H - .9], [5.7, H + .5], [4.3, H + 1.3], [.01, H + 1.4]], 0x33393f, { sides: 20 }); lathe(b, x, z, [[4.14, H - 3.4], [4.14, H - 2.4]], 0xb8bfc2, { sides: 20 }); }

// ---- Red periscope on the square before the glass department store ------------------------------------------------------------------------------------------
{
  const [x, z] = at(PERISCOPE()), g = ground(...PERISCOPE()), red = 0xc3261f, pipe = (dx, dz, h, r, look) => { const p = [x + dx, z + dz], q = [cos(look), sin(look)]; lathe(b, ...p, [[r * 1.45, g - .2], [r * 1.45, g + .16], [r, g + .2]], 0x9c1e19, { sides: 14, hard: true }); tube(b, [[p[0], g, p[1]], [p[0], g + h - .75, p[1]], ...[.25, .5, .75, 1].map(t => [p[0] + q[0] * .6 * (1 - cos(t * PI / 2)), g + h - .75 + .6 * sin(t * PI / 2), p[1] + q[1] * .6 * (1 - cos(t * PI / 2))]), [p[0] + q[0] * .95, g + h - .15, p[1] + q[1] * .95]], r, red, { sides: 12 });
    const m = [p[0] + q[0] * .95, g + h - .15, p[1] + q[1] * .95], t = [-q[1], q[0]]; for (let k = 0; k < 12; k++) { const f = (i, rr) => [m[0] + t[0] * rr * cos(i * PI / 6), m[1] + rr * sin(i * PI / 6), m[2] + t[1] * rr * cos(i * PI / 6)]; b.pushTri(GLASS, m, f(k, r * .86), f(k + 1, r * .86), 0x8fa5ad, [q[0], 0, q[1]]); b.pushQuad(0, f(k, r * .86), f(k, r * 1.12), f(k + 1, r * 1.12), f(k + 1, r * .86), 0x9c1e19, [q[0], 0, q[1]]); }
    coll.push({ pts: Array.from({ length: 6 }, (_, i) => [p[0] + r * 1.4 * cos(i * PI / 3), p[1] + r * 1.4 * sin(i * PI / 3)]), h: g + h }); };
  pipe(0, 0, 3.6, .34, .6); pipe(.95, .5, 2.5, .27, PI * .85);
}
function PERISCOPE() { return [-3640.5, 1056.5]; }

// ---- write --------------------------------------------------------------------------------------------------------------------------------------
const r2 = q => +q.toFixed(2);
export const definition = () => ({
  id: ID, name: NAME, gu: '서대문구', inline: true, keepShopFronts: true, lat: +(37.5665 - Z / 110950).toFixed(8), lon: +(126.978 + X / 88237.38064104556).toFixed(8), h: 60, r: 262, near: 900, parts: PARTS, pre: 250, ev: 400,
  approxDims: true, approxFacade: true, emissiveNight: 1, glb: `models/heroes/${ID}.glb`, ry: 0, far: true, coll: coll.map(({ pts, h }) => ({ pts: pts.map(p => p.map(r2)), h: r2(h) })),
});
if (process.argv[1]?.endsWith('gen-yonsei-ro.mjs')) {
  const file = `public/models/heroes/${ID}.glb`, old = existsSync(file) && readFileSync(file), write = process.argv.includes('--write');
  if (write) for (const [tile, rows] of Object.entries(JSON.parse(readFileSync('data/sinchon/outlines.json')).hidden)) hideParcels(tile, rows, false);
  const stats = await exportLeveled(L, ID); stats.drawCalls = await joinLights(ID); const made = readFileSync(file); stats.bytes = made.length;
  if (CHECK) { if (old) writeFileSync(file, old); if (!old || !made.equals(old)) { console.error('rebuild: node scripts/sinchon/gen-yonsei-ro.mjs --write'); process.exitCode = 1; } }
  console.log(JSON.stringify(stats));
  if (write) {
    const put = (f, change) => { const p = 'public/data/' + f, t = readFileSync(p, 'utf8'), j = JSON.parse(t); change(j); writeFileSync(p, JSON.stringify(j, (_, q) => Object.is(q, -0) ? '__NEG_ZERO__' : q, t.startsWith('{\n') ? 2 : undefined).replaceAll('"__NEG_ZERO__"', '-0') + (t.endsWith('\n') ? '\n' : '')); };
    put('landmarks-meta.json', j => { const i = j.meta.findIndex(m => m.id === ID); j.meta[i < 0 ? j.meta.length : i] = definition(); j.farShapes[ID] = far.map(f => f.map((q, k) => typeof q === 'number' && k < 8 ? r2(q) : q)); j.skyline.walls[ID] = finish; });
    put('world-static.json', j => { j.landmarkDemY[ID] = r2(Y); });
    const en = 'public/i18n/en.json', t = readFileSync(en, 'utf8'); if (!JSON.parse(t)[NAME]) writeFileSync(en, t.trimEnd().slice(0, -1).trimEnd() + `,\n  ${JSON.stringify(NAME)}: ${JSON.stringify(TITLE)}\n}\n`);
    writeFileSync(`contributions/assets/${ID}.json`, JSON.stringify({
      id: ID, kind: 'landmark', name: `${TITLE} (${NAME})`, files: [`models/heroes/${ID}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true,
      origin: [+(126.978 + X / 88237.38064104556).toFixed(7), +(37.5665 - Z / 110950).toFixed(7)],
      notes: 'Original procedural model by scripts/sinchon/gen-yonsei-ro.mjs. Changcheon Church, the culture centre in Changcheon park, the corner building across from the church, the ring on the glass cylinder at Sinchon rotary and the red periscope, Seodaemun-gu, Seoul, on the outlines of the game map. Shapes, materials and colours follow photographs and a road view of June 2026, looked at and not copied. Heights of the towers and spires, depths, sizes of members, the backs and the place of the fence and the periscope are estimates. No names, logos or tenant signs.',
    }, null, 2) + '\n');
  }
}
