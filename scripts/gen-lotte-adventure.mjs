// Lotte World Adventure, the indoor park at Jamsil: pale panel walls in steps with four dark window strips each,
// the pale roof and the long glass vault over the hall. The plan is the lot in the city data (OpenStreetMap way
// 636527742). Heights, the vault, strips and frames are estimates from photographs on Wikimedia Commons, which
// were looked at only. The lettering of the real building is left out. The street side before the south wall has the
// ground of the pavement, doors that open on it, paving, hedges (estimates) and the mouth of the car park, where
// OpenStreetMap has it (service way 1192416070). No stair leads up to the long bridge: it starts inside the park.
//   node scripts/gen-lotte-adventure.mjs [--write]
import { gzipSync } from 'node:zlib';
import { ShapeUtils, Vector2 } from 'three';
import { heightAt } from './bake-props.mjs';
import { civicKit } from './lib/civic-detail.mjs';
import { mix, pair } from './lib/severance-towers.mjs';
import { hash, pack } from './lib/namsan-hotels.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';

const { PI, abs, cos, sin, floor, round, min, max, hypot, atan2 } = Math;
// Plan coordinates below are metres from the origin of Magic Island, x east and z south.
const ISLAND = [10754.928, 6359.876], x = 10626, z = 6172, dem = heightAt(x, z), rel = v => +(v - dem).toFixed(2);
const at = ([a, b]) => [a + ISLAND[0], b + ISLAND[1]], local = pts => pts.map(p => at(p)).map(([a, b]) => [a - x, b - z]);
const STREET = rel(15.6), EAVE = rel(50), CURB = EAVE + 1.3, RISE = 15, DECK = v => rel(21 - (v + 131) * .0581);

// The elevation grid has false humps of up to 1.9 m before the south wall. Its nodes there take the height of the pavement
// in front of them. One line for each column of nodes from x = 10480 on: the three nodes on record, then the pavement.
const NODES = [6220, 6230, 6240], HUMPS = [
  [18.7, 18.7, 18, 18], [18.7, 18.9, 18, 17.9], [18.7, 19.1, 17.9, 17.9], [18.7, 19.6, 17.8, 17.8], [18.7, 19.5, 17.7, 17.7], [18.9, 19.4, 17.7, 17.6],
  [18.9, 18.8, 17.6, 17.5], [18.8, 18.8, 17.6, 17.3], [18.8, 18.7, 17.4, 17.2], [18.4, 18.3, 17.1, 17], [17.1, 17, 16.8, 16.8], [16.3, 16.2, 16.4, 16.6],
  [15.6, 15.8, 16.2, 16.4], [15.6, 15.8, 16, 16.2], [15.6, 17.2, 15.8, 16], [15.6, 17.3, 15.6, 15.8], [15.6, 17.3, 15.5, 15.6], [15.7, 16.7, 15.3, 15.5],
  [15.7, 16, 15.2, 15.3], [15.7, 15.4, 15.1, 15.2], [15.6, 15.1, 14.9, 15], [17.6, 14.8, 14.9, 14.9], [16.3, 14.7, 14.7, 14.8], [15, 14.6, 14.6, 14.7],
];
const levels = HUMPS.flatMap((h, i) => NODES.map((n, j) => [10480 + i * 10, n, h[j], h[3]])), fixed = new Map(levels.map(l => [l[0] + ',' + l[1], l[3]]));
const node = (a, b) => fixed.get(a + ',' + b) ?? heightAt(a, b);
// Ground of the finished site above the foot of the model.
const G = (a, b) => {
  const i = floor(a / 10) * 10, j = floor(b / 10) * 10, u = (a - i) / 10, v = (b - j) / 10, p = node(i, j), q = node(i + 10, j), r = node(i, j + 10), s = node(i + 10, j + 10);
  return (u + v <= 1 ? p + (q - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q - s) * (1 - v)) - dem;
};

