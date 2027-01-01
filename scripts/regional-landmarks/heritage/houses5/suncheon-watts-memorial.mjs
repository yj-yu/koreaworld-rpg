// George Watts Memorial Hall, Suncheon (about 1913), built as a Bible school of the Southern Presbyterian mission: two storeys of grey brown
// brick over a cellar, windows under flat arches of brick, a belt of corbelled courses, a roof that bends near the ridge, and dormers.
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { box, pierce, round_ } from '../churches-east/parts-walls.mjs';
import { glaze, leaves, sill } from '../churches-east/parts-openings.mjs';
import { shrub } from '../churches-east/parts-yard.mjs';
import { hipEnd } from '../churches-east/parts-roofs.mjs';
import { tree } from '../houses2/parts-garden.mjs';
import { climb } from '../houses4/parts-mission.mjs';
import { edge, ring } from '../houses4/parts-storey.mjs';
import { bond } from '../industry/parts-brick.mjs';
import { bentRoof, under } from './parts-roofs.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(127), b = k.b, FLOOR = .95, UP = 4.35, TOP = 7.75, coll = [], X = 5.6, z0 = -6, z1 = 4.3, D = z1 - z0, zc = (z0 + z1) / 2;
const BRICK = { tones: ['#80766a', '#7a7065', '#867c6f', '#756b60', '#8a8073'], h: .16, w: 3, joint: .018, amt: .03, line: '#a0968a' }, IRON = '#24302f', STONE = '#a99f90', SHEET = { hex: '#30383b', seam: '#424c50', pitch: .5, rise: .05, t: .12, soffit: '#2c3634', fascia: IRON };

// ---- walls: every opening has a low arch of headers, a stone sill and dark triple or double sashes ----
const arch = (u, y, w, h) => round_(u, y, w, h, { n: 7, rise: .2 }), low = FLOOR + .85, high = UP + .85;
const SIDES = {
  front: [arch(2.15, high, 1.75, 1.8), arch(5.6, high, .8, 1.75), arch(9.05, high, 1.75, 1.8), arch(2.15, low, 1.9, 1.95), arch(9.05, low, 1.9, 1.95)],
  right: [arch(5.15, high, 1.35, 1.8), arch(5.15, low, 1.35, 1.95)], back: [arch(2.75, high, 2.5, 1.8), arch(8.45, high, 2.5, 1.8), arch(2.75, low, 2.5, 1.85), arch(8.45, low, 2.5, 1.85)], left: [arch(5.15, high, 1.35, 1.8), arch(5.15, low, 1.35, 1.95)],
};
const P = [[-6.05, TOP - .15], [-2.05, TOP + 2.2], [0, TOP + 2.72], [2.05, TOP + 2.2], [6.05, TOP - .15]], G = P.map(([x, y]) => [x * (D / 2 + .55) / 6.05, y]); // profile of the slopes over the depth of the house
const [front, right, back, left] = ring(-X, X, z0, z1).map((p, i, R) => edge(k, p, R[(i + 1) % 4]));
for (const [name, f] of Object.entries({ front, right, back, left })) {
  const gab = name === 'right' || name === 'left', slit = gab ? [arch(D / 2 + (name === 'right' ? .1 : -.1), TOP + .4, .55, 1.25)] : [], H = [...SIDES[name], ...slit], cellar = gab ? [box(2.4, .12, .75, .5), box(7.6, .12, .75, .5)] : [];
  const door = name === 'front' ? [box(X, FLOOR, 1.9, 2.45)] : [], W = gab ? under(G.map(([x, y]) => [x + D / 2, y]), 0, D, -.6) : box(f.L / 2, -.6, f.L, TOP + .6), all = [...H, ...cellar, ...door];
  pierce(f, W, all, BRICK.tones[0], { t: .24 }); bond(f, W.map(([u, y]) => [u, Math.max(y, .62)]), [...H, ...door], BRICK);
  f.box(-.04, f.L + .04, -3, -.5, -.2, .05, '#7d766b', { skip: 'n' }); f.box(-.05, f.L + .05, .5, .66, 0, .07, '#8d8274', { skip: 'n' });
  for (const [y, h, d] of [[UP - .16, .1, .05], [UP - .06, .12, .1], [UP + .06, .08, .05]]) f.box(-d, f.L + d, y, y + h, 0, d, y < UP - .1 ? '#6f6559' : '#8b7f70', { skip: 'n' });
  H.forEach((o, i) => {
    const u = (o[0][0] + o[1][0]) / 2, w = o[1][0] - o[0][0], y = o[0][1], n = w > 2.2 ? 3 : w > 1 ? 2 : 1, top = y + Math.max(...o.map(q => q[1])) - y;
    glaze(f, o, { d: .2, frame: IRON, glass: i % 3 ? '#4b5352' : '#8d8468', lit: i % 3 === 0, nv: n, nh: 2, bar: .07, edge: .09 }); sill(f, u, y, w + .3, STONE, { h: .16, out: .12 });
    for (let j = 0, m = Math.round(w / .17); j < m; j++) { const a = u - w / 2 - .06 + (w + .12) * j / m, c = a + (w + .12) / m - .015, g = q => top - .2 + .2 * Math.sqrt(Math.max(0, 1 - ((q - u) / (w / 2 + .07)) ** 2)); f.poly([[a, g(a) + .01, .03], [c, g(c) + .01, .03], [c, g(c) + .3, .03], [a, g(a) + .3, .03]], f.v(BRICK.tones[j % 2 ? 2 : 3], .06)); }
  });
  for (const o of cellar) glaze(f, o, { d: .18, frame: '#3d3a35', glass: '#1f2526', nv: 2, nh: 1 });
  if (door.length) { leaves(f, X, FLOOR, 1.9, 2.1, { d: .2, n: 2, hex: IRON, panels: [[.08, .3, 'panel'], [.36, .94, 'glass']], glass: '#8d8468', lit: true }); f.box(X - .95, X + .95, FLOOR + 2.1, FLOOR + 2.45, -.2, -.12, '#3a4647', { skip: 'n' }); }
  if (gab) for (const s of [-1, 1]) f.box(D / 2 + s * .75 - .17, D / 2 + s * .75 + .17, TOP + 1.95, TOP + 2.1, 0, .05, '#4d4a44', { skip: 'n' });
}

