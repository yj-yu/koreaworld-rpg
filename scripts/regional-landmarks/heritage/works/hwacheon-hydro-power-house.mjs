// Power house of the Hwacheon hydroelectric plant, 1944: a long concrete generator hall with two rows of paired windows in deep blue
// frames, a louvred end bay, and the open switchyard at its south end.
//   node scripts/regional-landmarks/heritage/works/hwacheon-hydro-power-house.mjs
import { finishSite, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, groundGrid, range, shifted } from './parts-site.mjs';
import { plane } from './parts-masonry.mjs';
import { girder, mast, strut, wireFence } from './parts-steel.mjs';

// Long side along the river, front (+z) to the west where the ground falls to the water. +x is south.
const id = 'hwacheon-hydro-power-house', ry = -Math.PI / 2, { lat, lon } = shifted(38.09916, 127.76226, -13, 9, ry);
const { PI, max, min } = Math, yard = new Kit({ seed: 79109, rough: .82, emissive: [.8, .74, .55] }), g = groundGrid(lat, lon, ry, [-44, 78, -18, 24], 6);
const HX = 36, HZ = 9.5, FLOOR = 1.4, H = 11.4, k = yard.at(0, 0, 0, FLOOR);
const WALL = '#dfe5ea', TRIM = '#3f7fae', DEEP = '#2f6791', FASCIA = '#4a4f86', GLASS = '#23323c', RUSTY = '#5b3b32', BASE = '#a3a49e';