const plan = [[-267.7, -254.9], [-88.1, -312.5], [-84.4, -301.6], [-47.6, -282.4], [-21.1, -268.2], [-18.4, -254.7], [-12.7, -236.2], [-5.4, -218.4],
  [-13.7, -210.2], [-19.8, -204.9], [-28.8, -194.7], [-36.6, -180.9], [-39.4, -175.3], [-43.1, -163.6], [-45.4, -152.2], [-46.7, -139.2],
  [-77.2, -129.7], [-78, -133.2], [-115.6, -121.2], [-118.9, -131.1], [-156.4, -118.6], [-159.4, -128.2], [-196.4, -116], [-199.2, -125.3],
  [-236.7, -114.1], [-239.7, -123.7], [-255.8, -119], [-273.1, -173], [-281.8, -169.9], [-293.4, -204.8], [-288.5, -206.6], [-300.2, -243.7]];
// Vault: its axis follows the long walls. u runs west along it, w south across it.
const U = [-.9524, .3049], W = [.3049, .9524], HALF = 28, END0 = 25, END1 = 157, AXIS = -238;
const along = (u, w) => [U[0] * u + W[0] * (AXIS + w), U[1] * u + W[1] * (AXIS + w)];

const site = {
  id: 'lotte-adventure', name: '롯데월드 어드벤처', english: 'Lotte World Adventure', gu: '송파구', x, z, dem, h: CURB + RISE, r: 185, tile: '21_12', levels,
  pins: [{ x, z, h: 50, name: '롯데월드 어드벤처', english: 'Lotte World Adventure' }],
  parcels: [{ index: 0, was: 50.3, h: 30, tint: [204, 202, 196], at: [10626.58, 6172.16], key: '35004a44e2478fb078210b3406f8966acb8f453c0dba1fd2b6ac5523860bee3b',
    pts: [[-250, -245], [-95, -294], [-32, -262], [-22, -222], [-55, -152], [-250, -132], [-268, -180]].map(at).map(p => p.map(v => +v.toFixed(1))) }],
};

const k = civicKit({ id: site.id, x, z }, [
  ['white', [214, 214, 210]], ['red', [168, 58, 60], [26, 6, 6]], ['truss', [222, 224, 224], [30, 30, 32]], ['ridge', [104, 44, 42]], ['plinth', [138, 134, 126]],
], { rows: 256, within: 260, units: 160, bare: true });
const { cell, uv, strip, face, roof, put, tiled, beam, box, detail } = k;

