// Two small models for 경운동 and 낙원동: the western house (양관) and the flower wall of Unhyeongung, and
// the monuments of Tapgol Park (Declaration monument, statue, row of bronze reliefs).
// node scripts/jongno/gen-nakwon.mjs --write | --check
//
// Photographs were looked at for the shape and never copied: Seoul Mediahub 2000975, 2000802, 1504210 (Unhyeongung)
// and 2007150 (Tapgol Park), Esri World Imagery, all on 2026-12-26. Outline of the house: tile 1_-3 #37 (OpenStreetMap,
// ODbL). Estimated: every height, the north and east side of the house, the length of the flower wall, the exact places
// in the park, all figures of the reliefs.
import { writeFileSync } from 'node:fs';
import { hash, pack } from '../lib/namsan-hotels.mjs';
import { mix, pair } from '../lib/severance-towers.mjs';
import { civicKit } from '../lib/civic-detail.mjs';
import { heightAt } from '../bake-props.mjs';
import { installSlab, hideParcels } from '../lib/slab-site.mjs';

const { floor, round, max, min, hypot, abs, PI, sin, cos, atan2 } = Math;
const r2 = v => +v.toFixed(2), dark = c => c.map(v => v * .04 + 2), grain = (i, j, s = 0) => .94 + .12 * hash(i * 7 + s, j * 13 + 5);
const COMMON = [
  ['cream', [222, 215, 197]], ['trim', [236, 231, 218]], ['shade', [120, 116, 104]], ['cornice', [92, 97, 93]], ['iron', [36, 38, 40]], ['granite1', [188, 185, 177]], ['granite2', [164, 161, 153]],
  ['bronze1', [84, 94, 82]], ['bronze2', [112, 126, 110]], ['tile1', [62, 66, 72]], ['tile2', [44, 47, 52]],
];
// Rectangle whichever way round, seen from "up".
const facing = face => (pts, c, up) => {
  const [a, b, d] = pts, n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
  face(n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0 ? pts.slice().reverse() : pts, c);
};