// ---- hall: plinth, paired windows in projecting frames -------------------------------------------------------------------------------
const BAY = 4.7, bays = 14, left = -HX + 1.2, upper = [6.5, 9.1], lower = [1.3, 4.9];
const holes = range(bays, i => { const x = left + (i + .5) * BAY; return [[x - 1.75, x + 1.75, ...upper], [x - 1.75, x + 1.75, ...lower]]; }).flat();
function windowRow(q, x, [y0, y1], tall, plain) {
  const lit = q.rng() < .35 ? 2 : 1;
  for (const s of [-1, 1]) {
    const a = x + s * .92 - .72, c = a + 1.44; q.poly([[a, y0 + .1, -.32], [c, y0 + .1, -.32], [c, y1 - .1, -.32], [a, y1 - .1, -.32]], lit === 2 ? '#8b988f' : GLASS, lit);
    if (plain) continue; // the hill side is seen from afar only
    for (const u of [.33, .67]) q.box(a + 1.44 * u - .025, a + 1.44 * u + .025, y0 + .1, y1 - .1, -.32, -.26, RUSTY, { skip: 'ntbew' });
    for (const v of tall ? [.25, .5, .75] : [.5]) q.box(a, c, y0 + (y1 - y0) * v - .03, y0 + (y1 - y0) * v + .03, -.32, -.25, RUSTY, { skip: 'nbew' });
  }
  for (const [a, c] of [[-1.9, -1.64], [-.2, .2], [1.64, 1.9]]) q.box(x + a, x + c, y0, y1, plain ? 0 : -.34, .3, TRIM, { skip: 'ntb' });
  q.box(x - 2.02, x + 2.02, y1 - .12, y1 + .24, -.34, .42, TRIM, { skip: 'n' }); q.box(x - 2.02, x + 2.02, y0 - .22, y0 + .12, -.34, .36, DEEP, { skip: 'n' });
}
for (const s of [1, -1]) {
  const q = k.at(0, s * HZ, s > 0 ? 0 : PI), own = s > 0 ? holes : holes.map(([a, c, ...y]) => [-c, -a, ...y]);
  plane(q, -HX, HX, 0, H, WALL, { holes: own }); q.box(-HX, HX, -7, .5, 0, .14, BASE, { skip: 'nb' });
  range(bays, i => { const x = (s > 0 ? 1 : -1) * (left + (i + .5) * BAY); windowRow(q, x, upper, false, s < 0); windowRow(q, x, lower, true, s < 0); q.box(x - 1.64, x + 1.64, lower[1] + .24, upper[0] - .22, 0, .1, '#c6d3dd', { skip: 'nb' }); });
  for (let i = 0; i <= bays; i++) { const x = (s > 0 ? 1 : -1) * (left + i * BAY); q.box(x - .16, x + .16, .5, H - .9, 0, .16, '#cfd8df', { skip: 'nb' }); }
  q.box(-HX - .12, HX + .12, H - .9, H + .25, 0, .22, FASCIA, { skip: 'n' }); q.box(-HX - .12, HX + .12, H - 1.12, H - .9, 0, .15, '#eef1f3', { skip: 'nt' });
  // louvred bay at the south end, plain round disc where the operator's sign hangs
  const c = (s > 0 ? 1 : -1) * (HX - 2.55); if (s > 0) for (let y = .9; y < H - 1.4; y += .42) q.poly([[c - 2.1, y, .3], [c + 2.1, y, .3], [c + 2.1, y + .34, .08], [c - 2.1, y + .34, .08]], '#d5d8d6');
  q.poly([[c - 2.1, .9, .06], [c + 2.1, .9, .06], [c + 2.1, H - 1.2, .06], [c - 2.1, H - 1.2, .06]], '#7f8a90'); for (const u of [-2.18, 2.18]) q.box(c + u - .08, c + u + .08, .8, H - 1.2, 0, .34, '#c5cdd2', { skip: 'nb' });
  if (s > 0) q.poly(range(20, i => { const a = i / 20 * 2 * PI; return [c + .95 * Math.cos(a), H - 2.6 + .95 * Math.sin(a), .36]; }), '#7fa08a');
}
// ---- ends: south with the great shutter, north with stairs of windows --------------------------------------------------------------------
{
  const q = k.at(HX, 0, PI / 2), gate = [-2.8, 2.8, 0, 6.4], win = range(3, i => [-6 + i * 4.2, -2.4 + i * 4.2, 7.9, 9.6]);
  plane(q, -HZ, HZ, 0, H, WALL, { holes: [gate, ...win] }); q.box(-HZ, gate[0] - .3, -7, .5, 0, .14, BASE, { skip: 'nb' }); q.box(gate[1] + .3, HZ, -7, .5, 0, .14, BASE, { skip: 'nb' });
  range(16, i => q.poly([[gate[0], i * .4, -.22], [gate[1], i * .4, -.22], [gate[1], i * .4 + .4, -.3], [gate[0], i * .4 + .4, -.3]], i % 2 ? '#3f8fb0' : '#377fa0'));
  for (const s of [-1, 1]) q.box(s * 2.95 - .2, s * 2.95 + .2, 0, 6.4, -.3, .25, TRIM, { skip: 'nb' }); q.box(-3.3, 3.3, 6.4, 6.85, -.3, .3, TRIM, { skip: 'n' });
  for (const [a, c, y0, y1] of win) { q.poly([[a, y0, -.25], [c, y0, -.25], [c, y1, -.25], [a, y1, -.25]], GLASS, 1); for (const y of [y0, y1]) q.box(a - .15, c + .15, y - .15, y + .15, -.25, .2, TRIM, { skip: 'n' }); for (const x of [a, (a + c) / 2, c]) q.box(x - .1, x + .1, y0, y1, -.25, .15, TRIM, { skip: 'ntb' }); }
  q.box(3.9, 5.2, 0, 2.3, -.1, .06, DEEP, { skip: 'nb' }); q.box(3.6, 5.5, 2.5, 2.65, 0, 1.2, '#cfd6da', { skip: 'n' }); q.box(-3.6, 3.6, -7, -.02, 0, 7, '#a9a9a2', { skip: 'nb' }); // ramp apron
  q.box(-HZ - .12, HZ + .12, H - .9, H + .25, 0, .22, FASCIA, { skip: 'n' });
  const n = k.at(-HX, 0, -PI / 2), slots = range(4, i => [-7 + i * 3.8, -4.8 + i * 3.8, 2, 9]);
  plane(n, -HZ, HZ, 0, H, WALL, { holes: slots }); n.box(-HZ, HZ, -7, .5, 0, .14, BASE, { skip: 'nb' }); n.box(-HZ - .12, HZ + .12, H - .9, H + .25, 0, .22, FASCIA, { skip: 'n' });
  for (const [a, c, y0, y1] of slots) { n.poly([[a, y0, -.3], [c, y0, -.3], [c, y1, -.3], [a, y1, -.3]], GLASS, 1); for (const x of [a, c]) n.box(x - .14, x + .14, y0 - .2, y1 + .2, -.3, .24, TRIM, { skip: 'nb' }); for (let y = y0; y <= y1; y += 1.4) n.box(a, c, y - .06, y + .06, -.3, -.1, y === y0 ? DEEP : RUSTY, { skip: 'nb' }); }
}
// roof with parapet, lantern for the crane hall and ventilators
k.poly([[-HX, H - .1, HZ], [HX, H - .1, HZ], [HX, H - .1, -HZ], [-HX, H - .1, -HZ]], '#8f928f');
for (const [a, c, z0, z1, skip] of [[-HX, HX, HZ - .25, HZ + .2, 's'], [-HX, HX, -HZ - .2, -HZ + .25, 'n'], [-HX - .2, -HX + .25, -HZ, HZ, 'w'], [HX - .25, HX + .2, -HZ, HZ, 'e']]) k.box(a, c, H - .1, H + .26, z0, z1, '#d5dade', { skip: 'b' + skip });
k.box(-30, 27, H - .1, H + 1.5, -3.2, 3.2, '#d3dade'); k.box(-30.4, 27.4, H + 1.5, H + 1.72, -3.7, 3.7, '#9aa0a2', { skip: '' });
for (const s of [1, -1]) range(14, i => k.at(0, s * 3.21, s > 0 ? 0 : PI).poly([[-29 + i * 4, H + .45, .02], [-25.8 + i * 4, H + .45, .02], [-25.8 + i * 4, H + 1.25, .02], [-29 + i * 4, H + 1.25, .02]], '#3b4c57', 1));
for (const x of [-33.5, 30, 33]) { k.cyl(x, 0, H - .1, H + 1.1, .4, .4, 10, '#b7bdbf'); k.cyl(x, 0, H + 1.1, H + 1.5, .7, .25, 10, '#9fa6a8', { cap: true }); }

