// Chapel of Andong Church, 1937: granite building of two floors under one low gable, the hall upstairs, reached by open stairs on the front.
// Documented: stone walls, timber floor of the upper storey, roof trusses, 679.2 square metres; two storeys built in 1937 and no bell tower,
// only a small stone cross on the peak of the gable (Encyclopedia of Korean Culture).
// From photographs: three wide arches carry a balcony, two stairs run down from it along the front, two doors with round white hoods and three
// arched windows above, corner piers with caps, square windows in the gable, ivy over nearly all walls, arched windows between piers on the sides.
// The map has no outline here. The chapel fills the gap between the mapped centenary hall on its right and the mapped house on its left and
// takes their common heading; 15.8 by 21.5 m on two floors gives the published area.
import { finish, start } from './parts-site.mjs';
import { box, coping, fill, pierce, round_, rubble, surround } from '../churches-east/parts-walls.mjs';
import { glaze, leaves } from '../churches-east/parts-openings.mjs';
import { cross, gable } from '../churches-east/parts-roofs.mjs';
import { flight, handrail } from '../churches-east/parts-yard.mjs';
import { ivy } from './parts-ivy.mjs';
import { bush, oldTree } from './parts-yard.mjs';

const at = { lat: 36.567407, lon: 128.725745, ry: 0.283 };
const { k } = start({ ...at, seed: 654 }), { PI, abs, cos, sin } = Math;
const STONE = '#a89f8c', TONES = ['#b3a993', '#9f9581', '#a79c88', '#938a78', '#bbb19c'], TRIM = '#c4bcab', SASH = '#dfe3e2', PALE = '#b9d3dc', RAIL = '#e9ebea';
const X = 7.9, ZF = 9.75, ZB = -11.75, FL = -0.85, U = 2.7, EAVE = 6.75, PITCH = 0.42, RIDGE = EAVE + X * PITCH, DEEP = -4;
const pane = { d: 0.24, frame: SASH, glass: '#5b7986', edge: 0.08, bar: 0.05 };

// ---- front wall -----------------------------------------------------------------------------------------------------
const front = k.at(0, ZF), top = u => RIDGE + 0.42 - abs(u) * PITCH;
const doors = [-3.1, 3.1].map(u => round_(u, U, 1.7, 2.75)), lights = [round_(0, U + 0.55, 2.1, 2.45), round_(-5.5, U + 0.6, 1.2, 2.1), round_(5.5, U + 0.6, 1.2, 2.1)];
const attic = [box(-0.52, 7.05, 0.9, 1.5), box(0.52, 7.05, 0.9, 1.5)], entry = [box(-0.95, FL, 1.5, 2.45), box(0.95, FL, 1.5, 2.45)], side = [box(-3.5, FL + 0.8, 1.4, 1.6), box(3.5, FL + 0.8, 1.4, 1.6)], small = [box(-5.85, FL + 1.1, 0.75, 1), box(5.85, FL + 1.1, 0.75, 1)];
const holes = [...doors, ...lights, ...attic, ...entry, ...side, ...small], F = [[-X, DEEP], [X, DEEP], [X, top(X)], [0, top(0)], [-X, top(X)]];
pierce(front, F, holes, STONE, { t: 0.32, reveal: TRIM });
const bare = [[-6.1, 5.2], [6.1, 5.2], [6.1, top(6.1)], [0, top(0)], [-6.1, top(6.1)]];
rubble(front, bare, holes, { h: 0.4, w: 0.72, tones: TONES, d: 0.03 });
for (const P of [...doors, ...lights]) surround(front, P, 0.2, 0.05, TRIM);
lights.forEach((P, i) => glaze(front, P, { ...pane, nv: i ? 2 : 4, nh: i ? 4 : 5, lit: !i, glass: i ? PALE : '#8aa3a6' }));
attic.forEach((P, i) => glaze(front, P, { ...pane, nv: 2, nh: 3, lit: i > 0 })); [...side, ...small].forEach((P, i) => glaze(front, P, { ...pane, nv: 2, nh: 2, lit: i === 1 }));
for (const u of [-3.1, 3.1]) { fill(front, round_(u, U, 1.7, 2.75), -0.26, '#93a7a6', 1); leaves(front, u, U, 1.6, 2.02, { d: 0.22, hex: '#e4e4de', panels: [[0.06, 0.4, 'panel'], [0.46, 0.94, 'glass']] }); front.box(u - 0.82, u + 0.82, U + 2.02, U + 2.12, -0.24, -0.12, SASH, { skip: 'n' }); for (const s of [-0.4, 0, 0.4]) front.box(u + s - 0.025, u + s + 0.025, U + 2.12, U + 2.62, -0.24, -0.18, SASH, { skip: 'nbt' }); }
for (const u of [-0.95, 0.95]) leaves(front, u, FL, 1.5, 2.45, { d: 0.26, hex: '#4a4e4f', panels: [[0.06, 0.3, 'panel'], [0.36, 0.95, 'glass']], glass: '#2b3336' });
coping(front, [[-X - 0.1, top(X + 0.1)], [0, top(0)], [X + 0.1, top(X + 0.1)]], 0.2, -0.42, 0.1, TRIM);
k.box(-0.32, 0.32, top(0) + 0.05, top(0) + 0.5, ZF - 0.45, ZF + 0.12, TRIM); cross(k, 0, ZF - 0.16, top(0) + 0.5, 0.95, TRIM, { t: 0.1, arm: 0.34 });

