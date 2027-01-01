// Official residence of the Goesan county head: a Korean house of the 1910s with an L shaped main house, a straight men's hall closed by
// glazed lattice doors and a gate range with a raised gate, round a lawn with a stone path.
import { flat, outward } from '../../../lib/modern-kit.mjs';
import { Kit, bay, boardDoors, hall, wall } from '../../gangwon/wonju-hanok.mjs';
import { door, sash } from './parts-openings.mjs';
import { gutter } from './parts-roofs.mjs';
import { cloudPine, shrub } from './parts-yard.mjs';
import { block, finish } from './parts-site.mjs';

const k = new Kit({ seed: 1919, rough: .84 }), half = Math.PI / 2, RED = '#5f2a21', DARK = '#4b231c', PANEL = '#e2ded3';
const house = { colCol: RED, beamCol: DARK, wood: RED, panel: PANEL, gable: '#5a3a2e', lod: 1, sides: 4, r: .11, deep: 3, bracket: 'none', pitch: .4, rows: 2, rafters: .72, lift: .26, steps: [], podiumOut: .55, base: .45, colH: 2.55 };
const rep = (n, v) => Array.from({ length: n }, () => v);
// White boards with a line of writing on the posts (strokes only, the text is not legible on the photographs).
const plaques = (f, xs, y, z) => { for (const x of xs) { f.box(x - .1, x + .1, y, y + 1.35, z, z + .04, '#e8e5da', { skip: 'n' }); for (let i = 0; i < 4; i++) f.box(x - .045, x + .045, y + .14 + i * .3, y + .32 + i * .3, z + .04, z + .05, '#3a3631', { skip: 'nbtew' }); } };

// hall() without brackets leaves a slit between the tie beam and the plate: plaster there, as on the photographs.
const range = (f, o) => { const h = hall(f, o), y = o.base + o.colH; f.box(-h.X, h.X, y, h.plate + .15, -h.Z, h.Z, PANEL, { skip: 'bt', low: .8 }); return h; };

// Main house: range of five bays along the back, wing towards the street on the left, both under tiled hip and gable roofs.
const M = k.at(-4.65, -8.6), W = k.at(-9.4, -3.6, half);
const m = range(M, { ...house, bx: rep(5, 2.62), bz: [3.9], over: 1.05, rise: 1.95, faces: { s: ['wall', 'wall', 'door', 'door', 'window'], n: ['wall', 'window', 'wall', 'window', 'wall'], e: ['window'], w: ['wall'] }, glow: ['s3'] });
const w = range(W, { ...house, bx: rep(4, 2.6), bz: [3.9], over: 1.05, rise: 1.95, faces: { s: ['door', 'door', 'window', 'wall'], n: ['wall', 'window', 'window', 'wall'], e: ['window'], w: ['wall'] }, glow: ['s1'] });
plaques(M.at(0, m.Z), [-1.31, 1.31, 3.93, 6.55], 1.3, .12); plaques(W.at(0, w.Z), [-5.2, -2.6, 0], 1.3, .12);
for (const [f, h, a, b] of [[M, m, -1.6, m.EX], [W, w, -w.EX, 2.2]]) gutter(f, a, b, h.eave - .02, h.EZ, [], { hex: '#8d9294' });
// Later glazed door with brick steps where the path arrives.
door(M.at(1.31, m.Z), 0, 1.7, 2.05, { y: .55, hex: '#cfd2cf', trim: '#b8bcba', glaze: .12, lit: true, rows: 2 }); M.box(.3, 2.4, -1, .3, m.Z + .5, m.Z + 1.3, '#a4573f');

// Men's hall: 9.75 x 3.75 m, lattice doors all along the front, sign board over the middle, narrow side porch.
const S = k.at(9.7, -9.3, half), s = range(S, { ...house, bx: rep(5, 1.95), bz: [3.75], over: 1.1, rise: 1.9, sides: 6, rafters: .55, faces: { s: rep(5, 'door'), n: ['wall', 'window', 'wall', 'window', 'wall'], e: ['door'], w: ['wall'] }, glow: ['s1', 's3'] });
plaques(S.at(0, s.Z), [-4.87, -2.92, -.97, .97, 2.92, 4.87], 1.4, .13); gutter(S, -s.EX, s.EX, s.eave, s.EZ, [], { hex: '#8d9294' });
S.box(-.95, .95, 2.75, 3.3, s.Z + .3, s.Z + .36, '#dcd9ce', { skip: '' }); for (let i = 0; i < 7; i++) for (const [y, a] of [[3.05, .16], [2.86, .1]]) S.box(-.78 + i * .23, -.78 + i * .23 + a, y, y + .1, s.Z + .36, s.Z + .37, '#3a3631', { skip: 'nbtew' });
S.box(s.X + .15, s.X + 1, .62, .72, -1.7, 1.7, '#7b5a40', { skip: '' }); for (const z of [-1.6, 1.6]) S.box(s.X + .85, s.X + .97, -.5, .62, z - .06, z + .06, RED); for (const x of [-3.1, 0, 3.1]) S.box(x - .6, x + .6, -1, .28, s.Z + .6, s.Z + 1.1, '#a9a499');