// White panels 2.4 m by 3.1 m with dark joints, 12 m by 6.2 m.
cell('wall', 0, 0, 248, 128, (u, v, i, j) => {
  const a = floor(i / 49.6), b = floor(j / 64), joint = i % 49.6 < 1.2 || j % 64 < 1.2, streak = .97 + .05 * hash(i >> 1, a * 3 + b);
  return pair([216, 215, 210].map(c => c * (joint ? .74 : (.965 + .05 * hash(a + 3, b * 7)) * streak)), [7, 7, 8]);
});
// Window strip: red frame, dark panes between bars, 3.3 m by 12 m.
cell('strip', 252, 0, 56, 204, (u, v, i, j) => {
  const edge = i < 11 || i > 44, bar = i % 11 < 1 || j % 17 < 1.4, bay = floor(j / 17), lit = hash(bay, floor(i / 11)) > .45;
  const day = edge ? [156, 52, 54] : bar ? [96, 52, 50] : mix([74, 84, 92], [50, 57, 65], hash(floor(i / 11), bay));
  return pair(day.map(c => c * (edge && (i === 10 || i === 45) ? .6 : 1)), edge ? [24, 7, 7] : bar ? [18, 9, 8] : mix([44, 34, 26], [186, 148, 98], lit ? .55 + .45 * hash(bay, 77) : .25));
});
// Glass of the vault, 8 m square: a fine grid with a heavier rib on two sides.
cell('vault', 312, 0, 124, 116, (u, v, i, j) => {
  const rib = i < 4 || j < 2, line = i % 20.7 < 1.4 || j % 19.4 < 1.4, tone = hash(floor(i / 20.7), floor(j / 19.4) + 9);
  return pair(rib ? [134, 144, 148] : line ? [106, 118, 124] : mix([56, 71, 79], [68, 84, 92], tone), rib || line ? [44, 40, 32] : mix([92, 82, 62], [150, 132, 96], tone));
});
// Pale roof sheet as in an aerial view of January 2026 (it was green before), 20 m square, with laps, stains and worn patches.
cell('sheet', 312, 120, 124, 116, (u, v, i, j) => {
  const n = hash(i >> 4, j >> 4), m = hash(i >> 1, j >> 1), lap = j % 29 < 1;
  return pair(mix([196, 193, 186], [214, 212, 206], .55 * n + .45 * m).map(c => c * (lap ? .86 : hash(i >> 3, (j >> 3) + 50) > .985 ? .9 : 1)), [7, 7, 7]);
});
cell('teal', 440, 0, 60, 60, (u, v, i, j) => pair(i % 15 < 1.5 || j % 15 < 1.5 ? [176, 206, 200] : mix([44, 140, 126], [72, 172, 154], hash(i >> 4, j >> 4)), i % 15 < 1.5 || j % 15 < 1.5 ? [30, 36, 34] : [22, 60, 54]));
// Doors of 2 m each in a lit hall, 12 m by 4.3 m, and the louvres of the roof plant.
cell('lobby', 0, 132, 248, 84, (u, v, i, j) => {
  const a = i % 41.4, post = a < 2 || abs(a - 21) < .8 || (j > 15 && j < 18), lamp = j < 11 && j > 7 && a > 8 && a < 33, stand = hash(floor(i / 14), 6) > .6 && v > .4 && v < .9;
  const day = lamp ? [240, 238, 226] : post ? [150, 156, 154] : j < 12 ? [120, 124, 118] : stand ? [106, 88, 62] : v > .9 ? [84, 82, 76] : mix([104, 112, 106], [52, 56, 54], v);
  return pair(day, post ? [30, 30, 28] : lamp ? [250, 238, 206] : mix([170, 152, 118], [70, 62, 50], v));
});
// Granite foot, 6 m by 3 m.
cell('concrete', 124, 220, 124, 34, (u, v, i, j) => pair([164, 162, 155].map(c => c * (i % 31 < 1 || j % 17 < 1 ? .84 : .95 + .08 * hash(i >> 2, j >> 2))), [4, 4, 4]));
cell('grate', 0, 220, 120, 24, (u, v, i, j) => pair(i % 5 < 2 || j % 6 < 1 ? [112, 116, 112] : [46, 52, 50], [6, 7, 7]));

// Block paving, 10/3 m square in the middle of its cell. The pattern runs on round it, so that far away no colour of the neighbours gets in.
cell('paver', 437, 64, 74, 124, (u, v, i, j) => {
  const X = (i + 49) % 56, Y = (j + 24) % 56, row = floor(Y / 7), m = (X + (row % 2) * 7) % 56, line = m % 14 < 1 || Y % 7 < 1;
  return pair(mix([146, 142, 134], [168, 162, 152], hash(floor(m / 14), row)).map(c => c * (line ? .84 : .97 + .06 * hash(X, Y))), [4, 4, 4]);
});
cell('leaves', 252, 206, 56, 32, (u, v, i, j) => pair(mix([38, 54, 26], [92, 110, 58], .55 * hash(i, j + 31) + .45 * hash(i >> 2, (j >> 2) + 1)), [4, 6, 3]));
// Mouth of the car park, 8 m by 3.6 m: lamps in rows going down, a yellow and black height bar.
cell('garage', 440, 192, 60, 46, (u, v, i, j) => {
  const bar = j > 4 && j < 9, deep = abs(u - .5) * 2, lamp = j > 12 && j < 26 && j % 5 < 1.5 && abs(deep - .55 + (26 - j) * -.012) < .09, kerb = v > .8 && deep > .8;
  const day = bar ? (floor((i + j) / 5) % 2 ? [214, 172, 44] : [38, 36, 34]) : lamp ? [226, 228, 214] : kerb ? [150, 146, 134] : mix([62, 62, 60], [26, 27, 28], min(1, v < .5 ? v * 2 : (1 - v) * 1.6));
  return pair(day, lamp ? [236, 236, 214] : day.map(c => c * .45));
});

