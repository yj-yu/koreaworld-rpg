// Punghwaru, gate pavilion of the county school of Anseong: eleven bays by one, the longest of its kind, rebuilt between 1630 and 1660.
// Documented: 11 by 1 bays, passage below and floor above, closed to the valley and open to the school yard behind, built into the slope so that
// the upper floor lies little above the yard, lower posts with adze marks, twin windows with a post between the leaves.
// From the photographs: red frame, pink panels, green board leaves in every bay, barred openings below, gate in the middle bay with broad
// stone steps, name board under the eave, bare rafters over cambered beams inside, gable walls panelled in pink, red barge boards.
import { hall } from '../halls-south/parts-hall.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { underside } from '../halls2-south/parts-truss.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { gableTimbers } from '../houses/parts-range.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { KHS, finish, floor, lines, open, posts, quad, slab, stair } from './parts-site.mjs';
import { ceiling } from './parts-frame.mjs';
import { barred, twinWindow } from './parts-doors.mjs';
import { nameBoard } from './parts-names.mjs';

const at = { lat: 37.013731, lon: 127.276353, ry: -0.15 };
const RED = '#9c3b2c', PINK = '#d58f7f', LEAF = '#7f9c7a', GREEN = '#5f806a';
const { k, ground } = await open({ ...at, seed: 2092, wood: 'painted', tint: { timber: RED, timberDark: '#6b2a20', red: GREEN, redDark: '#8c3527', green: GREEN, greenHi: '#c9c3a4', ochre: '#c9b98c', board: PINK, soffit: '#a8b096' } });
const N = 11, B = 2.4, X = N * B / 2, Z = 1.55, L0 = 0.35, F = L0 + 2.15, YD = F - 0.62, r = 0.17, over = 1.25, rise = 1.55, xs = lines(Array(N).fill(B)), pad = X + 0.75;

// ---- frame of the upper floor with its long gable roof ------------------------------------------------------------------------
const h = hall(k, { bx: Array(N).fill(B), bz: [2 * Z], y: F - 0.05, H: 2.35, B: 0.22, r, beam: RED, zone: PINK, plateCol: GREEN, over, end: 0.95, rise, foot: 0.05, stone: null, colN: 7, roofing: { kind: 'matbae', lift: 0.25, rows: 2, pitch: 0.44, rafters: 0.52, gable: PINK, tip: '#c9c3a4' } });
eaveTiles(k, { EX: h.EX, EZ: h.EZ, eave: h.eave, lift: 0.25 }, { sides: 'sn', hex: '#a3a49c', pitch: 0.44 });
ceiling(k, h, { rise, span: [-X, X], wood: GREEN, plaster: '#d9d3c0', pitch: 0.6 });
const top = underside({ eave: h.eave, rise, EZ: h.EZ }, 0.34);
for (const x of xs) { // cambered beam over every pair of columns, a short block under the ridge
  const y = h.top + 0.02, P = [-Z, -Z * 0.45, Z * 0.45, Z], Y = [y, y + 0.2, y + 0.2, y];
  for (let i = 0; i < 3; i++) k.beam([x, Y[i], P[i]], [x, Y[i + 1], P[i + 1]], 0.22, 0.3, GREEN, { ends: '' });
  k.box(x - 0.16, x + 0.16, y + 0.35, top(0) - 0.12, -0.07, 0.07, RED, { skip: 'tb' });
}
k.beam([-X, top(0) - 0.16, 0], [X, top(0) - 0.16, 0], 0.18, 0.2, GREEN, { ends: '', top: false });
for (const s of [1, -1]) gableTimbers(k.at(s * (X + 0.66), 0, s * Math.PI / 2), { Z: Z + 0.1, plate: h.plate, ridge: h.eave + rise, out: 0.06, hex: RED, size: 0.14, collar: 0.38 });
for (const x of xs) for (const s of [1, -1]) { const f = k.at(x, 0, s > 0 ? 0 : Math.PI); f.box(-0.07, 0.07, h.top - 0.1, h.top + 0.16, Z, Z + 0.36, GREEN, { skip: 'nt', low: 0.6 }); quad(f, -0.045, 0.045, h.top - 0.04, h.top + 0.1, Z + 0.364, '#d8cfa8'); }