// ---- the western house and the flower wall ------------------------------------------------------------------------------------
async function yanggwan() {
  const O = [848.1, -1080.05], U = [.968, -.251], V = [.251, .968];   // north-west corner of the mapped outline, east and south along the walls
  const X = 850, Z = -1072, dem = heightAt(X, Z), k = civicKit({ id: 'jongno-yanggwan', x: X, z: Z }, COMMON, { rows: 512, bare: true, panes: false, within: 120, rough: .8 });
  const { cell, uv, strip, put, face, box, roof, detail, beam } = k, quad = facing(face), at = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
  const G = (x, z) => heightAt(x, z) - dem;
  const CREAM = [222, 215, 197], ash = (i, j) => grain(i >> 4, j >> 4) * (j % 13 < 1 || (i + (floor(j / 13) % 2) * 13) % 26 < 1 ? .9 : 1);
  const glass = (seed, v) => { const lit = hash(seed, 5) > .5; return [mix([112, 134, 138], [58, 72, 78], v), lit ? mix([246, 220, 168], [150, 120, 80], v) : [8, 10, 12]]; };
  // One bay of the ground floor, 2.7 m by 4.3 m, with a round-headed window, and one of the upper floor, 3.7 m high.
  const bay = (arched, top, foot, seed) => (u, v, i, j) => {
    const x = (u - .5) * 2.7, y = v * (arched ? 4.3 : 3.7), w = .56, r = arched ? w : 0;
    const inWin = m => abs(x) < w + m && y < foot + m && (y > top + r || !arched && y > top - m || arched && hypot(x, y - top - r) < r + m);
    if (inWin(0)) { const bar = abs(x) < .035 || abs((y - top - r) % .62) < .035; return bar ? pair([232, 228, 216], [14, 13, 12]) : pair(...glass(seed + (x > 0 ? 1 : 0), (y - top) / (foot - top))); }
    if (inWin(.15)) return pair([238, 233, 220], [10, 10, 9]);
    if (inWin(.24)) return pair([182, 174, 156], [6, 6, 5]);
    return pair(CREAM.map(c => c * ash(i, j)), dark(CREAM));
  };
  for (let n = 0; n < 2; n++) { cell('low' + n, n * 88, 0, 84, 136, bay(true, .75, 3.35, 11 + n * 7)); cell('high' + n, n * 88, 140, 84, 116, bay(false, .85, 2.9, 31 + n * 7)); }
  cell('ashlar', 176, 0, 120, 120, (u, v, i, j) => pair(CREAM.map(c => c * ash(i, j)), dark(CREAM)));
  cell('slate', 300, 0, 196, 80, (u, v, i, j) => { const row = floor(j / 5), c = mix([84, 102, 92], [118, 136, 122], hash(floor((i + row % 2 * 4) / 8), row)).map(q => q * (j % 5 < 1 ? .7 : 1)); return pair(c, dark(c)); });
  cell('door', 300, 84, 84, 136, (u, v, i, j) => { const x = (u - .5) * 2.7, y = v * 4.3, r = .8, open = y > 1 + r ? abs(x) < r : hypot(x, y - 1 - r) < r; const c = open ? (abs(x) < .04 || abs(y - 1.85) < .05 ? [58, 40, 28] : y < 1.85 ? [104, 122, 124] : [92, 62, 42]) : CREAM.map(q => q * ash(i, j)); return pair(c, open && y < 1.85 ? [214, 186, 130] : dark(c)); });
  // Flower wall, 12 m by 1.45 m: panels of lattice, key and hexagon patterns between framed medallions, all in orange brick.
  const BRICK = [206, 122, 82], LINE = [234, 200, 168];
  cell('flower', 0, 262, 500, 84, (u, v, i, j) => {
    if (j < 13 || j > 70) { const b = (j < 13 ? j : j - 71), m = i % 14; const key = b === 2 || b === 10 || (m < 2 && b > 2) || (b === 6 && m > 4) || (m === 5 && b > 5 && b < 10); return pair((key ? LINE : BRICK).map(c => c * grain(i >> 3, j >> 2)), [6, 4, 3]); }
    const p = floor(i / 125), a = i % 125, b = j - 13;
    if (a < 25) { const x = a - 12.5, y = b - 28.5, d = max(abs(x) / 11, abs(y) / 24); const mark = d > .86 || d < .7 && (abs(x) < 1.4 || floor((y + 30) / 7) % 2 === 0 && abs(x) < 7 || abs(abs(x) - 7) < 1 && abs(y) > 5); return pair((mark ? [232, 204, 176] : BRICK).map(c => c * grain(i >> 2, j >> 2)), [6, 4, 3]); }
    const x = a - 25, line = p === 0 ? (x + b) % 11 < 2 || (x - b + 110) % 11 < 2 : p === 1 ? (floor(x / 9) + floor(b / 9)) % 2 ? x % 9 < 2 || x % 9 === 5 : b % 9 < 2 || b % 9 === 5 : p === 2 ? (x + 2 * b) % 16 < 2 || (x - 2 * b + 320) % 16 < 2 || b % 16 < 1 : (() => { const q = floor(b / 9), h = (x + q % 2 * 7) % 14; return h < 2 || b % 9 < 2 && h < 9; })();
    return pair((line ? LINE : BRICK).map(c => c * grain(i >> 3, j >> 2)), [6, 4, 3]);
  });
  // Yard wall: squared granite below, grey brick above.
  cell('yard', 0, 350, 248, 84, (u, v, i, j) => { const low = j > 34, h = low ? 16 : 7, w = low ? 34 : 18, row = floor(j / h), seam = j % h < (low ? 2 : 1) || (i + row % 2 * w / 2) % w < (low ? 2 : 1); const c = low ? [186, 176, 158] : [116, 116, 114]; return pair((seam ? [206, 200, 188] : c.map(q => q * grain(floor((i + row % 2 * w / 2) / w), row))), [5, 5, 5]); });
  cell('cap', 252, 350, 248, 40, (u, v, i, j) => { const a = i % 10, c = [58, 62, 68].map(q => q * (a < 3 ? 1.35 : a < 5 ? .6 : 1) * (j > 34 ? 1.3 : 1)); return pair(c, dark(c)); });
  cell('wood', 252, 394, 120, 90, (u, v, i, j) => { const c = [92, 60, 40].map(q => q * (i % 20 < 1 ? .6 : grain(i >> 1, j >> 4))); return pair(c, dark(c)); });

  // The map's ground swells to 1.3 m under the house, so it stands on a high plinth.
  const B = -1.6, F1 = 1.8, F2 = 6.1, TOP = 10, EAVE = 10.8, W = 20.8, D = 21.6;
  const windows = (s, l, r, seed, doors = -1) => {
    const n = max(1, round((r - l) / 2.7)), w = (r - l) / n;
    put(s, l, r, B, F1, 0, 'ashlar', 0, 1, 0, .6);
    for (let i = 0; i < n; i++) {
      const a = l + i * w, b = a + w, m = (a + b) / 2;
      put(s, a, b, F1, F2, 0, i === doors ? 'door' : 'low' + (i + seed) % 2); put(s, a, b, F2, TOP - .2, 0, 'high' + (i * 3 + seed) % 2);
      detail(() => {
        s.extrusion(m - .82, m + .82, F1 + .68, F1 + .82, -.02, .16, uv('trim')); s.extrusion(m - .82, m + .82, F2 + .62, F2 + .76, -.02, .16, uv('trim'));
        s.extrusion(m - .86, m + .86, F2 + 2.95, F2 + 3.12, -.02, .24, uv('trim')); s.extrusion(m - .16, m + .16, F1 + 3.5, F1 + 3.92, -.02, .14, uv('trim'));
      });
    }
    for (const [y, Y, d, c] of [[F1 - .16, F1, .12, 'trim'], [F2 - .22, F2 + .12, .2, 'trim'], [TOP - .2, TOP + .25, .16, 'trim'], [TOP + .25, EAVE, .5, 'cornice']]) s.extrusion(l - (d > .3 ? .5 : 0), r + (d > .3 ? .5 : 0), y, Y, -.1, d, uv(c));
  };
  const quoins = (s, xs) => detail(() => { for (const x of xs) for (let y = F1; y < TOP - .5; y += .92) s.extrusion(x - .3, x + .3, y + .04, y + .5, -.02, .09, uv('trim')); });
  // Body and, on the south, two end pavilions beside a recessed middle.
  const P = [[0, 0], [W, 0], [W, D], [W - 6.6, D], [W - 6.6, D - 1.4], [6.6, D - 1.4], [6.6, D], [0, D]].map(p => at(...p));
  P.forEach((p, i) => { const s = strip(p, P[(i + 1) % 8]), l = s.length; if (l < 2) { put(s, 0, l, B, TOP, 0, 'ashlar', 0, .4); return; } windows(s, 0, l, i * 3); quoins(s, [.32, l - .32]); });
  roof(P, EAVE - .02, uv('cornice').slice(0, 3));
  // Mansard over a rectangle: steep slates, a flat top with an iron railing.
  const hat = (u, v, U1, V1, y, Y, back) => {
    const a = [[u, v], [U1, v], [U1, V1], [u, V1]], b = [[u + back, v + back], [U1 - back, v + back], [U1 - back, V1 - back], [u + back, V1 - back]];
    a.forEach((p, i) => { const q = a[(i + 1) % 4], c = b[i], d = b[(i + 1) % 4], P3 = ([m, n], h) => { const [x, z] = at(m, n); return [x, h, z]; }, n = hypot(q[0] - p[0], q[1] - p[1]) / 12;
      const out = [(p[0] + q[0]) / 2 - (u + U1) / 2, (p[1] + q[1]) / 2 - (v + V1) / 2], w = [U[0] * out[0] + V[0] * out[1], .1, U[1] * out[0] + V[1] * out[1]];
      quad([P3(p, y), P3(q, y), P3(d, Y), P3(c, Y)], uv('slate', 0, min(1, n)), w); });
    const top = b.map(p => at(...p)); roof(top, Y, uv('cornice').slice(0, 3));
    top.forEach((p, i) => { const s = strip(p, top[(i + 1) % 4]), l = s.length; s.extrusion(0, l, Y - .05, Y + .16, -.1, .12, uv('cornice')); detail(() => { s.surface(0, l, Y + .62, Y + .68, 0, uv('iron')); for (let m = .1; m < l; m += .5) s.surface(m, m + .06, Y + .16, Y + .8, 0, uv('iron')); }); });
  };
  hat(.2, .2, W - .2, D - 1.6, EAVE, 13.8, 2.6);
  hat(.1, D - 7.4, 6.5, D - .1, EAVE, 14.6, 1.7); hat(W - 6.5, D - 7.4, W - .1, D - .1, EAVE, 14.6, 1.7);
  // Rounded gables with a round window over the pavilions and the middle of the west side.
  const gable = (p, q, m, half, y, h) => {
    const s = strip(p, q), n = 8, ring = Array.from({ length: n + 1 }, (_, i) => [m - half + 2 * half * i / n, y + h * (.3 + .7 * sin(PI * i / n))]);
    for (let i = 0; i < n; i++) { const [a, ya] = ring[i], [b, yb] = ring[i + 1], out = [s.p(0, 0, 1)[0] - s.p(0, 0, 0)[0], 0, s.p(0, 0, 1)[2] - s.p(0, 0, 0)[2]];
      quad([s.p(a, y, .12), s.p(b, y, .12), s.p(b, yb, .12), s.p(a, ya, .12)], uv('ashlar', 0, .2), out); quad([s.p(a, y, -.4), s.p(b, y, -.4), s.p(b, yb, -.4), s.p(a, ya, -.4)], uv('ashlar', 0, .2), out.map(v => -v));
      quad([s.p(a, ya, -.45), s.p(b, yb, -.45), s.p(b, yb, .3), s.p(a, ya, .3)], uv('trim'), [0, 1, 0]); }
    for (const [r, d, c] of [[.62, .15, 'trim'], [.44, .17, 'iron']]) { const o = s.p(m, y + h * .52, d), out = s.p(m, y, 9).map((v, i) => i === 1 ? 0 : v - s.p(m, y, 0)[i]); for (let i = 0; i < 10; i++) { const f = a => s.p(m + r * cos(a), y + h * .52 + r * sin(a), d); quad([o, f(i * PI / 5), f((i + 1) * PI / 5)], uv(c).slice(0, 3), out); } }
  };
  gable(at(6.6, D), at(0, D), 3.3, 2.3, EAVE, 2.5); gable(at(W, D), at(W - 6.6, D), 3.3, 2.3, EAVE, 2.5); gable(at(0, D - 1.6), at(0, 0), D / 2, 2.6, EAVE, 2.7);
  // Dormers on the west and the east slope.
  for (const v of [4.2, 14.6 - 2]) for (const [u, dir] of [[1.05, -1], [W - 1.05, 1]]) { const q = [[u - .8, v - .75], [u + .8, v - .75], [u + .8, v + .75], [u - .8, v + .75]].map(p => at(...p)); box(q, EAVE + .2, EAVE + 2.1, 'trim', 'cornice'); const e = dir < 0 ? strip(q[3], q[0]) : strip(q[1], q[2]); e.surface(.3, 1.2, EAVE + .55, EAVE + 1.8, .03, uv('iron')); }
  // Porch: three arches to the south, one to each side, a balcony on top.
  const pu = 7.3, pw = 6.2, pv = D - 1.4, pd = 5.6, yP = 5.65, posts = [];
  const post = (u, v, w = .34) => { const q = [[u - w, v - w], [u + w, v - w], [u + w, v + w], [u - w, v + w]].map(p => at(...p)); box(q, B, yP - .55, 'cream'); box(q.map((p, i) => at(u + [-1, 1, 1, -1][i] * (w + .1), v + [-1, -1, 1, 1][i] * (w + .1))), yP - 1.35, yP - 1.15, 'trim'); posts.push(q); };
  for (const f of [0, 1 / 3, 2 / 3, 1]) post(pu + .34 + f * (pw - .68), pv + pd - .34); post(pu + .34, pv + pd / 2); post(pu + pw - .34, pv + pd / 2);
  const slab = [[pu - .15, pv], [pu + pw + .15, pv], [pu + pw + .15, pv + pd + .15], [pu - .15, pv + pd + .15]].map(p => at(...p));
  box(slab, yP - .55, yP + .1, 'trim', 'granite1'); roof([...slab].reverse(), yP - .55, uv('shade').slice(0, 3));
  for (const [i, j] of [[1, 2], [2, 3], [3, 0]]) { const s = strip(slab[i], slab[j]), l = s.length; s.extrusion(0, l, yP + .85, yP + 1, -.24, 0, uv('trim')); detail(() => { for (let m = .15; m < l - .1; m += .36) s.extrusion(m, m + .15, yP + .1, yP + .85, -.2, -.04, uv('trim')); }); }
  // Haunches turn the openings into arches.
  const hs = [strip(slab[2], slab[3]), strip(slab[1], slab[2]), strip(slab[3], slab[0])];
  for (const [s, cuts] of [[hs[0], [.5, .5 + 5.52 / 3, .5 + 11.04 / 3, 6.02]], [hs[1], [.2, 2.95, 5.4]], [hs[2], [.35, 2.8, 5.55]]]) for (let c = 0; c < cuts.length - 1; c++) { const a = cuts[c] + .3, b = cuts[c + 1] - .3, m = (a + b) / 2, r = (b - a) / 2, out = s.p(0, 0, 9).map((v, i) => i === 1 ? 0 : v - s.p(0, 0, 0)[i]);
    for (let i = 0; i < 8; i++) { const f = t => [m - r * cos(t), yP - .55 - .95 + .95 * sin(t)], [xa, ya] = f(i * PI / 8), [xb, yb] = f((i + 1) * PI / 8); for (const [d, o] of [[-.18, 1], [-.5, -1]]) quad([s.p(xa, ya, d), s.p(xb, yb, d), s.p(xb, yP - .5, d), s.p(xa, yP - .5, d)], uv('trim'), out.map(v => v * o)); } }
  const g0 = G(...at(10.4, pv + pd)); for (let i = 0; i < 3; i++) box([[pu - .3 - i * .3, pv], [pu + pw + .3 + i * .3, pv], [pu + pw + .3 + i * .3, pv + pd + .4 + i * .34], [pu - .3 - i * .3, pv + pd + .4 + i * .34]].map(p => at(...p)), B, max(1.5, g0 + .6) - i * .17, 'granite2', 'granite1');

  // Flower wall along the outer yard, a small gate, then plain yard wall. Wall tops follow the ground.
  const A = [798.6, -1048.2], E = [791.8, -1103.5], L = hypot(E[0] - A[0], E[1] - A[1]), on = t => [A[0] + (E[0] - A[0]) * t / L, A[1] + (E[1] - A[1]) * t / L], coll = [], GATE = [36, 38.8];
  const run = (t0, t1, h, name, wide) => { const n = max(1, round((t1 - t0) / wide)); for (let i = 0; i < n; i++) {
    const a = on(t0 + (t1 - t0) * i / n), b = on(t0 + (t1 - t0) * (i + 1) / n), dx = (b[0] - a[0]) / hypot(b[0] - a[0], b[1] - a[1]), dz = (b[1] - a[1]) / hypot(b[0] - a[0], b[1] - a[1]), off = ([x, z], d) => [x - dz * d, z + dx * d];
    const g = max(G(...a), G(...b)), low = min(G(...a), G(...b)) - .5, w = .22, q = [off(a, w), off(b, w), off(b, -w), off(a, -w)], turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) > 0 ? q : [...q].reverse();
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    turn.forEach((p, j) => { const s = strip(p, turn[(j + 1) % 4]); if (s.length < 1) { s.surface(0, s.length, low, g + h, 0, uv(name === 'flower' ? 'granite2' : 'granite2')); return; }
      if (name === 'flower') { put(s, 0, s.length, low, g + .28, .04, 'yard', 0, len / 6, .45, 1); s.cap(0, s.length, g + .28, 0, .04, uv('granite1')); put(s, 0, s.length, g + .28, g + h, 0, 'flower', (3 - i % 4) * .25, (3 - i % 4) * .25 + min(.25, len / 12)); } else put(s, 0, s.length, low, g + h, 0, 'yard', 0, len / 6); });
    // Tiled cap: two slopes and a ridge.
    const up = y => p => [p[0], y, p[1]], e = .5, c = uv('cap', 0, len / 12), r = [a, b].map(up(g + h + .42));
    for (const d of [e, -e]) { const f = [off(a, d), off(b, d)].map(up(g + h + .02)), o = off([0, 0], d); quad([f[0], f[1], r[1], r[0]], c, [o[0], 1, o[1]]); quad([f[0], f[1], [f[1][0], g + h - .1, f[1][2]], [f[0][0], g + h - .1, f[0][2]]], uv('tile1'), [o[0], 0, o[1]]); quad([[f[0][0], g + h - .1, f[0][2]], [f[1][0], g + h - .1, f[1][2]], up(g + h - .02)(b), up(g + h - .02)(a)], uv('shade'), [0, -1, 0]); }
    beam([r[0][0], g + h + .45, r[0][2]], [r[1][0], g + h + .45, r[1][2]], .17, 'tile2');
    coll.push({ pts: turn, h: g + h + .4 });
  } };
  run(0, GATE[0], 1.85, 'flower', 3); run(GATE[1], L, 1.75, 'yard', 3);
  { // gate: two posts, a lintel and a small gabled roof
    const [a, b] = GATE.map(on), g = max(G(...a), G(...b)), dx = (b[0] - a[0]) / 2.8, dz = (b[1] - a[1]) / 2.8, p = (t, d) => [a[0] + dx * t - dz * d, a[1] + dz * t + dx * d], up = ([x, z], y) => [x, y, z];
    const ring = (t0, t1, d0, d1) => { const q = [p(t0, d0), p(t1, d0), p(t1, d1), p(t0, d1)]; return (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) > 0 ? q : q.reverse(); };
    for (const t of [.12, 2.68]) { const q = ring(t - .14, t + .14, -.14, .14); box(q, g - .5, g + 2.75, 'wood'); coll.push({ pts: q, h: g + 2.75 }); const h = ring(t - .24, t + .24, -.24, .24); box(h, g - .5, g + .25, 'granite1'); }
    box(ring(-.3, 3.1, -.12, .12), g + 2.35, g + 2.6, 'wood'); box(ring(-.4, 3.2, -.2, .2), g + 2.75, g + 2.95, 'wood');
    for (const d of [1.05, -1.05]) { const o = p(0, d).map((v, i) => v - p(0, 0)[i]), f = [up(p(-.7, d), g + 2.9), up(p(3.5, d), g + 2.9)], r = [up(p(-.7, 0), g + 3.6), up(p(3.5, 0), g + 3.6)]; quad([f[0], f[1], r[1], r[0]], uv('cap', 0, .35), [o[0], 2, o[1]]); quad([f[0], f[1], r[1], r[0]].map(([x, y, z]) => [x, y - .1, z]), uv('wood', 0, .5), [-o[0], -2, -o[1]]); quad([f[0], f[1], [f[1][0], f[1][1] - .1, f[1][2]], [f[0][0], f[0][1] - .1, f[0][2]]], uv('tile1'), [o[0], 0, o[1]]); }
    beam(up(p(-.8, 0), g + 3.68), up(p(3.6, 0), g + 3.68), .24, 'tile2');
  }
  const asset = await pack(k, () => k.png({ colours: 256, dither: .5 })), w = ([x, z]) => [r2(x - X), r2(z - Z)];
  coll.push({ pts: P, h: EAVE }, ...posts.map(pts => ({ pts, h: yP })), { pts: slab, h: yP + 1, low: yP - .55 });
  const c = at(W / 2, D / 2), a = atan2(-U[1], U[0]);
  const site = { id: 'jongno-yanggwan', name: '운현궁 양관과 꽃담', english: 'Unhyeongung Western House and Flower Wall', gu: '종로구', x: X, z: Z, h: 15.4, r: 66, near: 520, pins: [{ x: c[0], z: c[1], h: 15, name: '운현궁 양관', english: 'Unhyeongung Western House' }] };
  const shapes = [[c[0] - X, 0, c[1] - Z, W, EAVE, D, a, 0xd6cfbd], [c[0] - X, EAVE, c[1] - Z, W - 3, 3, D - 3, a, 0x66786c]];
  return { site, asset, coll: coll.map(q => ({ ...q, h: r2(q.h), ...q.low != null && { low: r2(q.low) }, pts: q.pts.map(w) })), shapes, walls: [3, 0] };
}

