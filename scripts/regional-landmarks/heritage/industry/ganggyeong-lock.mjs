// Ganggyeong lock, Nonsan: the concrete tide lock of the old river port. An outer basin with a low quay and a steep stair, a double
// gateway with grooves and a hung concrete plate, the chamber behind it and the abutments of the third gate with a footbridge.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { lerp, range } from '../works/parts-site.mjs';
import { members, strut } from '../works/parts-steel.mjs';
import { weatherboards } from '../works/parts-timber.mjs';
import { sash } from '../modern-east/parts-openings.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { cheekStair, railing, seams, weathered } from './parts-concrete.mjs';
import { block, finish, onEdge } from './parts-site.mjs';

const { PI, cos, sin } = Math, k = new Kit({ seed: 601, rough: .9 });
const C = '#8f887a', LIGHT = '#b0a894', CAP = '#7d776b', GRASS = ['#6f8146', '#7d8b50', '#5f7040'], RUST = '#6b3a2c';
// x runs along the canal from the outer basin (left) to the harbour side, z 0 is the axis of the canal, y 0 the ground, water just above it.
const X = 18.2, WATER = .14, TOP = 4, LOW = 1.55, IN = 2.9, OUT = 5.2, GATE = [-2.4, 3.8], THIRD = [13.4, 16.8], NECK = 2.3;

// Canal bottom and water, closed at both ends by the sill so that no edge of the sheet floats.
k.poly([[-X, WATER, IN + 2.6], [X, WATER, IN], [X, WATER, -IN], [-X, WATER, -IN]], '#4a5648', 1);
for (const [x, s] of [[-X, -1], [X, 1]]) k.box(Math.min(x, x + s * .5), Math.max(x, x + s * .5), -3, WATER + .1, -OUT, x < 0 ? IN + 2.6 : OUT, CAP);

/** Block of old concrete: stained faces where they are seen, a cap that stands out a little. */
function mass(x0, x1, z0, z1, top, { faces = 'nsew', cap = .16, hex = C, opt = {} } = {}) {
  const m = (x0 + x1) / 2, n = (z0 + z1) / 2, X2 = (x1 - x0) / 2, Z2 = (z1 - z0) / 2;
  for (const [f, w, name] of [[k.at(m, z1), X2, 's'], [k.at(x1, n, PI / 2), Z2, 'e'], [k.at(m, z0, PI), X2, 'n'], [k.at(x0, n, -PI / 2), Z2, 'w']]) if (faces.includes(name)) weathered(f, -w, w, -3, top - cap, { hex, cell: [.8, .95], ...opt });
  k.box(x0 - .07, x1 + .07, top - cap, top, z0 - .07, z1 + .07, CAP, { skip: '' });
}

