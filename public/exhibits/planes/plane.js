// An aircraft on its wheels from a row of types.js: skin over rings, lifting surfaces, engines, undercarriage, canopy, windows; big transports have a cabin
// one can step into. Nose towards +z, y = 0 on the ground.
import { body, disc, skin, stair, wheel, wing } from '../forms.js';
import { TYPES } from './types.js';

const { PI, abs, cos, sin } = Math;
const GLASS = [.13, .19, .24], TYRE = [.09, .09, .10], STEEL = [.60, .62, .64], DARK = [.10, .11, .12], PROP = [.16, .16, .17], TIP = [.82, .66, .16], LINING = [.72, .73, .70], CARPET = [.34, .36, .38], SEAT = [.28, .35, .44], PAD = [.58, .57, .54];

/** Lifting surface on both sides: rows [share of the half span, height, z behind the nose, chord, thickness] */
function pair(S, rows, half, nose, col) { for (const s of [-1, 1]) wing(S, rows.map(([k, y, z, c, t]) => [s * k * half, y, nose - z, c, t]), col); }
function propeller(S, x, y, z, r, n, turn) {
  body(S, [[z, y, .22, .22], [z + .25, y, .19, .19], [z + .5, y, .02, .02]], STEEL, { n: 10, x });
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * 2 * PI, c = cos(a), e = sin(a), p = (q, w, d) => [x + c * q - e * w, y + e * q + c * w, z + .16 + d];
    for (const [q0, q1, w0, w1, col] of [[.15, r * .5, .09, .17, PROP], [r * .5, r * .9, .17, .12, PROP], [r * .9, r, .12, .06, TIP]]) { const f = [p(q0, -w0, .05), p(q0, w0, -.05), p(q1, w1, -.03), p(q1, -w1, .03)]; S.quad(...f, col); S.quad(...f.reverse(), col); }
  }
}
/** Leg with one or two wheels and a door */
function leg(S, x, z, r, w, top, twin, col) {
  S.bar([x, r, z], [x, top, z - .05], .07 + r * .06, .08 + r * .08, 7, STEEL);
  if (twin > 1) { for (const s of [-1, 1]) wheel(S, x + s * w * .75, r, z, r, w, TYRE, STEEL, 14); S.bar([x - w, r, z], [x + w, r, z], .06, .06, 6, STEEL); } else { wheel(S, x + .14, r, z, r, w, TYRE, STEEL, 14); S.bar([x, r, z], [x + .14, r, z], .05, .05, 6, STEEL); }
  S.slab([[x - w * 2 - .3, z - r - .3], [x + w * 2 + .3, z - r - .3], [x + w * 2 + .3, z + r + .3], [x - w * 2 - .3, z + r + .3]], -1.6, 0, PAD); // the ground may fall away under a wheel
  S.box(x - w * .9 - .1, r * 1.3, z, .04, top - r * 1.3, r * 1.7, col, { bottom: true });
}