const area = pts => pts.reduce((s, [a, b], i) => { const [c, d] = pts[(i + 1) % pts.length]; return s + a * d - b * c; }, 0);
const clockwise = pts => area(pts) > 0 ? pts : pts.slice().reverse();
const wallTile = (s, l, r, y, Y, d = 0) => { for (let b = y; b < Y - .02; b += 6.2) tiled(s, l, r, b, min(Y, b + 6.2), d, 'wall', 12, 6.2); };
const ring = local(plan).map(([a, b]) => [a + x, b + z]);
const south = i => i >= 15 && i <= 25, curve = i => i >= 8 && i < 15, west = i => i === 26 || i === 28 || i === 30;
// A window strip in a shallow recess with the two red wedges over it.
function bay(s, m) {
  const w = 1.65, y = STREET + 5.2, Y = EAVE - 6, d = -.45;
  for (let b = y; b < Y - .02; b += 12) put(s, m - w, m + w, b, min(Y, b + 12), d, 'strip', 0, 1, 0, (min(Y, b + 12) - b) / 12);
  s.cap(m - w, m + w, y, d, 0, uv('white')); s.cap(m - w, m + w, Y, 0, d, uv('grey'));
  s.end(m - w, y, Y, 0, d, uv('red')); s.end(m + w, y, Y, d, 0, uv('red'));
  for (const g of [-1, 1]) { // wedges, narrow at the foot
    const a = m + g * .35, b = m + g * 3.1, c = m + g * 1.75, e = m + g * .35, lo = Y + 1, hi = Y + 3.7;
    const q = [[a, lo], [a, hi], [b, hi], [c, lo]].map(([p, h]) => s.p(p, h, .06));
    face(g > 0 ? q : [q[3], q[2], q[1], q[0]], uv('red'));
  }
}
ring.forEach((p, i) => {
  const e = ring[(i + 1) % ring.length], s = strip(p, e), l = s.length, y0 = (south(i) ? max(STREET, G((p[0] + e[0]) / 2, (p[1] + e[1]) / 2)) : STREET) + 1.2;
  const n = l < 9 ? 0 : south(i) && l > 25 ? 4 : south(i) ? 1 : curve(i) ? 1 : west(i) ? round(l / 12) : 0, step = l / max(1, n), w = 1.65;
  tiled(s, 0, l, STREET - 6, y0, .12, 'concrete', 6, 3);
  s.cap(0, l, y0, 0, .12, uv('white'));
  if (!n) wallTile(s, 0, l, y0, EAVE);
  else {
    const y = STREET + 5.2, Y = EAVE - 6;
    wallTile(s, 0, l, Y, EAVE);
    for (let q = 0; q <= n; q++) {
      const a = q ? (q - .5) * step + w : 0, b = q < n ? (q + .5) * step - w : l;
      wallTile(s, a, b, y0, Y);
      if (q < n) { wallTile(s, b, b + 2 * w, y0, y); bay(s, (q + .5) * step); }
    }
  }
  // doors to the street in two of the steps
  if (i === 19 || i === 23) {
    const foot = min(...[-9, 9].map(d => G(p[0] + (e[0] - p[0]) * (.5 + d / l), p[1] + (e[1] - p[1]) * (.5 + d / l)))), Y = foot + 4.6;
    put(s, l / 2 - 9, l / 2 + 9, foot, Y, .16, 'lobby', 0, 1);
    s.extrusion(l / 2 - 10, l / 2 + 10, Y, Y + .5, 0, 3.2, uv('truss'));
    for (const d of [-9.4, -3.2, 3.2, 9.4]) { const q = s.p(l / 2 + d, 0, 2.9); beam([q[0], G(q[0], q[2]) - .2, q[2]], [q[0], Y, q[2]], .22, 'truss', 6); }
  }
  if (i === 17) { // car park
    const m = l * .505, y = G(...at([-97, -126.4])) - .15;
    put(s, m - 4, m + 4, y, y + 3.6, .15, 'garage', 0, 1);
    s.extrusion(m - 4.4, m + 4.4, y + 3.6, y + 4.1, 0, .7, uv('ridge'));
    for (const d of [-4.2, 4.2]) s.extrusion(m + d - .2, m + d + .2, y, y + 3.6, 0, .5, uv('ridge'));
  }
  // parapet
  s.extrusion(0, l, EAVE - .02, EAVE + .75, -.4, .14, uv('white'));
});
// Roof coat in squares of 20 m, so the drawing keeps its scale: triangles of the outline cut along the grid.
{
  const cut = (poly, axis, line, side) => poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length], a = (p[axis] - line) * side, b = (q[axis] - line) * side, o = a >= 0 ? [p] : [];
    if (a * b < 0) o.push(p.map((v, n) => v + (q[n] - v) * a / (a - b)));
    return o;
  });
  const [m0, , m2] = uv('sheet'), T = 20;
  for (const tri of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), [])) {
    const t = tri.map(i => ring[i]), lo = [0, 1].map(a => floor(min(...t.map(p => p[a])) / T)), hi = [0, 1].map(a => floor(max(...t.map(p => p[a])) / T));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) {
      const c = [[0, i * T, 1], [0, i * T + T, -1], [1, j * T, 1], [1, j * T + T, -1]].reduce((q, a) => q.length ? cut(q, ...a) : q, t);
      for (let n = 1; n < c.length - 1; n++) {
        const f = clockwise([c[0], c[n], c[n + 1]]).reverse();
        if (Math.abs(area(f)) > .02) face(f.map(([a, b]) => [a, EAVE, b]), f.map(([a, b]) => [m0[0] + (m2[0] - m0[0]) * (a / T - i), m0[1] + (m2[1] - m0[1]) * (b / T - j)]));
      }
    }
  }
}