// ---- outer basin: low quay with a rounded nose on the far side, retaining wall and stair behind it --------------------------------------
const quay = [[-15.2, -OUT], [GATE[0], -OUT], [GATE[0], -IN + .2], [-9.2, -IN + .2]], nose = range(7, i => { const a = PI / 2 * (1 + i / 6); return [-13.4 + 1.8 * cos(a), -4 + 1.3 * sin(a)]; });
const edge = [quay[2], quay[3], ...nose, quay[0]];
for (let i = 0; i + 1 < edge.length; i++) {
  const [b, a] = [edge[i], edge[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0]));
  const niche = i === 0 ? [[-.9, .9, .35, 1.25]] : []; weathered(f, -L / 2, L / 2, -3, LOW - .18, { cell: [.8, .6], holes: niche, damp: 3.6 }); f.box(-L / 2 - .03, L / 2 + .03, LOW - .18, LOW, -.4, .07, CAP, { skip: 'nb' });
  if (!i) { f.poly([[-.9, .35, -.3], [.9, .35, -.3], [.9, 1.25, -.3], [-.9, 1.25, -.3]], '#5b4634'); range(12, n => f.box(-.88 + n * .148, -.76 + n * .148, .35, 1.25, -.3, -.12, '#8d6c4c', { skip: 'nbt', amt: .16 })); f.box(-1, 1, 1.25, 1.33, -.3, .05, CAP, { skip: 'n' }); }
}
k.poly([[-15.2, LOW - .03, -OUT], ...[...edge].reverse().slice(1).map(([x, z]) => [x, LOW - .03, z + .02]), [GATE[0], LOW - .03, -OUT]], '#8f8a68');
range(9, i => shrub(k, -13.4 + i * 1.25, -3.5 - (i % 3) * .55, .45 + (i % 2) * .18, { y: LOW - .1, h: .14, hex: GRASS[i % 3], sub: 0, seed: i + 3 }));
// Retaining wall behind the quay, its parapet and the stair up to the walk.
weathered(k.at((-X + GATE[0]) / 2, -OUT), -(X + GATE[0]) / 2, (X + GATE[0]) / 2, 0, x => (x < -3.2 ? 2.7 : TOP - .16), { hex: C, streak: .85 });
k.box(-6.9, GATE[0], TOP - .16, TOP, -OUT - .5, -OUT + .08, CAP, { skip: 'b' }); k.box(-X, -11.1, 2.6, 2.75, -OUT - .4, -OUT + .08, CAP, { skip: 'b' });
cheekStair(k.at(0, -OUT + 1.35), -11.3, -6.6, LOW, TOP, 1, { hex: '#9a9384' });
for (const [x, z] of [[-4.4, -3.6], [-6.4, -3.4]]) { k.box(x - .3, x + .3, LOW, LOW + .16, z - .3, z + .3, '#57504a'); k.cyl(x, z, LOW, LOW + .75, .13, .1, 7, RUST, { cap: true }); k.cyl(x, z, LOW + .45, LOW + .55, .24, .24, 8, RUST, { cap: true }); }

// Near side of the basin: a sloping grass bank with loose stones and the rusted gate winch.
const bank = (x0, x1, za, ya, zb, yb) => { // slope of grass from the top line za, ya to the toe zb, yb, closed at both ends
  const n = Math.ceil((x1 - x0) / 2.2), out = zb > za, turf = range(n + 1, () => [k.v(GRASS[0], .07), k.v(GRASS[2], .07)]), put = (q, c) => k.poly(out ? q : [...q].reverse(), out || !Array.isArray(c[0]) ? c : [...c].reverse());
  range(n, i => { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), [t, u] = [turf[i], turf[i + 1]]; put([[a, yb, zb], [b, yb, zb], [b, ya, za], [a, ya, za]], [t[1], u[1], u[0], t[0]]); });
  put([[x0, yb, za], [x0, yb, zb], [x0, ya, za]], CAP); put([[x1, yb, zb], [x1, yb, za], [x1, ya, za]], CAP);
};
const near = IN + 2.6; k.poly([[-X, -1, near - 1.6], [GATE[0], -1, IN - .4], [GATE[0], 1.4, IN + 1], [-X, .9, near]], '#75784c'); k.poly([[-X, .9, near], [GATE[0], 1.4, IN + 1], [GATE[0], 1.4, 8.6], [-X, .9, 8.6]], '#6c7f45'); bank(-X, GATE[0], 8.6, 1.1, 10.8, -.6);
k.poly([[-X, -2, 10.8], [-X, -2, 3], [-X, .9, near], [-X, .9, 8.6]].reverse(), GRASS[2]);
range(11, i => { const x = -16.5 + i * 1.35, z = lerp(near, IN + 1, (x + X) / 15.8) - .15 - (i % 3) * .3; k.at(x, z, i * 1.3).box(-.35, .35, -.2, .5 + (i % 2) * .4, -.25, .25, i % 2 ? '#8b8475' : '#9b9484', { amt: .1 }); });
range(8, i => shrub(k, -16.6 + i * 1.9, 7 + (i % 2) * .7, .7, { y: .85, h: .35, hex: i % 3 ? '#74863f' : '#9b8f5a', seed: i, sub: 0 }));
const winch = k.at(-4.4, 5.4, .3, 1.35); winch.box(-.6, .6, 0, .16, -.45, .45, '#4d3a33'); for (const x of [-.5, .5]) winch.box(x - .06, x + .06, .16, .95, -.4, .4, RUST); winch.at(0, 0, PI / 2).cyl(0, 0, .3, .75, .2, .2, 8, RUST, { cap: true }); strut(winch, [-.75, .7, 0], [.75, .7, 0], .1, '#4d2c23');