// ---- lower storey: posts, bars, gate -------------------------------------------------------------------------------------------
deck(k, [-X, X], [-Z, Z], F, { hex: '#9c8468', gap: 0.6, along: 'z', t: 0.18 });
for (const x of xs) for (const z of [-Z, Z]) { k.cyl(x, z, L0 - 0.1, L0 + 0.2, 0.31, 0.26, 7, '#a9a193', { cap: true, low: 0.75 }); k.cyl(x, z, L0 + 0.19, F - 0.05, 0.19, 0.18, 7, RED, { low: 0.75 }); }
for (const s of [1, -1]) k.beam([-X - 0.35, F - 0.22, s * Z], [X + 0.35, F - 0.22, s * Z], 0.2, 0.3, RED, { ends: 'both' });
for (const x of xs) k.beam([x, F - 0.3, -Z - 0.3], [x, F - 0.3, Z + 0.35], 0.18, 0.24, RED, { ends: 'both' });
xs.slice(1).forEach((x, i) => {
  const a = xs[i] + r, b = x - r, mid = i === 5, f = k.at(0, Z);
  twinWindow(f, a, b, F + 0.05, h.top - 0.34, { w: 1.24, sill: 0.42, head: 0.16, wood: RED, leaf: LEAF, panel: PINK, open: i === 8 });
  if (!mid) { barred(f, a, b, L0 + 0.62, F - 0.42, { wood: RED, step: 0.2, bar: 0.065 }); quad(f, a, b, L0 + 0.02, L0 + 0.56, 0.0, PINK); quad(f.at(0, 0, Math.PI), -b, -a, L0 + 0.02, L0 + 0.56, 0.02, PINK); }
});
for (const s of [1, -1]) k.at(s * (B / 2 - r), Z - 0.06, s > 0 ? 1.35 : -1.35).box(s > 0 ? -0.95 : 0, s > 0 ? 0 : 0.95, L0 + 0.06, F - 0.45, -0.035, 0.035, '#a5402f', { skip: '' }); // gate leaves stand open inwards
for (const s of [1, -1]) { // passage between two board walls, so that the store on either side stays shut
  const f = k.at(s * B / 2, 0, -s * Math.PI / 2); quad(f, -Z + 0.2, Z - 0.2, L0, F - 0.2, 0, '#8c3527');
}
// gable walls: pink panels cut by rails and posts above, bars below
for (const s of [1, -1]) {
  const f = k.at(s * X, 0, s * Math.PI / 2), hi = h.top - 0.34;
  quad(f, -Z, Z, F, hi, 0, PINK); quad(f.at(0, -0.04, Math.PI), -Z, Z, F, hi, 0, PINK);
  for (const y of [F + 0.08, F + 0.72, F + 1.36]) f.box(-Z + r, Z - r, y - 0.06, y + 0.06, 0, 0.08, RED, { skip: 'new' });
  barred(f, -Z + r, Z - r, L0 + 0.62, F - 0.42, { wood: RED, step: 0.22, bar: 0.065, dark: '#3a2a24' }); quad(f, -Z, Z, L0, L0 + 0.56, 0, PINK);
}
nameBoard(k, '風化樓', { y: h.top - 0.46, z: Z + 0.36, size: 0.44, lean: 0.3, ground: '#24211f', ink: '#ece6d6', rim: '#54382c' });