// ---- the monuments of Tapgol Park --------------------------------------------------------------------------------------------------
async function tapgol() {
  const X = 941, Z = -482, dem = heightAt(X, Z), k = civicKit({ id: 'jongno-tapgol', x: X, z: Z }, COMMON, { rows: 512, bare: true, panes: false, within: 90, rough: .72 });
  const { cell, uv, strip, put, face, box, detail, drum, beam } = k, quad = facing(face), G = (x, z) => heightAt(x, z) - dem;
  cell('granite', 0, 0, 248, 124, (u, v, i, j) => { const row = floor(j / 25), seam = j % 25 < 1 || (i + row % 2 * 20) % 41 < 1; const c = [190, 187, 179].map(q => q * (seam ? .78 : grain(floor((i + row % 2 * 20) / 41), row)) * (.96 + .08 * hash(i, j))); return pair(c, dark(c)); });
  // Dark plates with rows of small raised marks: the text is not readable, on purpose.
  cell('plate', 0, 128, 248, 124, (u, v, i, j) => { const edge = i < 4 || j < 4 || i > 243 || j > 119, mark = !edge && j > 9 && j < 114 && i > 9 && i < 238 && i % 6 < 4 && j % 6 < 4 && hash(i, j) > .45 && hash(i >> 2, 7) > .06; const c = edge ? [88, 90, 84] : mark ? [118, 116, 102] : [50, 53, 52].map(q => q * grain(i >> 4, j >> 4)); return pair(c, dark(c)); });
  // Three bronze reliefs of a crowd with flags, 3.4 m by 2 m. Invented figures without faces.
  for (let n = 0; n < 3; n++) cell('relief' + n, 252, n * 128, 248, 124, (u, v, i, j) => {
    let h = .28 + .1 * hash(i >> 3, (j >> 3) + n * 9);
    for (let q = 0; q < 17; q++) { const row = q % 3, x = 12 + 14 * q + 6 * hash(q, n), y = 44 + row * 17 + 7 * hash(q, n + 5), s = 6.5 + row * 1.6, d = hypot(i - x, (j - y) * .9), body = abs(i - x - (j - y) * .06 * (hash(q, 3) - .5)) < s * (.7 + min(1, (j - y) / 26)) && j > y + s * .6; if (d < s) h = .62 + row * .1 + .22 * (1 - d / s) - (i - x) * .012; else if (body) h = .46 + row * .1 + .1 * (floor((i - x + 40) / 3) % 2) - (i - x) * .01;
      if (hash(q, n + 11) > .5) { const ax = x + (hash(q, 4) > .5 ? 8 : -8) * (y - j) / 26; if (j < y && j > y - 26 && abs(i - ax) < 2) h = .8; const fx = i - ax - 6, fy = j - (y - 26); if (abs(fx) < 7 && abs(fy) < 5) h = hypot(fx, fy) < 2.6 ? .55 : .86; } }
    if (i < 3 || j < 3 || i > 244 || j > 120) h = .5;
    const c = mix([58, 80, 70], [164, 190, 168], min(1, h)); return pair(c, dark(c));
  });
  cell('flags', 0, 256, 248, 124, (u, v, i, j) => { const seam = i % 31 < 1 || (j + (floor(i / 31) % 2) * 20) % 41 < 1, c = [150, 149, 146].map(q => q * (seam ? .82 : grain(i >> 3, j >> 3))); return pair(c, dark(c)); });
  cell('robe', 0, 384, 124, 100, (u, v, i, j) => { const c = mix([72, 86, 74], [128, 146, 126], .5 + .5 * sin(i * .52 + 1.4 * sin(j * .05))).map(q => q * grain(i >> 2, j >> 3)); return pair(c, dark(c)); });
  const coll = [], w = ([x, z]) => [r2(x - X), r2(z - Z)];
  // A person in a long coat, bronze. dir: heading of the face in radians from south towards east.
  const person = (x, y, z, h, dir, raise = 0) => {
    const f = [sin(dir), cos(dir)], s = [cos(dir), -sin(dir)], P = (a, up, b) => [x + s[0] * a * h + f[0] * b * h, y + up * h, z + s[1] * a * h + f[1] * b * h];
    drum(x, z, y, y + .52 * h, .17 * h, .115 * h, 'robe', null, 10); drum(x, z, y + .52 * h, y + .8 * h, .115 * h, .135 * h, 'robe', 'bronze2', 10); drum(x, z, y + .8 * h, y + .86 * h, .05 * h, .045 * h, 'bronze1', null, 7);
    drum(x, z, y + .845 * h, y + .93 * h, .05 * h, .066 * h, 'bronze2', null, 8); drum(x, z, y + .93 * h, y + h, .066 * h, .03 * h, 'bronze1', 'bronze1', 8);
    beam(P(.15, .78, 0), P(.2, .55, .04), .085 * h, 'robe', 5); beam(P(.2, .55, .04), P(.13, .42, .13), .07 * h, 'robe', 5);
    if (raise) { beam(P(-.15, .78, 0), P(-.24, .96, .05), .085 * h, 'robe', 5); beam(P(-.24, .96, .05), P(-.22, 1.2, .08), .06 * h, 'bronze2', 5); } else { beam(P(-.15, .78, 0), P(-.2, .55, .04), .085 * h, 'robe', 5); beam(P(-.2, .55, .04), P(-.14, .4, .12), .07 * h, 'robe', 5); }
    for (const a of [-.055, .055]) box([P(a - .04, 0, -.02), P(a + .04, 0, -.02), P(a + .04, 0, .19), P(a - .04, 0, .19)].map(p => [p[0], p[2]]), y - .02, y + .06 * h, 'bronze1');
  };
  const square = (x, z, a, b = a) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
  { // Declaration monument: a low curved wall open to the west, the middle raised between two piers.
    const C = [944.2, -473.2], R = 15.5, O = [C[0] - R, C[1]], g = G(C[0] - 3, C[1]) + .25, at = (a, r) => [O[0] + r * cos(a), O[1] + r * sin(a)], half = 9.2 / R, mid = 3.6 / R, n = 14;
    const arc = (a0, a1, r0, r1, y, Y, steps) => { for (let i = 0; i < steps; i++) { const a = a0 + (a1 - a0) * i / steps, b = a0 + (a1 - a0) * (i + 1) / steps, q = [at(a, r0), at(a, r1), at(b, r1), at(b, r0)];
      const inner = strip(q[3], q[0]), outer = strip(q[1], q[2]), len = inner.length / 6; put(inner, 0, inner.length, y, Y, 0, 'granite', 0, len, 0, min(1, (Y - y) / 3)); put(outer, 0, outer.length, y, Y, 0, 'granite', 0, len, 0, min(1, (Y - y) / 3));
      quad([[q[0][0], Y, q[0][1]], [q[1][0], Y, q[1][1]], [q[2][0], Y, q[2][1]], [q[3][0], Y, q[3][1]]], uv('granite1'), [0, 1, 0]);
      if (!i || i === steps - 1) { const e = i ? [q[2], q[3]] : [q[0], q[1]], s = strip(...e); s.surface(0, s.length, y, Y, 0, uv('granite1')); if (steps === 1) { const t = strip(q[2], q[3]); t.surface(0, t.length, y, Y, 0, uv('granite1')); } } } };
    arc(-half, -mid, R, R + .7, g - 1.6, g + 3.1, 5); arc(mid, half, R, R + .7, g - 1.6, g + 3.1, 5); arc(-mid, mid, R + .1, R + .8, g - 1.6, g + 3.9, 6);
    for (const s of [-1, 1]) arc(s * mid - .5 / R, s * mid + .5 / R, R - .45, R + 1, g - 1.6, g + 4.5, 1);
    // Plates: a long one in the middle, one on each wing.
    const plate = (a, wide, y, Y, r, name = 'plate', U = 1) => { const p = at(a, r), t = [-sin(a), cos(a)], s = strip([p[0] + t[0] * wide / 2, p[1] + t[1] * wide / 2], [p[0] - t[0] * wide / 2, p[1] - t[1] * wide / 2]); put(s, 0, s.length, y, Y, .1, name, 0, U); s.extrusion(0, s.length, y - .06, y, -.3, .13, uv('bronze1')); s.extrusion(0, s.length, Y, Y + .06, -.3, .13, uv('bronze1')); for (const m of [0, s.length - .06]) s.extrusion(m, m + .06, y, Y, -.3, .13, uv('bronze1')); };
    plate(0, 5.6, g + 1.5, g + 3.45, R); for (const s of [-1, 1]) plate(s * 6.2 / R, 1.9, g + .95, g + 2.75, R - .02, 'plate', .5);
    for (let i = 0; i < 4; i++) arc(-(5.2 - i * .1) / R, (5.2 - i * .1) / R, R - 3.4 + i * .4, R + .2, g - 1.1, g + .16 * (i + 1), 6);
    for (const s of [-1, 1]) { const p = at(s * (half + .75 / R), R - .2), q = square(...p, .85); box(square(...p, 1.15), g - 1.6, g + .3, 'granite2', 'granite1'); box(q, g + .3, g + 1.5, 'granite1'); for (const [a, b, h, r] of [[-.25, -.3, 2, 1], [.3, .25, 1.75, 0]]) person(p[0] + a, g + 1.5, p[1] + b, h, -PI / 2 + s * .5, r); coll.push({ pts: q, h: g + 3.4 }); }
    for (let i = 0; i < 6; i++) { const a = -half + 2 * half * i / 6, b = a + 2 * half / 6; coll.push({ pts: [at(a, R - .1), at(a, R + .9), at(b, R + .9), at(b, R - .1)], h: g + 4 }); }
    coll.push({ pts: [at(-5.1 / R, R - 2.9), at(-5.1 / R, R), at(5.1 / R, R), at(5.1 / R, R - 2.9)], h: g + .5 });
  }
  { // Statue on a tall pedestal, facing south to the gate.
    const [x, z] = [930.6, -489.5], g = G(x, z); [[3.6, .16], [3.1, .34], [2.6, .52]].forEach(([a, h]) => box(square(x, z, a), g - .7, g + h, 'granite2', 'granite1'));
    box(square(x, z, 1.35), g + .5, g + 1.05, 'granite1'); { const q = square(x, z, .95); q.forEach((p, i) => { const s = strip(p, q[(i + 1) % 4]); put(s, 0, s.length, g + 1.05, g + 4.1, 0, 'granite', 0, .32); }); } box(square(x, z, 1.15), g + 4.1, g + 4.4, 'granite1');
    for (const s of [-1, 1]) { const q = square(x + s * 1.9, z + .1, .62, .5); box(q, g + .5, g + 1.75, 'granite2', 'granite1'); strip(q[2], q[3]).surface(.1, 1.14, g + .75, g + 1.6, .04, uv('bronze1')); }
    const f = strip([x + .95, z + .95], [x - .95, z + .95]); f.extrusion(.7, 1.2, g + 1.7, g + 3.7, -.05, .05, uv('bronze1')); person(x, g + 4.4, z, 3.1, 0);
    coll.push({ pts: square(x, z, 2.6), h: g + .52 }, { pts: square(x, z, 1.35), h: g + 7.4 }, ...[-1, 1].map(s => ({ pts: square(x + s * 1.9, z + .1, .62, .5), h: g + 1.75 })));
  }
  // Ten bronze reliefs in granite frames along the inside of the east wall.
  const wall = [[947.9, -488], [949.3, -541]], len = hypot(wall[1][0] - wall[0][0], wall[1][1] - wall[0][1]), dir = [(wall[1][0] - wall[0][0]) / len, (wall[1][1] - wall[0][1]) / len];
  for (let i = 0; i < 10; i++) {
    const t = 2.6 + i * (len - 5.2) / 9, c = [wall[0][0] + dir[0] * t - 1.3, wall[0][1] + dir[1] * t], e = (a, b) => [c[0] + dir[0] * a - dir[1] * -b, c[1] + dir[1] * a + dir[0] * -b], g = G(...c);
    const q = [e(2.05, -.25), e(2.05, .25), e(-2.05, .25), e(-2.05, -.25)], ring = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) > 0 ? q : [...q].reverse();
    box(ring, g - .6, g + 2.75, 'granite1'); const west = ring.findIndex((p, j) => { const n = ring[(j + 1) % 4]; return (p[0] + n[0]) / 2 < c[0] - .1 && hypot(p[0] - n[0], p[1] - n[1]) > 2; }), s = strip(ring[west], ring[(west + 1) % 4]);
    put(s, .35, s.length - .35, g + .6, g + 2.5, .05, 'relief' + i % 3, i % 2 ? 1 : 0, i % 2 ? 0 : 1); s.extrusion(-.12, s.length + .12, g - .5, g + .32, -.3, .22, uv('granite2'));
    detail(() => { for (const [a, b, y, Y] of [[.27, s.length - .27, .52, .6], [.27, s.length - .27, 2.5, 2.58], [.27, .35, .6, 2.5], [s.length - .35, s.length - .27, .6, 2.5]]) s.extrusion(a, b, g + y, g + Y, 0, .1, uv('granite2')); });
    coll.push({ pts: ring, h: g + 2.75 });
  }
  const asset = await pack(k, () => k.png({ colours: 256, dither: .5 }));
  const site = { id: 'jongno-tapgol', name: '탑골공원 독립선언 기념물', english: 'Tapgol Park Declaration Monuments', gu: '종로구', x: X, z: Z, h: 7.6, r: 64, near: 380, pins: [{ x: 944, z: -473, h: 5, name: '독립선언서 기념탑', english: 'Declaration of Independence Monument' }] };
  return { site, asset, coll: coll.map(q => ({ ...q, h: r2(q.h), pts: q.pts.map(w) })), shapes: [[3.3, -1.6, 9, .9, 5, 19, 0, 0xb9b6ae], [-10.4, -.6, -7.5, 2, 5, 2, 0, 0xb9b6ae]], walls: [0, 0] };
}