// ---- double gateway: piers narrow the canal, two pairs of grooves, the hung plate, walkway across ------------------------------------------
const [g0, g1] = GATE, slots = [g0 + 1.5, g1 - 1.6], sw = .42;
for (const s of [-1, 1]) {
  const at = s < 0 ? k.at(0, -NECK) : k.at(0, NECK, PI), sx = x => (s < 0 ? x : -x), span = (a, b) => [sx(a), sx(b)].sort((p, q) => p - q);
  let x = g0; for (const u of [...slots, null]) { const [a, b] = span(x, u === null ? g1 : u); weathered(at, a, b, -1, TOP - .16, { hex: C, streak: .95, damp: 1.6 }); if (u === null) break; const [p, q] = span(u, u + sw); at.poly([[p, -1, -.45], [q, -1, -.45], [q, TOP, -.45], [p, TOP, -.45]], '#4a463f'); for (const [e, r] of [[p, 1], [q, -1]]) { const f = [[e, -1, -.45], [e, -1, 0], [e, TOP, 0], [e, TOP, -.45]]; at.poly(r < 0 ? f : f.reverse(), '#69645a'); } x = u + sw; }
  for (const [x0, r] of [[g0, -PI / 2], [g1, PI / 2]]) weathered(k.at(x0, s * (NECK + OUT + .4) / 2, r), -(OUT + .4 - NECK) / 2, (OUT + .4 - NECK) / 2, -3, TOP - .16, { hex: C, streak: .9, cell: [.75, .8] });
  weathered(k.at((g0 + g1) / 2, s * (OUT + .4), s < 0 ? PI : 0), -(g1 - g0) / 2, (g1 - g0) / 2, -3, TOP - .16, { hex: C });
  k.box(g0 - .08, g1 + .08, TOP - .16, TOP, s < 0 ? -OUT - .5 : NECK - .05, s < 0 ? -NECK + .05 : OUT + .5, CAP, { skip: '' });
}
// Plate of the first gate: pale concrete with ribs, open slit above the water. The second gate is gone, only its lintel is left.
const gx = slots[0] + sw / 2; for (const [f, w] of [[k.at(gx - .12, 0, -PI / 2), 1], [k.at(gx + .12, 0, PI / 2), 0]]) { weathered(f, -NECK - .3, NECK + .3, .75, TOP - .2, { hex: LIGHT, dark: '#7d7769', damp: .3, streak: .4 }); for (const x of w ? [-1.5, 0, 1.5] : [-.8, .8]) f.box(x - .09, x + .09, .75, TOP - .2, 0, .12, '#9c9584', { skip: 'nb' }); f.box(-NECK, NECK, .62, .78, -.2, .12, '#5b564c', { skip: '' }); }
k.box(slots[1], slots[1] + sw, TOP - .75, TOP - .16, -NECK, NECK, CAP, { skip: 'n' }); k.box(g0 + .3, g1 - .3, TOP, TOP + .12, -NECK - .1, NECK + .1, '#a7a091', { skip: 'b' }); k.poly([[g0 + .3, TOP - .02, -NECK], [g1 - .3, TOP - .02, -NECK], [g1 - .3, TOP - .02, NECK], [g0 + .3, TOP - .02, NECK]], '#5b564c');
for (const s of slots) for (const z of [-.8, .8]) { k.box(s - .02, s + sw + .02, TOP + .1, TOP + .5, z - .28, z + .28, RUST, { amt: .12 }); k.cyl(s + sw / 2, z, TOP + .5, TOP + 1.15, .05, .05, 6, '#4b3a34'); k.cyl(s + sw / 2, z, TOP + 1.1, TOP + 1.16, .28, .28, 10, RUST, { cap: true }); }

