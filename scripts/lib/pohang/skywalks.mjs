// Three sea walks. y = 0 is the sea surface near the model origin.
// Igari anchor deck, published: anchor plan, 102 m long, 10 m high, points toward Dokdo.
//   Estimated: arm and stock sizes, piles, railing, the red light-tower ornament and ship wheel.
// Samsa sea walk: 233 m and a boomerang plan are the usual figures, not confirmed at a source here.
//   Estimated: exact curve, deck height, piles, railing, lookout size.
// Deunggisan skywalk, published: 135 m long, 20 m high, 57 m of it glass floor, about 2 m wide,
//   Estimated: the Seonmyo figure at the end, pier forms, girder, stair tower, figure outline.
import { tube, lathe, surface, addBox, addPolyFrustum, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { createLeveled, add, unit, spline, resample, sweep, offset, fence, beam, post, rbox, lerp } from './common.mjs';

const STEEL = 0xbfc4c5, WOOD = 0x97826c, PLANK = 0x756150;
/** Deck strip with fascia, girders below, plank joints and small lights at the edge. */
function walk(L, line, w, { deck = WOOD, joint = PLANK, fascia = STEEL, glass = null, girder = .5, fenceOpt = {}, rails = true, lights = 2 } = {}) {
  const { b, d } = L, left = offset(line, w), right = offset(line, -w), dl = offset(line, w - .12), dr = offset(line, -w + .12);
  for (let i = 0; i + 1 < line.length; i++) {
    const g = glass?.(i);
    b.pushQuad(g ? GLASS : 0, dr[i], dr[i + 1], dl[i + 1], dl[i], g ? 0x9fc3cc : deck, [0, 1, 0]);
    // Underside, a hand below the boards.
    const u = p => add(p, [0, -.14, 0]);
    if (!g) b.pushQuad(0, u(dr[i]), u(dl[i]), u(dl[i + 1]), u(dr[i + 1]), 0x7b7f80, [0, -1, 0]);
    const k = Math.max(1, Math.round(Math.hypot(...add(line[i + 1], line[i], -1)) / (g ? 1.25 : .6)));
    for (let j = 0; j < k; j++) {
      const at = (q, t) => q[i].map((v, m) => lerp(v, q[i + 1][m], t)), t = j / k, e = g ? .035 : .012, s = e / Math.hypot(...add(line[i + 1], line[i], -1));
      const up = [0, .012, 0];
      d.pushQuad(0, add(at(dr, t), up), add(at(dr, t + s * 2), up), add(at(dl, t + s * 2), up), add(at(dl, t), up), g ? STEEL : joint, [0, 1, 0]);
    }
    if (g) d.pushQuad(0, add(offsetAt(line, i, .04), [0, .012, 0]), add(offsetAt(line, i, -.04), [0, .012, 0]), add(offsetAt(line, i + 1, -.04), [0, .012, 0]), add(offsetAt(line, i + 1, .04), [0, .012, 0]), STEEL, [0, 1, 0]);
  }
  for (const [k, o] of [[1, left], [-1, right]]) {
    sweep(b, offset(line, k * (w - .06)), [[-.06, .1], [.06, .1], [.06, -.34], [-.06, -.34]], fascia);
    sweep(b, offset(line, k * w * .55), [[-.11, -.14], [.11, -.14], [.11, -.14 - girder], [-.11, -.14 - girder]], 0xa4a9aa);
    if (rails) fence(b, d, offset(line, k * (w - .06), .1), { hex: STEEL, wires: 4, h: 1.15, ...fenceOpt });
    // Light line on the inner face of the curb.
    if (lights) { const q = offset(line, k * (w - .125)); for (let i = 0; i + 1 < q.length; i++) b.pushQuad(GLOW, add(q[i], [0, .04, 0]), add(q[i], [0, .08, 0]), add(q[i + 1], [0, .08, 0]), add(q[i + 1], [0, .04, 0]), 0xffe6b8); }
  }
}
function offsetAt(line, i, o) { return offset(line, o)[i]; }
/** Pile bent across the walk: two or one round piles, cap beam, brace. */
function bent(L, line, i, w, low, { r = .28, hex = 0xb9bdbd, drop = .64, two = true, brace = true, foot = null } = {}) {
  const { b } = L, a = offsetAt(line, i, w), c = offsetAt(line, i, -w), y = line[i][1] - drop;
  beam(b, [...a.slice(0, 1), y, a[2]], [c[0], y, c[2]], .24, .42, 0xaaaead);
  for (const p of two ? [add(a, add(c, a, -1), .16), add(c, add(a, c, -1), .16)] : [line[i]]) {
    lathe(b, p[0], p[2], [[r, low], [r, y - .42]], hex, { sides: 10 });
    lathe(b, p[0], p[2], [[r + .22, low], [r + .22, foot ?? .9], [r, (foot ?? .9) + .12]], 0x9d9b93, { sides: 10 }); (L.coll ??= []).push([p[0], p[2], r + .2, y]);
  }
  if (two && brace && y > 4) { const p = add(a, add(c, a, -1), .16), q = add(c, add(a, c, -1), .16); for (const [s, t] of [[p, q], [q, p]]) tube(L.b, [[s[0], 1.8, s[2]], [t[0], y - .7, t[2]]], .06, hex, { sides: 4 }); }
}

function igari() {
  const L = createLeveled({ emissive: [1, .84, .56] }), { b, d } = L, Y = 10;
  // Anchor frame: s runs seaward toward Dokdo (62 degrees east of north), t to the right.
  const D = [.885, -.466], T = [.466, .885], P = (s, t, y = Y) => [D[0] * s + T[0] * t, y, D[1] * s + T[1] * t];
  const W = 1.6;
  // Shank from the bluff to the crown.
  const shank = resample([P(-51, 0), P(37.7, 0, Y - .01)], 2.95).points;
  const gap = (s, t, r) => { const p = P(s, t); return [p[0], p[2], r]; };
  walk(L, shank, W, { fenceOpt: { gaps: [gap(-27, 0, 2.1)] } });
  // Stock: the short bar across the shank near the shore, with round ends.
  for (const k of [-1, 1]) {
    const line = resample([P(-27, k * (W + .02)), P(-27, k * 10.4)], 2.8).points; walk(L, line, 1.3, { lights: 3 });
    disc(L, P(-27, k * 12), 2.1, { open: k > 0 ? angle(P(-27, 0), P(-27, 12)) : angle(P(-27, 0), P(-27, -12)), gap: 1.35 });
    bent(L, line, line.length - 1, 1.1, -4, { r: .24 });
  }
  // Arms: a deep curve with its lowest point (the crown) at sea and tips turning back to land.
  const arm = spline([[13, -26], [22.5, -23.5], [31.5, -17.5], [37.5, -9.5], [39.4, 0], [37.5, 9.5], [31.5, 17.5], [22.5, 23.5], [13, 26]], 3).map(([s, t]) => P(s, t));
  walk(L, arm, 1.9, { fenceOpt: { gaps: [gap(37.4, 0, 1.6), gap(41.3, 0, 2.6)] } });
  // Flukes: pointed decks on the tips.
  for (const k of [-1, 1]) {
    const pts = [[14.5, 21.4], [13.6, 30.5], [3.2, 24.6]].map(([s, t]) => P(s, t * k, Y - .015));
    slabbed(L, pts, WOOD, STEEL);
    const rail = [[13.1, 24.2], [14.4, 21.7], [3.5, 24.6], [13.5, 30.1], [13.1, 27.8]].slice(1, 5).map(([s, t]) => P(s, t * k, Y + .08));
    fence(b, d, rail.flatMap((p, i) => i + 1 < rail.length ? [0, 1 / 3, 2 / 3].map(t => p.map((v, m) => lerp(v, rail[i + 1][m], t))) : [p]), { hex: STEEL, wires: 4, h: 1.15 });
    bent(L, arm, k < 0 ? 1 : arm.length - 2, 1.5, -4);
    lathe(b, P(8.5, 25 * k)[0], P(8.5, 25 * k)[2], [[.28, -4], [.28, Y - .5]], 0xb9bdbd, { sides: 10 });
  }
  // Crown lookout at the far end, with the point of the anchor toward Dokdo.
  const crown = [[40.9, -6], [51, 0], [40.9, 6], [40.6, 0]].map(([s, t]) => P(s, t, Y - .015));
  slabbed(L, [crown[0], crown[1], crown[2], P(41.3, 0, Y - .015)], WOOD, STEEL);
  fence(b, d, [[41, -5.7], [44.3, -3.8], [47.6, -1.9], [50.7, 0], [47.6, 1.9], [44.3, 3.8], [41, 5.7]].map(([s, t]) => P(s, t, Y + .08)), { hex: STEEL, wires: 4, h: 1.15 });
  lathe(b, P(45, 0)[0], P(45, 0)[2], [[.34, -4], [.34, Y - .5]], 0xb9bdbd, { sides: 10 });
  for (const i of [3, 7, 11, 15, 19, 23, 27]) bent(L, shank, i, W - .1, i < 9 ? -1 : -4, { foot: i < 9 ? 3 : .9 });
  for (const i of [6, 10, 14, 18]) bent(L, arm, i, 1.6, -4);
  // Red and white light-tower ornament where the shank meets the arms.
  const [cx, , cz] = P(45, 0); lathe(b, cx, cz, [[1, Y], [1, Y + .3], [.86, Y + .32]], 0xcfcdc6, { sides: 20 });
  lathe(b, cx, cz, [[.85, Y + .3], [.7, Y + 2]], 0xb83a2e, { sides: 20 }); lathe(b, cx, cz, [[.7, Y + 2], [.62, Y + 3]], 0xdad8d1, { sides: 20 }); lathe(b, cx, cz, [[.62, Y + 3], [.56, Y + 3.9], [.9, Y + 4.1], [.9, Y + 4.25], [.4, Y + 4.26]], 0xb83a2e, { sides: 20 });
  lathe(b, cx, cz, [[.4, Y + 4.25], [.4, Y + 5]], 0xffe2a8, { sides: 12, bucket: GLOW }); lathe(b, cx, cz, [[.4, Y + 5], [.55, Y + 5.02], [.3, Y + 5.4], [.02, Y + 5.6]], 0xb83a2e, { sides: 16 });
  // Ship wheel on a stand at the stock crossing.
  const c = P(-23, 0, Y + 1.35); post(b, P(-23, 0), 1.35, .09, 0x6d5136);
  const wheel = (r, a) => add(c, [T[0] * Math.cos(a) * r, Math.sin(a) * r, T[1] * Math.cos(a) * r]);
  for (const r of [.62, .4]) tube(r > .5 ? b : d, Array.from({ length: 16 }, (_, i) => wheel(r, i / 8 * Math.PI)), .04, 0x7a5a3a, { sides: 5, closed: true });
  for (let i = 0; i < 8; i++) tube(b, [c, wheel(.82, i / 4 * Math.PI)], .025, 0x7a5a3a, { sides: 4 });
  // Abutment and ramp on the bluff.
  const q = P(-51, 0); rbox(b, ...[P(-53, 0)[0], P(-53, 0)[2]], Math.atan2(D[1], D[0]), 5.4, 4.2, Y - 7, Y - .02, 0xa9a69e);
  for (const k of [-1, 1]) fence(b, d, [P(-55.6, k * 1.9, Y), P(-53.3, k * 1.9, Y), P(-51, k * 1.6, Y)], { hex: STEEL, wires: 4 });
  return L;
}
const angle = (a, c) => Math.atan2(c[2] - a[2], c[0] - a[0]);
/** Thick polygon deck. */
function slabbed(L, ring, hex, side, bucket = 0) {
  const { b } = L, r2 = ring.map(p => [p[0], p[2]]), y = ring[0][1];
  slab(b, r2, y, hex, { bucket }); slab(b, r2, y - .4, 0x7b7f80, { down: true });
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; b.pushQuad(0, [p[0], y - .4, p[2]], [p[0], y + .06, p[2]], [q[0], y + .06, q[2]], [q[0], y - .4, q[2]], side); });
}
/** Round lookout. open: direction (from the walk) whose near side has no railing, gap in metres. */
function disc(L, c, r, { open = null, gap = 1.2, hex = WOOD, n = 28, wires = 4, fascia = STEEL } = {}) {
  const { b, d } = L, ring = Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 2 * Math.PI) * r, c[1] - .015, c[2] + Math.sin(i / n * 2 * Math.PI) * r]);
  slabbed(L, ring, hex, fascia);
  const half = open === null ? 0 : Math.asin(Math.min(1, gap / r)), a0 = (open ?? 0) + Math.PI + half, span = 2 * Math.PI - 2 * half, m = Math.max(8, Math.round(span * r / 1.4));
  fence(b, d, Array.from({ length: m + 1 }, (_, i) => { const a = a0 + span * i / m; return [c[0] + Math.cos(a) * (r - .08), c[1] + .05, c[2] + Math.sin(a) * (r - .08)]; }), { hex: STEEL, wires, h: 1.15 });
}