// ---- roof over the whole house: the slopes fall to front and back, the ends show the bend ----
const R = k.at(0, zc, -Math.PI / 2); bentRoof(R, G, -X - .5, X + .5, { skin: SHEET, board: IRON, h: .3, cap: '#2f3b3e' });
for (const s of [1, -1]) { const f = k.at(0, zc + s * (D / 2 + .5), s > 0 ? 0 : Math.PI); f.box(-X - .5, X + .5, TOP - .36, TOP - .16, -.05, .1, IRON, { skip: '' }); }
for (const [f, u] of [[front, .12], [front, 11.08], [back, .12], [back, 11.08]]) eavePipe(b, (u, y, d) => f.w([u, y, d]), u, TOP - .3, .5, .15, 0x24302f);
// Dormers of brick with the same bent roof.
for (const s of [1, -1]) {
  const d = k.at(0, zc + s * (D / 2 - .75), s > 0 ? 0 : Math.PI), w = 1.5, y = TOP + .3, e = y + 1.75, Q = [[-2, e], [-1.05, e + .72], [0, e + .92], [1.05, e + .72], [2, e]], o = arch(0, y + .42, 1.4, 1.35), W = under(Q, -w, w, y - .1);
  pierce(d, W, [o], BRICK.tones[0], { t: .22 }); bond(d, W, [o], BRICK); glaze(d, o, { d: .18, frame: IRON, glass: s > 0 ? '#8d8468' : '#4b5352', lit: s > 0, nv: 2, nh: 2, bar: .07, edge: .09 }); sill(d, 0, y + .42, 1.7, STONE);
  for (const t of [-1, 1]) d.at(t * w, -1.6, t * Math.PI / 2).poly([[-1.6, y - .6, 0], [1.6, y - .6, 0], [1.6, e + .3, 0], [-1.6, e + .3, 0]], IRON); bentRoof(d, Q, -3.6, .5, { skin: SHEET, board: IRON, h: .24, cap: '#2f3b3e', ends: [0, 1] });
}
// Chimneys with a necking of courses and an arched cover.
for (const [x, z] of [[X - .75, zc - .6], [X - 1.4, z0 + 1.7]]) {
  k.box(x - .36, x + .36, TOP + .4, TOP + 3.6, z - .36, z + .36, BRICK.tones[1], { skip: 'bt' }); for (const [y, o] of [[2.95, .06], [3.1, .12], [3.25, .16], [3.6, .1]]) k.box(x - .36 - o, x + .36 + o, TOP + y, TOP + y + .15, z - .36 - o, z + .36 + o, BRICK.tones[2], { skip: '' });
  for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, c = Math.PI * (i + 1) / 6, p = v => [x + .4 * Math.cos(v), TOP + 3.75 + .4 * Math.sin(v)]; for (const [m, n] of [[p(a), p(c)]]) k.poly([[m[0], m[1], z + .34], [m[0], m[1], z - .34], [n[0], n[1], z - .34], [n[0], n[1], z + .34]], BRICK.tones[3]); }
  for (const s of [1, -1]) { const f = k.at(x, z + s * .33, s > 0 ? 0 : Math.PI); f.poly([[-.4, TOP + 3.75, 0], [.4, TOP + 3.75, 0], ...[1, 2, 3, 4, 5].map(i => [.4 * Math.cos(Math.PI * i / 6), TOP + 3.75 + .4 * Math.sin(Math.PI * i / 6), 0])], '#3b3631'); }
}