// ---- chamber: high walls on both sides, bronze tinted panels with the inscription, bollards ------------------------------------------------
for (const s of [-1, 1]) {
  const f = s < 0 ? k.at((g1 + THIRD[0]) / 2, -IN) : k.at((g1 + THIRD[0]) / 2, IN, PI), h = (THIRD[0] - g1) / 2; weathered(f, -h, h, -1, TOP - .16, { hex: C, streak: .95, damp: 1.5 }); seams(f, -h, h, .3, TOP - .3, { h: 1.15, xs: [-h / 3, h / 3] });
  k.box(g1, THIRD[0], TOP - .16, TOP, s < 0 ? -OUT - .4 : IN - .07, s < 0 ? -IN + .07 : OUT + .4, CAP, { skip: '' }); for (const x of [6, 11]) k.cyl(x, s * (IN + .55), TOP, TOP + .5, .17, .14, 8, '#4c4742', { cap: true });
  f.box(-1.2, -1.05, -.2, TOP - .3, 0, .1, '#5f5a50', { skip: 'nb' }); for (const y of range(8, i => .35 + i * .42)) f.box(1.5, 1.95, y, y + .05, .1, .16, RUST, { skip: '' }); // rungs
}
for (const [f, x, y] of [[k.at(0, -OUT), -4.6, 2.35], [k.at(g0, 4.1, -PI / 2), 0, 2.2]]) { f.box(x - .65, x + .65, y, y + .75, 0, .05, '#cfcabd', { skip: 'n' }); f.poly([[x - .56, y + .08, .055], [x + .56, y + .08, .055], [x + .56, y + .67, .055], [x - .56, y + .67, .055]], '#a9927f'); for (const v of [.2, .35, .5]) f.poly([[x - .45, y + v, .06], [x + .45, y + v, .06], [x + .45, y + v + .035, .06], [x - .45, y + v + .035, .06]], '#6d5c50'); }

// ---- third gate: two abutments, grooves, footbridge on rolled beams -----------------------------------------------------------------------
for (const s of [-1, 1]) {
  mass(THIRD[0], THIRD[1], s < 0 ? -OUT : NECK, s < 0 ? -NECK : OUT, TOP - .35, { opt: { streak: .9 } });
  const f = s < 0 ? k.at(15.1, -NECK) : k.at(15.1, NECK, PI); f.poly([[-.22, -.5, .012], [.22, -.5, .012], [.22, TOP - .55, .012], [-.22, TOP - .55, .012]], '#3f3b35'); for (const x of [-.3, .22]) f.box(x, x + .08, -.5, TOP - .55, 0, .05, '#6d4a3c', { skip: 'nbt' });
  weathered(k.at((THIRD[1] + X) / 2, s * IN, s < 0 ? 0 : PI), -(X - THIRD[1]) / 2, (X - THIRD[1]) / 2, -1, 3); k.box(THIRD[1], X, 2.86, 3, s < 0 ? -OUT : IN - .05, s < 0 ? -IN + .05 : OUT, CAP, { skip: '' }); weathered(k.at(X, s * (IN + OUT) / 2, PI / 2), -(OUT - IN) / 2, (OUT - IN) / 2, -3, 2.9);
}
const deck = TOP - .35; for (const x of [14, 15.1, 16.2]) k.box(x - .09, x + .09, deck, deck + .34, -NECK - .9, NECK + .9, '#5a4b43', { skip: '' });
range(20, i => k.box(13.75, 16.45, deck + .34, deck + .42, -3.2 + i * .32, -2.9 + i * .32, '#8a7f6e', { skip: 'b', amt: .1 }));
for (const x of [13.8, 16.4]) railing(k, [[x, deck + .42, -3.2], [x, deck + .42, 3.2]], { step: 1.6, hex: '#8f938f' });
members(k, [[[14, deck, -NECK], [16.2, deck, NECK]], [[16.2, deck, -NECK], [14, deck, NECK]]], .07, '#5a4b43');