function samsa() {
  const L = createLeveled({ emissive: [1, .84, .56] }), { b, d } = L, Y = 4.2;
  // Boomerang: out from the north shore, a rounded elbow at sea, back to the south shore.
  const ctrl = [[5, -72], [28, -53], [47, -29], [60, 0], [54, 22], [30, 33], [0, 43], [-28, 53], [-56, 60]];
  const mid = 4;
  let { points, len } = resample(spline(ctrl.map(([x, z]) => [x, Y, z]), 8), 2.9);
  const n = points.length; points = points.map((p, i) => [p[0], Y - .9 * Math.max(0, 1 - Math.min(i, n - 1 - i) / 5), p[2]]);
  L.note = `walk ${len.toFixed(1)} m`;
  let elbow = 0; points.forEach((p, i) => { if (Math.hypot(p[0] - ctrl[mid][0] - 3, p[2] - ctrl[mid][1] + 7) < Math.hypot(points[elbow][0] - ctrl[mid][0] - 3, points[elbow][2] - ctrl[mid][1] + 7)) elbow = i; });
  const outer = i => { const e = points[i], s = unit(add(offsetAt(points, i, -1), e, -1)); return s[0] > 0 ? s : s.map(v => -v); };
  const bays = [Math.round(n * .22), Math.round(n * .78)];
  const gaps = [[elbow, 1.45], ...bays.map(i => [i, 2.5])].map(([i, r]) => { const q = add(points[i], outer(i), 1.32); return [q[0], q[2], r]; });
  walk(L, points, 1.35, { deck: 0x9a8670, lights: 3, fascia: 0x7f9aa6, fenceOpt: { gaps } });
  // Round lookout outside the elbow with a glass floor ring and a bench.
  const e = points[elbow], out = outer(elbow), c = add(e, out, 5);
  disc(L, [c[0], Y, c[2]], 4, { open: Math.atan2(out[2], out[0]), gap: 1.5, hex: 0x9a8670, fascia: 0x7f9aa6 });
  beam(b, [...add([e[0], Y - .02, e[2]], out, 1.2)], [...add([e[0], Y - .02, e[2]], out, 2.2)], 1.45, .2, 0x9a8670);
  lathe(b, c[0], c[2], [[2.1, Y + .001], [.9, Y + .001]], 0x9fc3cc, { sides: 24, bucket: GLASS });
  for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, u = [Math.cos(a), Math.sin(a)]; d.pushQuad(0, [c[0] + u[0] * .9 - u[1] * .03, Y + .012, c[2] + u[1] * .9 + u[0] * .03], [c[0] + u[0] * 2.1 - u[1] * .03, Y + .012, c[2] + u[1] * 2.1 + u[0] * .03], [c[0] + u[0] * 2.1 + u[1] * .03, Y + .012, c[2] + u[1] * 2.1 - u[0] * .03], [c[0] + u[0] * .9 + u[1] * .03, Y + .012, c[2] + u[1] * .9 - u[0] * .03], STEEL, [0, 1, 0]); }
  for (const [x, z] of [[1.9, 1.9], [-1.9, 1.9], [1.9, -1.9], [-1.9, -1.9]]) lathe(b, c[0] + x, c[2] + z, [[.3, -4], [.3, Y - .4]], 0xa9aca9, { sides: 10 });
  // Square lookout bays halfway along each arm.
  for (const i of bays) {
    const p = points[i], h = unit(add(points[i + 1], points[i - 1], -1)), s = outer(i), at = (u, v, y = Y) => { const q = add(add(p, h, u), s, v); return [q[0], y, q[2]]; };
    beam(b, at(0, 1.36, Y - .02), at(0, 3.6, Y - .02), 2.6, .34, 0x9a8670);
    fence(b, d, [at(-2.5, 1.4), at(-2.5, 3.5), at(-.85, 3.5), at(.85, 3.5), at(2.5, 3.5), at(2.5, 1.4)], { hex: STEEL, wires: 4, h: 1.15 });
    rbox(b, ...[at(0, 2.9)[0], at(0, 2.9)[2]], Math.atan2(h[2], h[0]), 2.4, .42, Y + .36, Y + .44, PLANK);
    for (const u of [-.95, .95]) rbox(b, ...[at(u, 2.9)[0], at(u, 2.9)[2]], Math.atan2(h[2], h[0]), .1, .36, Y, Y + .36, 0x6d7274);
    lathe(b, at(0, 3)[0], at(0, 3)[2], [[.26, -4], [.26, Y - .36]], 0xa9aca9, { sides: 10 });
  }
  for (let i = 2; i < n - 1; i += 4) bent(L, points, i, 1.2, -4, { r: .24, foot: 1.1 });
  // Shore landings.
  for (const [i, j] of [[0, 1], [n - 1, n - 2]]) { const h = unit(add(points[i], points[j], -1)), y = points[i][1]; beam(b, add(points[i], [0, -.02, 0]), add(add(points[i], [0, -.02, 0]), h, 5), 1.7, y + 2, 0xa9a69e); for (const k of [-1.5, 1.5]) { const s = [-h[2] * k, 0, h[0] * k]; post(b, add(points[i], add(h.map(v => v * 4.8), s)), 1.5, .16, 0x6a8794); } }
  return L;
}