// Round hoods over the two doors: a thin barrel that stands out of the wall.
for (const u of [-3.1, 3.1]) {
  const r = 1.12, y = U + 1.92, n = 10, z = 1.15, P = (i, q, d) => { const a = PI * (0.04 + 0.92 * i / n); return [u + q * cos(a), y + q * sin(a), d]; };
  for (let i = 0; i < n; i++) {
    front.poly([P(i, r, z), P(i, r, 0), P(i + 1, r, 0), P(i + 1, r, z)], '#eceeed'); front.poly([P(i, r - 0.09, 0), P(i, r - 0.09, z), P(i + 1, r - 0.09, z), P(i + 1, r - 0.09, 0)], '#cfd4d5');
    front.poly([P(i, r - 0.09, z), P(i, r, z), P(i + 1, r, z), P(i + 1, r - 0.09, z)], '#f4f5f3');
  }
  for (const s of [1, -1]) front.beam([u + s * r * 0.97, y - 0.42, 0], [u + s * r * 0.97, y + 0.12, z - 0.05], 0.06, 0.07, '#e4e7e6');
}

// ---- corner piers, porch on three arches, balcony, stairs -----------------------------------------------------------
const PX = 5.35, ZP = 2.55, green = (u, y) => y < 5.75 + abs(u) * 0.2 + sin(u * 3) * 0.25;
for (const s of [-1, 1]) {
  const u = s * 7.1, f = front.at(0, 0.34); front.box(u - 0.8, u + 0.8, DEEP, 7.5, -0.5, 0.34, STONE, { skip: 'n' });
  front.box(u - 0.92, u + 0.92, 7.5, 7.72, -0.62, 0.46, TRIM, { skip: '' }); front.box(u - 0.6, u + 0.6, 7.72, 8.02, -0.4, 0.2, TRIM); front.cyl(u, -0.1, 8.02, 8.4, 0.24, 0.06, 6, TRIM, { cap: true });
  ivy(f, box(u, -1.4, 1.6, 8.85), []); ivy(k.at(s * 7.9, ZF - 0.08, s * PI / 2), box(0, -1.4, 0.84, 8.8), []);
}
const arches = [round_(0, FL, 2, 2.75, { rise: 0.75, n: 11 }), round_(-3.2, FL, 3.4, 2.95, { rise: 1.35, n: 13 }), round_(3.2, FL, 3.4, 2.95, { rise: 1.35, n: 13 })], porch = k.at(0, ZF + ZP);
pierce(porch, box(0, DEEP, 2 * PX, U + 0.12 - DEEP), arches, STONE, { t: 0.55, reveal: TRIM });
for (const P of arches) surround(porch, P, 0.3, 0.04, TRIM);
for (const s of [-1, 1]) { const f = k.at(s * PX, ZF + ZP / 2, s * PI / 2); fill(f, box(0, DEEP, ZP, U + 0.12 - DEEP), 0, STONE); }
k.box(-PX, PX, U - 0.35, U, ZF, ZF + ZP - 0.02, '#b8b1a2', { skip: 'nsew', low: 0.5 }); porch.box(-PX - 0.08, PX + 0.08, U + 0.02, U + 0.16, -0.5, 0.08, TRIM, { skip: '' });
k.poly([[-PX, FL, ZF + ZP], [PX, FL, ZF + ZP], [PX, FL, ZF], [-PX, FL, ZF]], '#8d877a');
ivy(porch, box(0, -1.2, 2 * PX, U + 1.15), arches.map(P => P.map(([x, y]) => [x + Math.sign(x) * 0.02, y + 0.12])), { cell: 0.52 });
const hs = 5.6, foot = -1.18; // stairs fall outwards from both ends of the balcony
for (const s of [-1, 1]) {
  flight(k.at(s * PX, ZF + 1.5, s * PI / 2), -0.75, 0.75, 0, U, foot, { rise: 0.194, tread: 0.28, hex: '#b1aa9b', cheekHex: STONE, deep: 2.5 });
  const x = v => s * (PX + v), z = ZF + 2.32; handrail(k, [[x(hs), foot, z], [x(0), U, z], [s * PX, U + 0.1, ZF + ZP - 0.1], [s * 0.01, U + 0.1, ZF + ZP - 0.1]], { h: 0.95, hex: RAIL, r: 0.028, step: 1.25 });
  ivy(k.at(s * (PX + hs / 2 - 0.4), ZF + 2.26), [[-hs / 2 + 0.4, foot], [hs / 2 - 0.4, foot], [s > 0 ? -hs / 2 + 0.4 : hs / 2 - 0.4, U - 0.5]], []);
}
ivy(front, F.map(([x, y]) => [x * 0.79, Math.max(y, -1.2)]), [...holes, [[-PX, -4], [PX, -4], [PX, U + 0.1], [-PX, U + 0.1]]], { cover: green });