// ---- plinth in front, steps up to the gate, yard of the school behind ----------------------------------------------------------------
const rough = { size: 0.7, row: 0.26, hex: '#a49a89', amt: 0.24 }, zp = Z + 0.8, back = -Z - 0.75, deepZ = -6.6;
stoneFace(k.at(0, zp), -pad, pad, -1.1, L0, 0, { ...rough, deep: 4 }); floor(k, -pad, pad, -Z - 0.75, zp, L0, '#a7977c');
for (const s of [1, -1]) { // the frame of the west end runs the other way
  const f = k.at(s * pad, 0, s * Math.PI / 2), side = (z0, z1, lo, y) => stoneFace(f, s > 0 ? -z1 : z0, s > 0 ? -z0 : z1, lo, y, 0, { ...rough, deep: 4 }); side(back, zp, -1, L0); side(deepZ, back, L0 - 0.6, YD);
}
const gap = 1.25, front = stair(k, { x: 0, z: zp, w: 4.2, y1: L0 - 0.17, y0: ground(0, zp + 3.6) - 0.05, rise: 0.17, tread: 0.38, hex: '#8f897d' });
for (const s of [1, -1]) {
  stoneFace(k.at(s * (pad + gap) / 2, back), -(pad - gap) / 2, (pad - gap) / 2, L0 - 0.05, YD, 0, { ...rough, deep: 0 });
  floor(k, s > 0 ? gap : -pad, s > 0 ? pad : -gap, deepZ, back, YD, '#b9a88a');
  stoneFace(k.at(s * gap, (back + deepZ) / 2, -s * Math.PI / 2), -(back - deepZ) / 2, (back - deepZ) / 2, L0 - 0.05, YD, 0, { ...rough, deep: 0 });
}
quad(k, -gap, gap, L0, YD, deepZ + 0.05, '#8d8474'); const climb = Math.round((YD - L0) / 0.18), run = climb * 0.34;
const upYard = stair(k, { x: 0, z: back - run, turn: 0, w: 2 * gap, y1: YD, y0: L0, rise: 0.18, tread: 0.34, hex: '#a49a89' });
floor(k, -gap, gap, deepZ, back - run, YD, '#b9a88a');
quad(k, -pad, pad, YD - 1, YD, deepZ, '#8d8474');
const entry = stair(k, { x: -X + B * 1.5, z: -Z - 0.02, turn: Math.PI, w: 1.5, y1: F - 0.2, y0: YD, rise: 0.22, tread: 0.3, hex: '#a9a193' });
for (const s of [1, -1]) for (let i = 0; i < 6; i++) { // clipped hedge and azaleas before the bars
  const x = s * (3.4 + i * 1.62), z = zp + 0.95 + 0.2 * (i % 2), y = ground(x, z); bush(k, x, z, y, 0.9, { h: 0.5, seed: i + (s > 0 ? 0 : 9), sub: 1, ...(i % 3 === 1 && { shadeHex: '#5a2f2c', midHex: '#8a4a3c', sunHex: '#a86450' }) });
}

await finish(k, {
  id: 'anseong-hyanggyo-punghwaru', name: '안성향교 풍화루', en: 'Punghwaru Pavilion, Anseong County School', gu: '안성', enGu: 'Anseong', ...at,
  footprint: [[-pad - 0.4, deepZ], [pad + 0.4, deepZ], [pad + 0.4, zp + 1.6], [2.4, zp + 1.6], [2.4, zp + 4.6], [-2.4, zp + 4.6], [-2.4, zp + 1.6], [-pad - 0.4, zp + 1.6]],
  coll: [[-pad, pad, back, zp, L0], slab([-X, X], [-Z, Z], F, 0.42), ...[1, -1].flatMap(s => { const p = s > 0 ? [B / 2, X] : [-X, -B / 2], y = s > 0 ? [gap, pad] : [-pad, -gap]; return [[...p, Z - 0.12, Z + 0.12, h.top], [...p, -Z - 0.05, -Z + 0.05, F - 0.42], [...y, deepZ, back, YD], [s * B / 2 - 0.08, s * B / 2 + 0.08, -Z, Z, F - 0.42], [s * X - 0.12, s * X + 0.12, -Z, Z, h.top]]; }),
    [-B / 2, B / 2, Z - 0.12, Z + 0.12, h.top, null, F - 0.42], [-gap, gap, deepZ, back - run, YD], ...posts(xs.slice(1, -1).map(x => [x, -Z]), h.top, 0.17).map(c => [...c, null, F - 0.42]), ...front, ...upYard, ...entry],
  notes: `Gate pavilion modelled from the ${KHS('Treasure 2092, 12-0020920000000-31')}, its text and four official photographs: eleven bays by one, floor above and entrance below, closed towards the outside and open to the yard, set into the slope, twin windows with a middle post. Red frame, pink panels, green leaves, barred lower bays, gate and steps, name board, cambered beams and gable walls are read from the photographs. No outline is mapped: the model stands on the official point and faces down the slope to the south, a heading that is inferred from the fall of the ground. Estimated: bays of 2.4 m, depth of 3.1 m, all heights, the level of the yard, which bays hold steps up to the floor, bracket details, hedge and strokes on the board. The study halls that join it at the ends, the lecture hall and the shrine behind it are left out.`,
});