// Vault over the hall: a barrel with a rounded end at both sides.
const V = 14;
const shell = (u, t) => { const [a, b] = at(along(u, HALF * cos(t))); return [a, CURB + RISE * sin(t), b]; };
const lengths = round((END1 - END0) / 8);
for (let q = 0; q < lengths; q++) for (let i = 0; i < V; i++) {
  const a = END0 + (END1 - END0) * q / lengths, b = END0 + (END1 - END0) * (q + 1) / lengths, t = PI * i / V, T = PI * (i + 1) / V;
  face([shell(a, t), shell(a, T), shell(b, T), shell(b, t)], uv('vault', 0, 1, (i % 2) / 2, (i % 2 + 1) / 2));
}
for (const [u0, g] of [[END0, -1], [END1, 1]]) for (let i = 0; i < V; i++) for (let j = 0; j < 6; j++) {
  const spot = (a, e) => { const [px, pz] = at(along(u0 + g * HALF * cos(e) * sin(a), HALF * cos(e) * cos(a))); return [px, CURB + RISE * sin(e), pz]; };
  const a = PI * i / V, b = PI * (i + 1) / V, e = PI / 2 * j / 6, f = PI / 2 * (j + 1) / 6, c = uv('vault', 0, 1, (j % 2) / 2, (j % 2 + 1) / 2);
  const q = j < 5 ? [spot(a, e), spot(a, f), spot(b, f), spot(b, e)] : [spot(a, e), spot(a, PI / 2), spot(b, e)];
  const w = g < 0 ? q.reverse() : q;
  face(w, w.length === 4 ? c : c.slice(0, 3));
}
// curb round the glass
const capsule = grow => { const o = [], r = HALF + grow; for (let i = 0; i <= 10; i++) o.push(along(END1 + r * sin(PI * i / 10), r * cos(PI * i / 10))); for (let i = 0; i <= 10; i++) o.push(along(END0 - r * sin(PI * i / 10), -r * cos(PI * i / 10))); return o; };
const curb = clockwise(capsule(1.6).map(at));
curb.forEach((p, i) => { const s = strip(p, curb[(i + 1) % curb.length]); s.surface(0, s.length, EAVE, CURB, 0, uv('white')); s.cap(0, s.length, CURB, -2, 0, uv('truss')); });
// the red spine along the top
const spine = [[END0, .8], [END1, .8], [END1, -.8], [END0, -.8]].map(([u, w]) => at(along(u, w)));
const S = clockwise(spine); S.forEach((p, i) => { const s = strip(p, S[(i + 1) % 4]); s.surface(0, s.length, CURB + RISE - .3, CURB + RISE + .5, 0, uv('ridge')); });
roof(S, CURB + RISE + .5, uv('ridge').slice(0, 3));