const NOTES = {
  'jongno-yanggwan': ['Unhyeongung Western House and Flower Wall (운현궁 양관과 꽃담)', 'Outline from OpenStreetMap contributors (ODbL). Photographs of Unhyeongung on Seoul Mediahub (2021, 2025) were looked at for the cream walls, the green mansard roofs with iron railings, the rounded gables, and the orange patterned wall with its tiled cap. Estimated: all heights, the north and east side, the porch, the length of the wall.'],
  'jongno-tapgol': ['Tapgol Park Declaration Monuments (탑골공원 독립선언 기념물)', 'Photographs of the park on Seoul Mediahub (2023) were looked at for the curved granite wall with three dark plates, the statue on its pedestal and the row of bronze reliefs. Estimated: sizes, exact places, number of reliefs. The figures are invented and the plates carry no readable text.'],
};
// The plain block that stood for the house.
hideParcels('1_-3', [{ index: 37, key: '23e74f2a620dfc7ffc0587b760314d9fbfc4a4533082d182491ec1803e1709f3' }]);
for (const make of [yanggwan, tapgol]) {
  const { site, asset, coll, shapes, walls } = await make(), { id } = site;
  console.log(id, JSON.stringify({ triangles: asset.tris, plain: asset.low, bytes: asset.buffer.length, solids: coll.length }));
  installSlab(site, asset, coll, shapes, walls);
  if (process.argv.includes('--write')) writeFileSync(`contributions/assets/${id}.json`, JSON.stringify({
    id, kind: 'landmark', name: NOTES[id][0], files: [`models/heroes/${id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
    author: 'lastdefiance20', ownWork: true, noBrands: true, aiAssisted: true, origin: [+(126.978 + site.x / 88237.38064104556).toFixed(7), +(37.5665 - site.z / 110950).toFixed(7)],
    notes: 'Original procedural model by scripts/jongno/gen-nakwon.mjs. ' + NOTES[id][1],
  }, null, 2) + '\n');
}