function deunggi() {
  const L = createLeveled({ emissive: [.75, .88, 1] }), { b, d } = L, Y = 20, WH = 0xd2d3cf;
  L.coll = [];
  // Straight east south east over the coast road, slight bend toward the end.
  const ctrl = [[-66, 12], [-40, 9], [-10, 4], [22, -3], [50, -11], [66, -16.5]];
  const { points, len } = resample(spline(ctrl.map(([x, z]) => [x, Y, z]), 6), 2.6), n = points.length;
  const g0 = Math.round((1 - 57 / 135) * len / 2.6);
  L.note = `walk ${len.toFixed(1)} m`;
  walk(L, points, 1.25, { deck: 0x9b8a74, fascia: WH, girder: .28, glass: i => i >= g0, fenceOpt: { wires: 5, h: 1.25 } });
  // Slender box truss below: two chords and zigzag web that thin toward the tip.
  const low = points.map((p, i) => [p[0], Y - .5 - 1.75 * Math.sin(Math.PI * Math.min(1, .1 + i / (n - 1) * .84)), p[2]]);
  tube(b, low, .16, WH, { sides: 6 });
  for (let i = 0; i + 1 < n; i++) for (const k of [-1, 1]) tube(i % 2 ? b : b, i % 2 ? [low[i], offsetAt(points, i + 1, k * .7).map((v, m) => m === 1 ? v - .42 : v)] : [offsetAt(points, i, k * .7).map((v, m) => m === 1 ? v - .42 : v), low[i + 1]], .055, WH, { sides: 4 });
  // Piers: tapering concrete shafts with a steel V head, clear of the coast road.
  for (const [i, r] of [[3, 1], [15, 1.1], [28, 1.2], [41, 1.2]]) {
    const p = low[i], h = unit(add(points[i + 1], points[i - 1], -1));
    lathe(b, p[0], p[2], [[r * 1.9, -5], [r * 1.9, i < 20 ? 3.4 : 1.6], [r * 1.05, i < 20 ? 3.9 : 2.1], [r * .72, Y - 6.6], [r * .95, Y - 6.2], [r * .95, Y - 5.9], [.02, Y - 5.88]], 0xb7b5ad, { sides: 18 });
    L.coll.push([p[0], p[2], r * 1.7, Y - 6]);
    for (const k of [-1, 1]) for (const s of [-1, 1]) { const q = Math.max(0, Math.min(n - 1, i + k)); tube(b, [add([p[0], Y - 6, p[2]], h, k * .35), offsetAt(points, q, s * .7).map((v, m) => m === 1 ? v - .5 : v)], t => lerp(.2, .13, t), WH, { sides: 8 }); }
  }
  // End lookout with glass floor and the Seonmyo figure riding a wave shaped dragon.
  const e = points[n - 1], dir = unit(add(e, points[n - 2], -1)), c = add(e, dir, 3.2);
  disc(L, [c[0], Y, c[2]], 3.5, { open: Math.atan2(dir[2], dir[0]), gap: 1.25, hex: 0x9b8a74, fascia: WH, wires: 5 });
  figure(L, add(c, [0, 0, 0]));
  // Stair tower at the land end, up from the knoll, with landings.
  const s = points[0], back = unit(add(points[0], points[1], -1)), lat = [-back[2], 0, back[0]], ground = 12.2;
  const at = (u, v, y) => { const q = add(add(s, back, u), lat, v); return [q[0], y, q[2]]; };
  beam(b, at(0, 0, Y - .02), at(2.4, 0, Y - .02), 2.6, .25, 0x9b8a74);
  const F = 4, rise = (Y - ground) / F, m = 15;
  for (let f = 0; f < F; f++) {
    const y1 = Y - f * rise, u0 = f % 2 ? 7 : 2.4, sg = f % 2 ? -1 : 1, v = f % 2 ? 1.3 : -1.3;
    for (let k = 0; k < m; k++) beam(b, at(u0 + sg * k * 4.6 / m, v, y1 - (k + 1) * rise / m), at(u0 + sg * (k + 1) * 4.6 / m, v, y1 - (k + 1) * rise / m), 1.15, .06, 0x969b9b, 0, { ends: false });
    for (const o of [-1.15, 1.15]) {
      beam(b, at(u0, v + o, y1), at(u0 + sg * 4.6, v + o, y1), .001, .001, WH);
      b.pushQuad(0, at(u0, v + o, y1 - .3), at(u0, v + o, y1 + .02), at(u0 + sg * 4.6, v + o, y1 - rise + .02), at(u0 + sg * 4.6, v + o, y1 - rise - .3), WH);
      tube(b, [at(u0, v + o, y1 + 1.1), at(u0 + sg * 4.6, v + o, y1 - rise + 1.1)], .035, STEEL, { sides: 4 });
      for (let k = 0; k <= 4; k++) post(d, at(u0 + sg * 4.6 * k / 4, v + o, y1 - rise * k / 4), 1.1, .022, STEEL);
    }
    if (f < F - 1) { const u = f % 2 ? 0 : 7; beam(b, at(u, 0, y1 - rise), at(u + 2.4, 0, y1 - rise), 2.6, .2, 0x969b9b); const x = f % 2 ? .05 : 2.35; fence(b, d, [at(u + x, -2.55, y1 - rise), at(u + x, 0, y1 - rise), at(u + x, 2.55, y1 - rise)], { hex: STEEL, wires: 4 }); }
  }
  for (const [u, v] of [[.1, -2.5], [.1, 2.5], [2.4, -2.5], [2.4, 2.5], [7, -2.5], [7, 2.5], [9.3, -2.5], [9.3, 2.5]]) { const q = at(u, v, 0); addBox(b, q[0] - .13, q[0] + .13, ground - 5, u < 3 ? Y - .2 : Y - rise - .1, q[2] - .13, q[2] + .13, WH); }
  fence(b, d, [at(0, -2.5, Y), at(1.2, -2.5, Y), at(2.4, -2.5, Y)], { hex: STEEL }); fence(b, d, [at(0, 2.5, Y), at(1.2, 2.5, Y), at(2.4, 2.5, Y), at(2.4, 1.2, Y), at(2.4, 0, Y)], { hex: STEEL });
  for (const v of [-1, 1]) fence(b, d, [at(0, v * 1.3, Y), at(0, v * 2.5, Y)], { hex: STEEL });
  return L;
}
/** Bronze woman in a flowing robe standing in the coil of a dragon. */
function figure(L, c) {
  const { b, d } = L, BR = 0x8c8a78, S = 1.15, P = (x, y, z) => [c[0] + x * S, c[1] + y * S, c[2] + z * S];
  lathe(b, c[0], c[2], [[1.5, c[1]], [1.5, c[1] + .35], [1.35, c[1] + .4], [.02, c[1] + .41]], 0x6f716d, { sides: 24 });
  const coil = Array.from({ length: 44 }, (_, i) => { const t = i / 43, a = t * Math.PI * 3.6; return P(Math.cos(a) * lerp(1.05, .5, t), .5 + t * 1.55 + Math.sin(t * 12) * .06, Math.sin(a) * lerp(1.05, .5, t)); });
  tube(b, coil, t => .05 + .2 * Math.sin(Math.PI * Math.min(1, t * .75 + .2)), 0x7d8c80, { sides: 8 });
  coil.forEach((p, i) => { if (i % 3 === 1 && i < 42) { const o = unit([p[0] - c[0], 0, p[2] - c[2]]); d.pushTri(0, add(add(p, o, .1), [0, .16, 0]), add(add(p, o, .16), [0, .42, 0]), add(add(coil[i + 1], o, .1), [0, .16, 0]), 0xa29a72); } });
  // Dragon head looking out to sea.
  const h = coil.at(-1), f = P(1.05, 2.45, -.25);
  tube(b, [h, add(h, add(f, h, -1), .5), f, add(f, [.32, -.08, -.08])], t => [.2, .22, .2, .07][Math.round(t * 3)], 0x7d8c80, { sides: 8 });
  for (const s of [-1, 1]) tube(d, [add(f, [-.05, .14, s * .1]), add(f, [-.4, .42, s * .2])], t => lerp(.045, .01, t), 0xa29a72, { sides: 5 });
  // Robe, sash, shoulders, head with a bun.
  surface(b, (u, v) => { const a = -u * Math.PI * 2, r = [.62, .5, .38, .27, .22, .3, .29, .1][Math.min(7, Math.round(v * 7))] * (1 + .1 * (1 - v) * Math.sin(a * 7)); return P(Math.cos(a) * r * .95, .35 + v * 2.55, Math.sin(a) * r * .8); }, 28, 7, BR);
  surface(b, (u, v) => { const a = -u * Math.PI * 2, e = (v - .5) * Math.PI * .99; return P(Math.cos(a) * Math.cos(e) * .15, 3.08 + Math.sin(e) * .2, Math.sin(a) * Math.cos(e) * .16); }, 12, 8, BR);
  surface(b, (u, v) => { const a = -u * Math.PI * 2, e = (v - .5) * Math.PI * .99; return P(-.08 + Math.cos(a) * Math.cos(e) * .1, 3.3 + Math.sin(e) * .1, Math.sin(a) * Math.cos(e) * .1); }, 10, 6, 0x6d6b5c);
  for (const s of [-1, 1]) tube(b, [P(0, 2.7, s * .25), P(.22, 2.4, s * .42), P(.6, 2.55 + s * .12, s * .3)], t => lerp(.1, .05, t), BR, { sides: 6 });
  // Scarf streaming back.
  const sc = i => P(-.15 - i * .16, 2.65 + Math.sin(i * .9) * .13 + i * .05, Math.sin(i * .7) * .16);
  for (let i = 0; i < 8; i++) b.pushQuad(0, sc(i), add(sc(i), [0, .26, 0]), add(sc(i + 1), [0, .24, 0]), sc(i + 1), 0x9c9a86);
}
export const build = id => ({ 'sky-pohang-igari-anchor': igari, 'sky-yeongdeok-samsa-walk': samsa, 'sky-uljin-deunggisan': deunggi })[id]();