export function* plane(S, { model, length, span }) {
  const T = TYPES[model], nose = length / 2, half = span / 2, C = T.cabin, { trim = T.skin } = T;
  const rings = T.body.map(([z, y, rx, ry = rx, p = 2]) => [nose - z, y, rx, ry, p]).reverse(); // from the tail forwards
  const cut = C ? [nose - C.door[1], nose - C.door[0]] : null;
  const SIDES = T.jet || T.nosed ? 14 : 20; // corners of a ring
  if (C) for (const z of cut) if (!rings.some(r => abs(r[0] - z) < .01)) { const i = rings.findIndex(r => r[0] > z), [a, b] = [rings[i - 1], rings[i]], k = (z - a[0]) / (b[0] - a[0]); rings.splice(i, 0, a.map((v, e) => v + (b[e] - v) * k)); }
  const open = i => C && abs(rings[i][0] - cut[0]) < .01;
  const door = j => { const a = (j + .5) / SIDES * 2 * PI + PI / SIDES; return cos(a) > .75 && sin(a) > -.7 && sin(a) < .62; };
  const paint = (i, j) => { const up = sin((j + 1) / SIDES * 2 * PI); return open(i) && door(j) ? null : T.stripe && abs(up - .16) < .17 ? T.stripe : up > .3 ? trim : T.skin; };
  body(S, rings, paint, { n: SIDES });
  yield;
  const first = rings.at(-1), last = rings[0];
  disc(S, 0, last[1], last[0], last[2], last[3], -1, T.skin, SIDES);
  if (T.mouth) { disc(S, 0, first[1], first[0] - .02, first[2] * .92, first[3] * .92, 1, DARK, SIDES); if (T.radome) body(S, [[first[0] - .5, first[1] + first[3] + .16, .34, .3], [first[0] + .1, first[1] + first[3] + .12, .28, .25], [nose, first[1] + first[3] + .02, .02, .02]], DARK, { n: 14 }); }
  if (T.nose === 'glass') for (let i = rings.length - 4; i < rings.length - 1; i++) { // glazed nose: panes between frames
    const [a, b] = [rings[i], rings[i + 1]], p = (r, u, o) => { const t = u / SIDES * 2 * PI + PI / SIDES; return [cos(t) * (r[2] + o), r[1] + sin(t) * (r[3] + o), r[0] + o]; };
    for (let j = 0; j < SIDES; j++) if (i > rings.length - 4 || j < SIDES / 2) S.quad(p(a, j + .1, .012), p(a, j + .9, .012), p(b, j + .9, .012), p(b, j + .1, .012), GLASS);
  }
  if (T.nose === 'clam') for (const s of [-1, 1]) // doors that open the whole nose
    S.bar([s * 1.99, 1.7, nose - 3.6], [s * 1.99, 7, nose - 3.6], .03, .03, 4, DARK);
  if (T.cockpit) { // windscreen band round the front of the crown
    const [z, y] = T.cockpit, i = rings.findIndex(r => r[0] > nose - z), [a, b] = [rings[i - 1], rings[i]], k = (nose - z - a[0]) / (b[0] - a[0]), rx = a[2] + (b[2] - a[2]) * k;
    for (let n = -3; n < 3; n++) { const p = (u, h) => { const t = u * .36; return [sin(t) * rx * (h ? .84 : 1.0) * 1.01, y + h * .55, nose - z - .1 - h * .42 + cos(t) * .62 - .3]; }; S.quad(p(n + .06, 0), p(n + .94, 0), p(n + .94, 1), p(n + .06, 1), GLASS); }
  }
  for (const [y, from, to, gap] of T.panes || []) for (let z = from; z < to; z += gap) for (const s of [-1, 1]) {
    if (C && s > 0 && z > C.door[0] - .5 && z < C.door[1] + .5) continue;
    const i = rings.findIndex(r => r[0] > nose - z), r = rings[i], q = rings[i - 1], k = (nose - z - q[0]) / (r[0] - q[0]), [cy, rx, ry, p] = [1, 2, 3, 4].map(e => q[e] + (r[e] - q[e]) * k), x = v => s * (rx * (1 - abs((v - cy) / ry) ** p) ** (1 / p) + .015);
    const f = [[x(y - .2), y - .2, nose - z + .17], [x(y - .2), y - .2, nose - z - .17], [x(y + .2), y + .2, nose - z - .17], [x(y + .2), y + .2, nose - z + .17]]; S.quad(...(s > 0 ? f : f.reverse()), GLASS);
  }
  yield;
  pair(S, T.wing, half, nose, trim); pair(S, T.tail, T.tailSpan / 2, nose, trim);
  wing(S, T.fin.map(([y, z, c, t]) => [0, y, nose - z, c, t]), trim, { up: true });
  yield;
  for (const s of [-1, 1]) {
    for (const [x, y, z, r, long, prop] of T.props || []) {
      body(S, [[nose - z - long, y + r * .35, .06, .06], [nose - z - long * .6, y + .1, r * .72, r * .72], [nose - z - long * .25, y, r, r], [nose - z - .15, y, r, r], [nose - z, y, r * .78, r * .78]], T.skin, { n: 14, x: s * x });
      disc(S, s * x, y, nose - z - .02, r * .78, r * .78, 1, DARK, 14); propeller(S, s * x, y, nose - z, prop, T.blades, .5 + x);
    }
    for (const [x, y, z, r, long] of T.pods || []) { body(S, [[nose - z - long, y, r * .5, r * .5], [nose - z - long * .5, y, r, r], [nose - z, y, r * .8, r * .8]], T.skin, { n: 12, x: s * x }); disc(S, s * x, y, nose - z - .02, r * .78, r * .78, 1, DARK, 12); S.box(s * x, y + r * .8, nose - z - long * .5, .14, .8, 1.6, T.skin); }
    for (const [x, y, z, rx, ry, long] of T.intakes || []) { body(S, [[nose - z - long, y, .04, ry * .7, 3], [nose - z - long * .4, y, rx * .9, ry, 3], [nose - z, y, rx, ry, 3]], T.skin, { n: 14, x: s * x }); disc(S, s * x, y, nose - z - .02, rx * .86, ry * .9, 1, DARK, 14); }
    for (const [x, y, z, r] of T.outlets || []) if (x || s > 0) { body(S, [[nose - z - .12, y, r * .92, r * .92], [nose - z + .7, y, r, r]], DARK, { n: 14, x: s * x }); disc(S, s * x, y, nose - z - .1, r * .9, r * .9, -1, [.04, .04, .04], 14); }
    for (const [k, y, z, r, long] of T.tanks || []) body(S, [[nose - z - long, y, .02, .02], [nose - z - long * .7, y, r * .8, r * .8], [nose - z - long * .35, y, r, r], [nose - z - long * .1, y, r * .6, r * .6], [nose - z, y, .02, .02]], trim, { n: 10, x: s * (k * half - r) });
    for (const [x, z, r, w, top, twin] of T.gear) if (x || s > 0) leg(S, s * x, nose - z, r, w, top, twin, T.skin);
  }
  if (T.nosed) { const [y, z, r] = T.nosed; disc(S, 0, y, nose - .36, .5, .5, 1, DARK, 16); propeller(S, 0, y, nose - z, r, T.blades, .3); }
  if (T.glass) { const g = T.glass.map(([z, y, rx, ry]) => [nose - z, y, rx, ry]).reverse(); body(S, g, GLASS, { n: 14 }); for (const [z, y, rx, ry] of g.slice(1, -1)) body(S, [[z - .03, y, rx * 1.02, ry * 1.02], [z + .03, y, rx * 1.02, ry * 1.02]], T.skin, { n: 14 }); }
  if (!C) return;
  yield;
  // cabin: lining, floor, bulkheads, rows of seats beside the aisle, steps to the door
  const [a, b] = [nose - C.to, nose - C.from], inner = rings.filter(r => r[0] > a - 2.2 && r[0] < b + 2.2).map(([z, y, rx, ry, p]) => [z, y, rx - .06, ry - .06, p]);
  const rows = inner.map(([z, y, rx, ry]) => Array.from({ length: SIDES }, (_, j) => { const t = j / SIDES * 2 * PI + PI / SIDES; return [rx * cos(t), y + ry * sin(t), z]; }));
  skin(S, rows, (i, j) => (abs(inner[i][0] - cut[0]) < .01 && door(j) ? null : LINING), { closed: true, flip: true });
  const w = z => { const i = Math.max(1, rings.findIndex(r => r[0] >= z)), [p, q] = [rings[i - 1], rings[i]], k = (z - p[0]) / (q[0] - p[0]), cy = p[1] + (q[1] - p[1]) * k, rx = p[2] + (q[2] - p[2]) * k, ry = p[3] + (q[3] - p[3]) * k; return rx * Math.sqrt(Math.max(0, 1 - ((C.floor - cy) / ry) ** 2)) - .05; };
  S.quad([w(a), C.floor, a], [-w(a), C.floor, a], [-w(cut[0]), C.floor, cut[0]], [w(cut[0]), C.floor, cut[0]], CARPET); S.quad([w(cut[0]), C.floor, cut[0]], [-w(cut[0]), C.floor, cut[0]], [-w(b), C.floor, b], [w(b), C.floor, b], CARPET);
  for (const [z, way] of [[a, 1], [b, -1]]) S.box(0, C.floor, z, 2.6, 2.35, .06, LINING, { bottom: way > 0 });
  for (let z = cut[1] + 1.1; z < b - 1; z += 1.25) for (const s of [-1, 1]) { S.box(s * .88, C.floor + .2, z, .62, .22, .5, SEAT, { bottom: true }); S.box(s * .88, C.floor + .42, z - .24, .62, .66, .12, SEAT); }
  const rise = C.floor, n = Math.ceil(rise / .19) * .25; stair(S, w((cut[0] + cut[1]) / 2) + .85, 0, (cut[0] + cut[1]) / 2 - n - .45, rise, .9, 1, STEEL);
  S.box(w(cut[0]) + .5, rise - .06, (cut[0] + cut[1]) / 2 + .05, 1.6, .06, 1.1, STEEL, { bottom: true });
}