// ---- porch: four brick piers, low hipped sheet roof, parapets of open work blocks, five steps ----
{
  const zf = z1 + 2.3, w = 2, y = 3.75, e = [[-2.4, y, zf + .45], [2.4, y, zf + .45], [2.4, y, z1], [-2.4, y, z1]], A = [-.7, y + 1.05, z1 + .9], C = [.7, y + 1.05, z1 + .9];
  k.box(-w - .1, w + .1, -2.6, FLOOR - .04, z1, zf + .1, '#8b8072', { skip: 'nb' }); k.box(-w - .18, w + .18, FLOOR - .16, FLOOR, z1, zf + .18, '#aaa294', { skip: 'nb' }); coll.push([-w - .18, w + .18, z1, zf + .18, FLOOR]);
  hipEnd(k, [e[3], e[0]], A, SHEET); hipEnd(k, [e[1], e[2]], C, SHEET); k.poly([e[0], e[1], C, A], SHEET.hex); for (let i = 1; i < 9; i++) { const x = -2.4 + i * .533, t = Math.max(-.7, Math.min(.7, x)); k.beam([x, y + .02, zf + .45], [t, y + 1.07, z1 + .9], .05, .05, SHEET.seam, { ends: '', under: false }); }
  k.poly([[-.7, y + 1.05, z1 + .9], [.7, y + 1.05, z1 + .9], [.7, y + 1.05, z1], [-.7, y + 1.05, z1]], SHEET.hex); k.poly([...e].reverse().map(p => [p[0], p[1] - .02, p[2]]), '#5d4a3c');
  k.box(-2.42, 2.42, y - .16, y + .02, z1, zf + .47, IRON, { skip: 'nbt' }); k.box(-w, w, y - .45, y - .12, zf - .4, zf, IRON, { skip: '' }); for (const s of [-1, 1]) k.box(s * (w - .2) - .2, s * (w - .2) + .2, y - .45, y - .12, z1, zf - .4, IRON, { skip: 'ns' });
  for (const s of [-1, 1]) for (const [a, c] of [[zf - .52, zf], [z1, z1 + .35]]) {
    const u0 = s > 0 ? w - .52 : -w, u1 = u0 + .52, m = [(u0 + u1) / 2, (a + c) / 2], F = [[k.at(m[0], c), .26], [k.at(u1, m[1], Math.PI / 2), (c - a) / 2], [k.at(m[0], a, Math.PI), .26], [k.at(u0, m[1], -Math.PI / 2), (c - a) / 2]];
    for (const [f, r] of F) { f.poly([[-r, FLOOR, 0], [r, FLOOR, 0], [r, y - .45, 0], [-r, y - .45, 0]], BRICK.tones[0]); bond(f, box(0, FLOOR, 2 * r, y - .45 - FLOOR), [], { ...BRICK, h: .32, w: .5 }); } k.box(u0 - .07, u1 + .07, y - .62, y - .45, a - .05, c + .07, STONE); coll.push([u0, u1, a, c, y]);
  }
  for (const s of [-1, 1]) { const f = k.at(s * (w - .04), (z1 + .35 + zf - .52) / 2, s * Math.PI / 2), r = (zf - .87 - z1) / 2; for (const g of [f, f.at(0, -.2, Math.PI)]) { g.poly([[-r, FLOOR, 0], [r, FLOOR, 0], [r, FLOOR + .8, 0], [-r, FLOOR + .8, 0]], '#8b8072'); for (let i = 0; i < 3; i++) { const x = (i - 1) * r * .62; g.box(x - .05, x + .05, FLOOR + .2, FLOOR + .62, 0, .012, '#2c2925', { skip: 'n' }); g.box(x - .16, x + .16, FLOOR + .36, FLOOR + .46, 0, .012, '#2c2925', { skip: 'n' }); } } k.box(s * (w - .14) - .16, s * (w - .14) + .16, FLOOR + .8, FLOOR + .92, z1 + .35, zf - .52, STONE); coll.push([s * (w - .14) - .12, s * (w - .14) + .12, z1 + .35, zf - .52, FLOOR + .92]); }
  k.box(-.14, .14, y - .42, y - .2, z1 + 1, z1 + 1.28, '#f2e6c4', { bucket: 2, skip: 't' }); climb(b, coll, 0, zf + .18, 3.6, FLOOR, .02, { n: 5, tread: .34, hex: '#aaa294', dark: '#8b8375' });
}