// ---- switchyard to the south: road, transformers, gantries, fence --------------------------------------------------------------------------
const G = (x, z) => g(x, z), bed = '#b5a996', cell = (x0, x1, z0, z1, hex, up) => { const nx = 6, nz = 3; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = u => x0 + (x1 - x0) * u / nx, Z = v => z0 + (z1 - z0) * v / nz, p = (u, v) => [X(u), G(X(u), Z(v)) + up, Z(v)]; yard.poly([p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], yard.v(hex, .05)); } };
cell(43, 72, -2.6, 2.6, '#c3bfb4', .1); cell(43, 72, 3.2, 15, bed, .07); cell(43, 72, -11, -3.2, bed, .07);
for (const s of [-1, 1]) range(6, i => { const x = 43.2 + i * 4.8, z = s * 2.9; yard.box(x, x + 4.6, G(x, z) - 1, G(x + 2, z) + .3, z - .15, z + .15, '#a5a199'); });
const poles = [[48, 5.2], [48, 13], [60, 5.2], [60, 13], [48, -9.6], [60, -9.6]];
poles.forEach(([x, z], i) => mast(yard.at(x, z, 0, G(x, z)), { h: i < 4 ? 13 : 16, base: 1.5, top: .55, panels: 5, arms: i < 4 ? [] : [[11, 2.2], [13.6, 1.8]] }));
for (const x of [48, 60]) { const y = max(G(x, 5.2), G(x, 13)) + 11.6; girder(yard.at(x, 9.1, PI / 2), -4, 4, y, {}); }
for (const z of [5.2, 13]) girder(yard.at(54, z), -6, 6, max(G(48, z), G(60, z)) + 9.4, { drops: 3 });
for (const [x, z, s] of [[54, -6.8, 1], [66, -6.8, 1], [54, 9, .75], [66, 9, .75]]) { // oil transformer: tank, cooling fins, bushings, conservator
  const q = yard.at(x, z, 0, G(x, z)); q.box(-2.4 * s, 2.4 * s, -2, .35, -1.8 * s, 1.8 * s, '#a7a59d'); q.box(-1.7 * s, 1.7 * s, .35, 3 * s + .3, -.9 * s, .9 * s, '#b9b7a6');
  for (const f of [-1, 1]) range(5, i => q.box((-1.5 + i * .7) * s, (-1.3 + i * .7) * s, .6, 2.7 * s + .2, min(f * .9, f * 1.4) * s, max(f * .9, f * 1.4) * s, '#a3a294', { skip: 'b' }));
  for (const u of [-1, 0, 1]) { q.cyl(u * s, 0, 3 * s + .3, 4.1 * s + .3, .17 * s, .1 * s, 6, '#8a4f38'); strut(q, [u * s, 4.1 * s + .3, 0], [u * s, 4.5 * s + .3, 0], .05, '#8e9294'); }
  q.beam([-1.5 * s, 3.5 * s + .3, -.6 * s], [1.5 * s, 3.5 * s + .3, -.6 * s], .6 * s, .6 * s, '#aeac9c', { ends: 'both' });
}
for (const line of [[[42.5, 3.3], [72, 3.3], [72, 15.4], [42.5, 15.4], [42.5, 3.3]], [[72, -3.3], [42.5, -3.3], [42.5, -11.4], [72, -11.4], [72, -3.3]]]) wireFence(yard, line, G, { step: 6.4, h: 1.9 });

await finishSite(yard.b, {
  id, name: '화천 수력발전소', en: 'Hwacheon Hydroelectric Power House', gu: '화천', enGu: 'Hwacheon', lat, lon, ry, town: false, near: 1800,
  footprint: rect(-HX - 1.5, 73, -12.5, 16),
  coll: [[-HX, HX, -HZ, HZ, FLOOR + H], ...poles.map(([x, z]) => [x - .8, x + .8, z - .8, z + .8, 14]), [51.6, 56.4, -8.6, -5, 4], [63.6, 68.4, -8.6, -5, 4], [42.4, 72, 3.2, 3.4, G(57, 3.3) + 2], [42.4, 72, -3.4, -3.2, G(57, -3.3) + 2]],
  notes: `Documented (${KHS}79|0001090000000|32): completed in 1944, power house with a floor area of 3,553.16 m2, noted for joining function and design. `
    + 'No outline in the map: 72 x 19 m is an estimate that fits this floor area over two and a half storeys, set on the official point parallel to the river. Estimated from the two official photographs: paired windows in deep blue frames, blue fascia, louvred end bay, shutter in the end wall, fenced switchyard with lattice masts and transformers. The operator sign is left out (plain disc). North end, river side base and roof lantern are not pictured and assumed.',
});