// Gate range on the street: garage, rooms, and the gate bay carried higher than its neighbours.
const G = k.at(4.4, 14.9, -.11), low = { ...house, base: .15, colH: 2.35, bz: [2.7], kind: 'matbae', over: .75, overEnd: .4, rise: 1.25, podiumOut: .25, rafters: .6, lod: 2, pitch: .46 };
const ranges = [[-4.05, rep(2, 2.6), ['open', 'open']], [5.2, rep(3, 2.45), ['open', 'open', 'open']]];
for (const [x, bx, front] of ranges) {
  const R = G.at(x, 0), h = range(R, { ...low, bx, faces: { s: front, n: ['door', 'door', 'wall'].slice(0, bx.length), e: ['wall'], w: ['wall'] } }), n = bx.length, b = bx[0];
  for (let i = 0; i < n; i++) { const c = R.at(-h.X + b * (i + .5), h.Z - .03); if (x < 0 && !i) { door(c, 0, b - .4, 2.05, { y: .15, hex: '#8f9599', trim: DARK }); continue; } // steel leaves of the garage
    bay(c, 'wall', b - .2, 1.1, 2.4, { lod: 1, wood: RED, panel: PANEL }); c.box(-b / 2 + .11, b / 2 - .11, .15, 1.1, -.05, .09, '#c9ccca', { skip: 'nb' }); if (i !== 1 || x < 0) sash(c.at(0, .04), 0, 1.6, .8, .5, { cols: 4, rows: 1, rail: 0, hex: RED, lit: i === 2 }); }
}
const T = G.at(-.3, 0), t = range(T, { ...low, bx: [2.3], bz: [2.7], colH: 3.25, over: .85, overEnd: .55, rise: 1.4, r: .13, faces: { s: 'open', n: 'open', e: 'wall', w: 'wall' } });
for (const d of [-1, 1]) T.box(d * .8 - .2, d * .8 + .2, .15, 2.75, .1, .2, RED, { skip: 'b' }); T.box(-1.05, 1.05, 2.6, 2.8, .05, .25, DARK, { skip: '' }); T.poly([[-1.05, 2.8, .12], [1.05, 2.8, .12], [1.05, 3.35, .12], [-1.05, 3.35, .12]], PANEL); boardDoors(T.at(0, .1), 1.3, .15, 2.4, { open: 1.2, c: RED });

// Store on the small mapped outline (about 3.6 x 6.4 m) at the left wall.
const A = k.at(-4.7, 7.1, half), a = range(A, { ...low, bx: [2.35, 2.35], bz: [2.4], over: .55, colH: 2.1, rise: 1, faces: { s: ['board', 'door'], n: 'wall', e: ['wall'], w: ['wall'] } });

// Garden: lawn, stepping stone path from the gate to the house, pines, shrubs, boundary walls with tiled tops.
const lawn = outward([[-6.6, 13.6], [-6.6, 3.6], [-6.8, -5.6], [17.4, -3.4], [17.4, 11.8], [3, 13.2]]); flat(k.b, lawn, .05, '#5b6d3c');
for (let i = 0; i < 17; i++) { const u = i / 16, x = 4 - 7.2 * u + Math.sin(u * 5) * .8, z = 12.6 - 17.4 * u; for (const d of [-.42, .42]) { const a = k.rng() * .15; k.box(x + d - .36 + a, x + d + .34, -.5, .09, z - .42, z + .4 - a, '#b3a58f', { amt: .13 }); } }
cloudPine(k, 13.5, 6.5, 5, { seed: 3 }); cloudPine(k, -.9, 9, 4, { seed: 5 }); cloudPine(k, 15.3, -1.5, 3.6, { seed: 8 });
[[7.4, 1.4, .8], [9.2, .6, .6], [16.2, 3.4, .7], [-2.4, 3.4, .6], [10.8, 10.6, .7], [-1.7, 11.7, .55]].forEach(([x, z, r], i) => shrub(k, x, z, r, { seed: i + 1, hex: i % 2 ? '#4f6d35' : '#66803c' }));
const walls = [[[-2.4, 15.7], [-7.2, 16.2], [-7.2, 4]], [[13.2, 13.9], [18.2, 13.4], [18.2, -14.6]]]; for (const P of walls) wall(k, P, { h: 1.75, t: .38, seg: 4.6, deep: 1.6, body: '#d5cfc1' });

await finish(k, { id: 'goesan-magistrate-residence', name: '괴산군수 관사', en: 'Official Residence of the Goesan County Head', gu: '괴산', lat: 36.81071, lon: 127.7943, ry: -.465, code: '79-144, Goesan',
  footprint: [[-12.8, -12], [3.4, -12], [5.1, -15.3], [14.4, -15.3], [18.6, -15], [18.6, 15.6], [-7.6, 17.4], [-7.6, 3.6], [-12.8, 3]],
  coll: [block(m.X, m.Z, 4.6, -4.65, -8.6), block(a.Z, a.X, 3.6, -4.7, 7.1), block(w.Z, w.X, 4.6, -9.4, -3.6), block(s.Z, s.X, 4.6, 9.7, -9.3), ...[[-6.65, -1.45], [1.55, 8.9]].map(([a, b]) => ({ pts: [[a, -1.4], [b, -1.4], [b, 1.4], [a, 1.4]].map(([x, z]) => { const p = G.w([x, 0, z]); return [p[0], p[2]]; }), h: 3.8 })),
    ...walls.flatMap(P => P.slice(1).map((q, i) => [Math.min(P[i][0], q[0]) - .2, Math.max(P[i][0], q[0]) + .2, Math.min(P[i][1], q[1]) - .2, Math.max(P[i][1], q[1]) + .2, 1.75]))],
  known: 'built about 1914 to 1919, given to the county in 1950; L shaped main house (85 m2), straight men\'s hall (39 m2), gate range with a raised gate (49 m2 with annexes). Red brown timber, white panels, post boards, glazed lattice front and lawn follow the photographs.',
  guess: 'the main house follows the mapped L outline and the men\'s hall the mapped outline beside it, but the gate range is not on the map and its place on the southern street is a guess, as are the boundary walls, the planting and all heights. The store at the left wall fills a small mapped outline and is plain. Writing on the boards is only suggested.' });