/** Board ahead of the nose: [to port, ahead, turned from the heading] */
export const beside = ({ length }) => [2.3, length / 2 + 1.3, 0];
/** Hull, wheels and the cabin for walkers */
export function solids({ model, length, span }) {
  const T = TYPES[model], nose = length / 2, C = T.cabin, out = [], rect = (x0, x1, z0, z1, low, top, more) => out.push({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...more });
  for (const [x, z, r, w, top, twin] of T.gear) for (const s of x ? [-1, 1] : [1]) rect(s * x - w * twin * .8, s * x + w * twin * .8, nose - z - r, nose - z + r, -1, top, { in: true, see: true });
  const mid = T.body.filter((_, i) => i > 0), low = Math.min(...mid.map(([, y, rx, ry = rx]) => y - ry)), wide = Math.max(...T.body.map(r => r[2])), high = Math.max(...T.body.map(([, y, rx, ry = rx]) => y + ry));
  if (!C) { rect(-wide * .8, wide * .8, -nose * .9, nose * .93, low, high); }
  if (T.jet || T.nosed) for (const s of [-1, 1]) { const [[, y0, z0, c0], [k, y1, z1, c1]] = [T.wing[0], T.wing.at(-1)], h = span / 2 * k, p = [[0, nose - z0 - c0], [s * h, nose - z1 - c1], [s * h, nose - z1], [0, nose - z0]]; out.push({ low: Math.min(y0, y1) - .15, top: Math.max(y0, y1) + .12, pts: s > 0 ? p : p.reverse(), in: true, see: true }); }
  if (!C) return out;
  const [a, b, d0, d1] = [nose - C.to, nose - C.from, nose - C.door[1], nose - C.door[0]], w = 1.22, f = C.floor, wall = { in: true, see: true }, m = (d0 + d1) / 2;
  rect(-w, w, a, b, f - .3, f); rect(-w - .1, -w, a, b, f - .3, f + 2.2, wall); rect(w, w + .1, a, d0, f - .3, f + 2.2, wall); rect(w, w + .1, d1, b, f - .3, f + 2.2, wall);
  rect(-w, w, a - .1, a, f - .3, f + 2.2, wall); rect(-w, w, b, b + .1, f - .3, f + 2.2, wall); rect(-w, w, a, b, f + 2.2, f + 2.3, { room: true });
  rect(-w, w, b + .1, nose - .6, 1.9, 5.4); rect(-.6, .6, -nose + .5, a - .1, 3.4, 5.6);
  for (let z = d1 + 1.1; z < b - 1; z += 1.25) for (const s of [-1, 1]) rect(s * .88 - .31, s * .88 + .31, z - .3, z + .25, f - .1, f + .42, { ...wall, guard: .5 });
  const n = Math.ceil(f / .19) * .25, z0 = m - n - .45, x = w + .81; rect(w - .1, w + 1.35, m - .5, m + .6, f - .2, f);
  rect(x - .45, x + .45, z0, z0 + n, -1, f, { rise: [z0, .1, z0 + n, f] });
  rect(w + 1.32, w + 1.38, z0, m + .6, -1, f + 1, { ...wall, rise: [z0, 1.1, z0 + n, f + 1] }); rect(w - .1, w + 1.35, m + .56, m + .62, f - .2, f + 1, wall);
  return out;
}
/** The chain and the path through the door use the same stair centre. */
export function steps({ model, length }) {
  const c = TYPES[model].cabin;
  if (!c) return null;
  const door = length / 2 - (c.door[0] + c.door[1]) / 2;
  return { x: 1.22 + .81, z: door - Math.ceil(c.floor / .19) * .25 - .45, door, floor: c.floor };
}
export function chain(e) {
  const step = steps(e);
  if (!step) return null;
  const { x, z } = step;
  return [{ low: -1, top: 1.1, pts: [[x - .5, z - .1], [x + .5, z - .1], [x + .5, z + .05], [x - .5, z + .05]], in: true, see: true, guard: .6 }];
}