// White steel frame that stands on the south edge.
const F0 = at([-146.5, -127.5]), F1 = at([-82.5, -137.8]), fl = hypot(F1[0] - F0[0], F1[1] - F0[1]), dx = (F1[0] - F0[0]) / fl, dz = (F1[1] - F0[1]) / fl;
const post = (s, h, d) => [F0[0] + dx * s + dz * d, EAVE + h, F0[1] + dz * s - dx * d], bays = 13;
for (const d of [0, 2.6]) {
  for (const h of [.6, 4.8, 9]) beam(post(0, h, d), post(fl, h, d), .28, 'truss');
  for (let i = 0; i <= bays; i++) beam(post(fl * i / bays, 0, d), post(fl * i / bays, 9, d), .24, 'truss');
}
detail(() => {
  for (let i = 0; i < bays; i++) for (const [h, H] of [[.6, 4.8], [4.8, 9]]) { const f = (i % 2 ? h : H), g = (i % 2 ? H : h); beam(post(fl * i / bays, f, 0), post(fl * (i + 1) / bays, g, 0), .16, 'truss', 3); }
  for (let i = 0; i <= bays; i++) for (const h of [4.8, 9]) beam(post(fl * i / bays, h, 0), post(fl * i / bays, h, 2.6), .16, 'truss', 3);
});

// Sloping green glass on the west wing, on white walls and struts.
{
  const [a, b, c, d] = [[-297.6, -242], [-286.6, -207.4], [-266, -213.8], [-277, -248.4]].map(at), lo = EAVE + 2.5, hi = EAVE + 11, P = (p, h) => [p[0], h, p[1]];
  const base = clockwise([a, b, c, d]);
  base.forEach((p, i) => { const s = strip(p, base[(i + 1) % 4]); wallTile(s, 0, s.length, EAVE, lo); });
  const glass = [P(d, lo), P(c, lo), P(b, hi), P(a, hi)], both = (q, n) => { face(q, uv(n)); face(q.slice().reverse(), uv(n)); };
  both(glass, 'teal');
  for (let i = 0; i <= 5; i++) { const m = (p, q) => p.map((v, n) => v + (q[n] - v) * i / 5), e = m(a, b), f = m(d, c); beam(P(e, lo), P(e, hi), .3, 'truss'); beam(P(f, lo), P(e, hi), .2, 'truss', 3); }
  beam(P(a, hi), P(b, hi), .4, 'truss'); beam(P(a, (lo + hi) / 2), P(b, (lo + hi) / 2), .25, 'truss');
}
// Plant on the roof.
detail(() => {
  for (const [u, w, a, b, h] of [[170, -33, 5, 3, 2.4], [96, -35, 4, 4, 2.8], [40, -34, 6, 3, 2.2], [178, 40, 6, 3, 1.9], [128, 47, 4, 4, 2.4], [30, 44, 7, 3, 2.1], [6, 30, 5, 5, 3]]) {
    const q = clockwise([[u, w], [u + a, w], [u + a, w + b], [u, w + b]].map(v => at(along(...v))));
    box(q, EAVE, EAVE + h, 'grate', 'grey');
  }
  for (const [w, u0, u1] of [[-36, 50, 90], [-37.5, 104, 160], [43, 60, 118]]) beam([...at(along(u0, w))].flatMap((v, i) => i ? [EAVE + .5, v] : [v]), [...at(along(u1, w))].flatMap((v, i) => i ? [EAVE + .5, v] : [v]), .5, 'grey', 5);
});