// ---- banks outside the walls, rails on the walks, the keeper's hut ------------------------------------------------------------------------
bank(-X, -6.9, -OUT - .4, 2.7, -8.6, -.6); bank(-6.9, 6, -OUT - .4, TOP - .1, -8.6, -.6); bank(6, THIRD[0], -OUT - .4, TOP - .1, -7.8, -.6); bank(THIRD[0], X, -OUT, 2.95, -7.4, -.6); bank(g0, X, OUT - .05, 2.95, 9, -.6);
railing(k, [[-6.6, TOP, -OUT - .2], [g0, TOP, -OUT - .2], [g0 + .1, TOP, -NECK - .3], [g0 + .1, TOP, NECK + .3], [g0 + .1, TOP, OUT + .2]]); railing(k, [[g1 + .1, TOP, -IN - .1], [THIRD[0], TOP, -IN - .1]]); railing(k, [[g1 + .1, TOP, IN + .1], [THIRD[0], TOP, IN + .1]]);
const hut = k.at(1.2, OUT - .9, PI, TOP); hut.box(-1.3, 1.3, 0, 2.3, -1.05, 1.05, '#a8693f', { skip: 'b' });
for (const [r, w, d] of [[0, 1.3, 1.05], [PI / 2, 1.05, 1.3], [PI, 1.3, 1.05], [-PI / 2, 1.05, 1.3]]) { const f = hut.at(d * sin(r), d * cos(r), r), door = r === 0; weatherboards(f, -w, w, .1, 2.3, { row: .22, tones: ['#b0703f', '#a56738', '#bb7b48'], holes: door ? [[-.4, .4, 0, 2]] : [[-.55, .55, 1, 1.8]] }); if (door) f.box(-.4, .4, 0, 2, -.02, .03, '#7c4c2f', { skip: 'nb' }); else sash(f, 0, 1.02, 1.05, .76, { cols: 2, rows: 1, hex: '#e6e2d8', rail: 0, border: .05, lit: r > 0 && r < 2 }); }
hut.box(-1.65, 1.65, 2.3, 2.48, -1.4, 1.4, '#8c5836', { skip: '' }); hut.box(-1.7, 1.7, 2.48, 2.53, -1.45, 1.45, '#5d5148');

const [a, b] = [[-23.8, 24.3], [3.3, 48.8]], at = onEdge(36.162464, 127.012328, a, b, 5.2);
await finish(k, { id: 'ganggyeong-lock', name: '강경 갑문', en: 'Ganggyeong Lock, Nonsan', gu: '논산', lat: at.lat, lon: at.lon, ry: at.ry, code: '79-601, Nonsan',
  footprint: rect(-X - .5, X + .5, -8.6, 10.8), near: 1500, h: 6.6,
  coll: [[-15.2, g0, -OUT, -IN + .2, LOW], [-6.9, g0, -8, -OUT, TOP], [-X, -6.9, -8, -OUT, 2.7], [g0, g1, -8, -NECK, TOP], [g0, g1, NECK, 8, TOP], [g1, THIRD[0], -7.4, -IN, TOP], [g1, THIRD[0], IN, 8, TOP], [THIRD[0], X, -6.6, -NECK, TOP - .4], [THIRD[0], X, NECK, 8, TOP - .4], block(.2, NECK, TOP, gx, 0)],
  known: 'lock with three gates that let ships load whatever the tide, first and second gate on one base, the third some way off, a footbridge across the canal, the gates themselves gone. Low quay with a slatted niche, stair, stained walls with grooves, hung plate, inscription panels, hut and rails follow the photographs.',
  guess: 'the map shows a closed outline of 383 m2 (36 x 10 m) close to the listed area of 387 m2, taken here as the lock itself, 30 m from the official point. The map data have no canal cut there, so the water lies at the level of the ground and the walls rise above it between grass banks. Heights, the order of the parts along the canal and the machinery are estimates.' });