// ---- long sides: piers, arched windows above, square ones below, ivy ------------------------------------------------
const L = (ZF - ZB) / 2, zc = (ZF + ZB) / 2, N = 8, W = 2 * L / N;
for (const s of [1, -1]) {
  const f = k.at(s * X, zc, s * PI / 2), at = i => -L + W * (i + 0.5), up = Array.from({ length: N }, (_, i) => round_(at(i), U + 0.75, 1.05, 2.35)), low = Array.from({ length: N }, (_, i) => box(at(i), 0.85, 1.05, 1.15)), P = box(0, DEEP, 2 * L, EAVE - DEEP);
  pierce(f, P, [...up, ...low], STONE, { t: 0.3, reveal: TRIM });
  up.forEach((H, i) => glaze(f, H, { ...pane, nv: 2, nh: 4, lit: i % 3 === 1 })); low.forEach((H, i) => glaze(f, H, { ...pane, nv: 2, nh: 2, lit: i === 5 }));
  for (let i = 1; i < N; i++) { const u = -L + W * i; f.box(u - 0.24, u + 0.24, DEEP, EAVE - 0.7, 0, 0.26, STONE, { skip: 'nb' }); }
  ivy(f, box(0, -1.2, 2 * L, EAVE + 0.8), [...up, ...low], { cell: 0.66, thick: 0.3, cover: (u, y) => sin(u * 1.7 + s) + cos(y * 1.3 + u) < 1.55 });
}
const back = k.at(0, ZB, PI), rear = [box(-5, 3.3, 1.1, 1.8), box(5, 3.3, 1.1, 1.8)];
pierce(back, [[-X, DEEP], [X, DEEP], [X, EAVE], [0, RIDGE], [-X, EAVE]], rear, STONE, { t: 0.3 }); rear.forEach(P => glaze(back, P, { ...pane, nh: 3 }));
gable(k, { X: X + 0.5, z0: ZB - 0.4, z1: ZF - 0.4, eave: EAVE - 0.5 * PITCH + 0.12, ridge: RIDGE + 0.12, hex: '#565a5c', seam: '#666b6d', pitch: 0.95, soffit: '#a69e90', fascia: '#cfcabd', cap: '#484c4e' });

// ---- in front: a step across the porch, hedges, shrubs, a pine ------------------------------------------------------
flight(k, -PX - 0.2, PX + 0.2, ZF + ZP, FL, -1.3, { rise: 0.16, tread: 0.36, hex: '#b9b3a6', deep: 2 });
for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) bush(k, s * (6.7 + i * 1.25), ZF + 3.35, -1.35, 0.78, { h: 0.6, seed: 4 + i, sub: 1 }); }
bush(k, -6.2, ZF + 3.1, -1.3, 0.55, { h: 1.05, seed: 9, sub: 1 });
oldTree(k, -11.6, ZF + 3.4, -1.6, { h: 9, r: 2.5, girth: 0.24, bark: '#7a5a45', seed: 4, shadeHex: '#2c4527', midHex: '#44653a', sunHex: '#6c8a4f' });

await finish(k, {
  id: 'andong-church-chapel', name: '안동교회 예배당', en: 'Andong Church Chapel', gu: '안동', enGu: 'Andong', ...at, town: true, night: 1.1,
  footprint: [[-9.4, -13], [9.4, -13], [9.4, 9.6], [11.4, 9.6], [11.4, 14.2], [-12.4, 14.2], [-12.4, 9.6], [-9.4, 9.6]],
  coll: [[-X, X, ZB, ZF + 0.3, EAVE], [-PX - hs, PX + hs, ZF, ZF + ZP, 1.6]],
  notes: 'Chapel modelled from the Korea Heritage Service open API (https://www.khs.go.kr), record 79-0006540000000-37: stone walls, two floors, 679.2 square metres (its timber floor and roof trusses are inside and not modelled). Two storeys of granite finished in 1937, the low gable with a small stone cross and the absence of a bell tower follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0076601). The porch of three arches, balcony, stairs, hooded doors, windows, corner piers and ivy are read from the official photographs. The map has no outline here: the model stands on the official point between the two mapped neighbours and takes their heading. Estimated: plan of 15.8 by 21.5 m (chosen to fit the area), heights, number of side windows, rear wall, roof colour and planting.',
});