// Glass tunnel over the head of the long bridge, and the way in behind it.
const A = [-70.7, -131.9], D = [.379, .9254], N = [D[1], -D[0]], TUBE = 30, R = 5.7;
const tube = (s, t, r = R) => { const o = r * cos(t), [a, b] = at([A[0] + D[0] * s + N[0] * o, A[1] + D[1] * s + N[1] * o]); return [a, DECK(A[1] + D[1] * s) + 1.6 + r * .7 * sin(t), b]; };
for (let q = 0; q < 5; q++) for (let i = 0; i < 9; i++) {
  const a = TUBE * q / 5 - .4, b = TUBE * (q + 1) / 5 - .4, t = PI * i / 9, T = PI * (i + 1) / 9;
  const f = [tube(a, t), tube(a, T), tube(b, T), tube(b, t)];
  k.pane(f, 'skin'); k.pane(f.slice().reverse(), 'skin');
}
for (let q = 0; q <= 5; q++) { const s = TUBE * q / 5 - .4; for (let i = 0; i < 9; i++) beam(tube(s, PI * (i - .06) / 9, R + .1), tube(s, PI * (i + 1.06) / 9, R + .1), q === 5 ? .7 : .3, 'truss', q === 5 ? 4 : 3); for (const t of [0, PI]) { const f = tube(s, t); beam([f[0], f[1] - 1.8, f[2]], f, .4, 'truss'); } }
{
  const s = strip(ring[15], ring[16]), m = s.length * .79, y = DECK(-131);
  put(s, m - 5.2, m + 5.2, y, y + 4.6, .1, 'lobby', 0, .87);
}