// ---- forecourt: concrete drive, brick gate piers, iron fence pieces, hedge, ginkgo and benches on the lawn at the north side ----
const YARD = [[-4.6, 7.4], [5, 7.4], [5, 13.2], [-4.6, 13.2]]; k.box(-4.6, 5, -2, .05, 7.4, 13.2, '#b1ab9f', { skip: 'b', amt: .02 }); coll.push({ pts: YARD, h: .05 });
for (const x of [-4.6, 5]) { for (const s of [0, 1, 2, 3]) { const f = k.at(x, 13, s * Math.PI / 2).at(0, .36); f.poly([[-.36, -1.6, 0], [.36, -1.6, 0], [.36, 2, 0], [-.36, 2, 0]], '#66645f'); bond(f, box(0, 0, .72, 2), [], { tones: ['#5f5f5c', '#6d6c67', '#777570', '#56554f'], h: .14, w: .4, joint: .02, line: '#a6a198' }); } k.box(x - .42, x + .42, 2, 2.12, 12.58, 13.42, '#807d76'); coll.push([x - .36, x + .36, 12.64, 13.36, 2.1]); }
for (const [a, c] of [[-5.8, -5], [5.4, 6.2]]) { for (const y of [.35, 1.4]) k.box(a, c, y, y + .05, 12.98, 13.03, '#26292a', { skip: '' }); for (let x = a + .08; x < c; x += .16) k.box(x - .012, x + .012, .1, 1.55, 12.99, 13.02, '#26292a', { skip: 'b' }); }
for (const [x, z, r, h] of [[-5.5, 12, .55, 1], [5.9, 12, .55, 1], [-4.2, 5.2, .45, .4], [3.6, 5.1, .4, .5], [-3.2, 5, .35, .35], [5, 5.2, .4, .4]]) shrub(k, x, z, 0, r, { h, hex: r > .5 ? '#46663a' : '#6a8a42', seed: Math.round(x * 5) + 40 });
tree(k, 8.2, -3.6, 7.2, 2, { y: -.1, seed: 5 });
for (const z of [-3.4, -.8, 1.8]) { k.box(6.15, 6.6, .4, .46, z - .85, z + .85, '#5f5247', { skip: '' }); k.box(6.12, 6.18, .55, .95, z - .85, z + .85, '#5f5247', { skip: '' }); for (const t of [-.7, .7]) k.box(6.15, 6.55, -.4, .4, z + t - .04, z + t + .04, '#3d3a36', { skip: 'b' }); coll.push([6.1, 6.6, z - .85, z + .85, .46]); }

coll.push([-X, X, z0, z1, 10.2]);
await publish(k, {
  id: 'suncheon-watts-memorial', place: 'suncheon', record: '79-0001270000000-36', name: '순천 구 남장로교회 조지와츠 기념관', en: 'Former Southern Presbyterian Church George Watts Memorial Hall, Suncheon',
  ...anchor([34.957587, 127.482331], 0, [2.1, -7.5], Math.PI / 2), town: false,
  yard: { level: 20.2, outline: [[-6.4, -6.6], [7, -6.6], [7, 12.6], [-6.4, 12.6]], edge: 1, reach: 8 }, // even forecourt as in the photographs
  footprint: [[-6, -6.7], [6.1, -6.7], [6.1, 7], [-6, 7]], coll,
  documented: 'Built about 1913 as a Bible school that trained Korean church leaders, one basement and two storeys, 388.43 m2 in all, kept almost as it was; a clinic and a memorial to the donor of the mission use it today. The gable roof that bends near its ridge, one dormer in front and one behind, and the belt course between the storeys are named in the record and modelled. Flat brick arches, stone sills, the porch with brick piers and pierced parapets, the chimneys with arched covers and the gate piers follow the photographs of the record. Place, heading and size from the regional map.',
  estimated: 'that the porch looks east to the road (read from the low building beside it), heights, one side wall, the place of the second chimney, the forecourt. The boards with names on the front, the low building beside it and the parked cars are left out.',
});