// The street side: paving from the wall to the pavement, cut along the triangles of the ground so that none shows through.
detail(() => {
  const T = 10 / 3, c = uv('paver', .1, .9, 88 / 120, 32 / 120);
  const lap = (poly, tri) => tri.reduce((q, a, i) => { // part of poly inside a triangle that runs clockwise on the map
    const b = tri[(i + 1) % 3], side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    return q.flatMap((p, n) => { const r = q[(n + 1) % q.length], g = side(p), h = side(r), o = g >= 0 ? [p] : []; if (g * h < 0) o.push(p.map((v, m) => v + (r[m] - v) * g / (g - h))); return o; });
  }, poly);
  const wall = plan.slice(17, 27).reverse().map(([a, b]) => [a, b - .3]); // from the west end to the car park road
  const yards = [
    [...wall.slice(0, 9), [-101, -125.8], [-101, -122.4], [-86, -123.6], [-80, -121.6], [-76, -114.6], [-138, -103.7], [-158, -104.3], [-186, -105.3], [-255.8, -106]],
    [[-66.5, -133.3], [-46.7, -139.5], [-34.5, -128.2], [-68.6, -116.4], [-72.2, -121]],
  ];
  for (const yard of yards) {
    const pts = yard.map(at);
    for (const t of ShapeUtils.triangulateShape(pts.map(p => new Vector2(...p)), [])) {
      const f = t.map(i => pts[i]), P = area(f) > 0 ? f : f.reverse(), [x0, x1, z0, z1] = [0, 0, 1, 1].map((a, i) => (i % 2 ? max : min)(...P.map(p => p[a])));
      for (let i = floor(x0 / T); i * T < x1; i++) for (let j = floor(z0 / T); j * T < z1; j++) {
        const a = i * T, b = j * T;
        for (const cut of [[[a, b], [a + T, b], [a, b + T]], [[a + T, b], [a + T, b + T], [a, b + T]]]) {
          const q = lap(P, cut);
          for (let n = 1; n < q.length - 1; n++) {
            const g = [q[0], q[n + 1], q[n]]; if (abs(area(g)) < .02) continue;
            face(g.map(([v, w]) => [v, G(min(a + T - 1e-6, v), min(b + T - 1e-6, w)) + .06, w]), g.map(([v, w]) => [c[0][0] + (c[2][0] - c[0][0]) * (v - a) / T, c[0][1] + (c[2][1] - c[0][1]) * (w - b) / T]));
          }
        }
      }
    }
  }
  // clipped hedges in low granite beds along the wall
  for (const [i, m, M] of [[17, 27, 37.5], [19, 1.5, 8], [21, 2, 12], [21, 15, 25], [21, 28, 37.5], [23, 1.5, 8], [25, 2, 15], [15, 4, 12], [15, 15, 27]]) {
    const s = strip(ring[i], ring[i + 1]), l = min(M, s.length - 1), n = Math.ceil((l - m) / 3.4), g = (l - m) / n;
    for (let q = 0; q < n; q++) {
      const quad = (lo, hi, d, D) => clockwise([[lo, d], [hi, d], [hi, D], [lo, D]].map(([u, w]) => { const p = s.p(u, 0, w); return [p[0], p[2]]; })), o = quad(m + g * q, m + g * (q + 1), .5, 1.9), y = min(...o.map(p => G(...p)));
      box(o, y - .3, y + .45, 'concrete', 'grey'); box(quad(m + g * q + (q ? 0 : .16), m + g * (q + 1) - (q < n - 1 ? 0 : .16), .66, 1.74), y + .45, y + 1.05, 'leaves');
    }
  }
});

const asset = await pack(k, k.png);
const flat = pts => pts.map(([a, b]) => [+(a - x).toFixed(2), +(b - z).toFixed(2)]);
const coll = [{ pts: flat(ring), low: STREET - 8, h: EAVE }, { pts: flat(clockwise(capsule(-4).filter((_, i) => i % 2 === 0).map(at))), low: EAVE - 1, h: CURB + RISE * .55 }];
const block = (pts, h, color) => { const [a, b, , d] = pts.map(at), w = hypot(b[0] - a[0], b[1] - a[1]), e = hypot(d[0] - a[0], d[1] - a[1]), c = pts.map(at)[2];
  return [(b[0] + d[0]) / 2 - x, -8, (b[1] + d[1]) / 2 - z, w, h + 8, e, atan2(-(b[1] - a[1]) / w, (b[0] - a[0]) / w), color].map((v, i) => i < 7 ? +v.toFixed(3) : v); };
const oblong = (u0, u1, w0, w1) => [[u1, w0], [u0, w0], [u0, w1], [u1, w1]].map(p => along(...p));
console.log(site.id, { tris: asset.tris, low: asset.low, bytes: asset.buffer.length, gzip: gzipSync(asset.buffer).length, STREET, EAVE });
if (process.argv.includes('--raw')) { (await import('node:fs')).writeFileSync(process.argv.at(-1), asset.buffer); process.exit(); }
installSlab(site, asset, coll, [block(oblong(0, 205, -62, 60), EAVE, 0xcac9c4), block(oblong(4, 180, -26, 26), CURB + RISE * .7, 0x6d7f86), block(oblong(18, 166, -14, 14), CURB + RISE - .3, 0x6d7f86)], [2, 1, 1]);
pruneSigns(site.tile);
